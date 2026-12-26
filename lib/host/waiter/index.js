/**
 * Unified waiter adapter for DSH child-spawning tools.
 *
 * One tools/execute listener is installed for the lifetime of its Cordis fiber.
 * The live master flag decides whether an activation-shaped result is held;
 * tickets remain per call and are released on OFF, caller abort, timeout or
 * plugin disposal. The original tool result object is always returned as-is.
 */

export const WAITER_PLUGIN_NAME = 'opencode-old-ui-waiter';
export const DEFAULT_POLL_INTERVAL_MS = 1000;

// Keep accidental form values from creating a busy-loop, while allowing fast test polling.
const MIN_POLL_INTERVAL_MS = 10;
const MAX_POLL_INTERVAL_MS = 60000;

// isEnabled/getOptions are a synchronous snapshot API with no change subscription.
// A short probe runs only while at least one ticket is waiting, so OFF releases
// blocked joins/sleeps promptly without imposing idle background work.
// OFF must stay observable on a monitor tick: a transient OFF shorter than this
// interval can be missed (the contract has no change event to subscribe to).
const OFF_CHECK_INTERVAL_MS = 10;
const MAX_TIMER_DELAY_MS = 2147483647;
const LOG_PREFIX = '[opencode-old-ui-waiter]';

function errorText(error) {
  try {
    if (error instanceof Error && error.message) return error.message;
    return String(error);
  } catch {
    return 'unknown error';
  }
}

/**
 * Convert an untrusted options snapshot into a plain, internally consistent object.
 * Invalid values fail closed: no timeout (0), descendants off, no allowed tools.
 */
export function normalizeWaiterOptions(value) {
  const raw = value !== null && typeof value === 'object' ? value : {};
  const rawMaxWaitMs = raw.maxWaitMs;
  const maxWaitMs = typeof rawMaxWaitMs === 'number'
    && Number.isFinite(rawMaxWaitMs)
    && rawMaxWaitMs >= 0
    ? rawMaxWaitMs
    : 0;
  const waitForDescendants = raw.waitForDescendants === true;

  const tools = [];
  const rawTools = raw.tools;
  if (Array.isArray(rawTools)) {
    const seen = new Set();
    for (const item of rawTools) {
      if (typeof item !== 'string') continue;
      const name = item.trim();
      if (name.length === 0 || seen.has(name)) continue;
      seen.add(name);
      tools.push(name);
    }
  }

  let pollIntervalMs = DEFAULT_POLL_INTERVAL_MS;
  const rawPoll = raw.pollIntervalMs;
  if (typeof rawPoll === 'number' && Number.isFinite(rawPoll) && rawPoll > 0) {
    pollIntervalMs = Math.min(
      MAX_POLL_INTERVAL_MS,
      Math.max(MIN_POLL_INTERVAL_MS, Math.floor(rawPoll)),
    );
  }

  return { maxWaitMs, waitForDescendants, tools, pollIntervalMs };
}

/** Only an explicit activation with a string child name is eligible for waiting. */
export function isActivationValue(value) {
  return value !== null
    && typeof value === 'object'
    && value.kind === 'activation'
    && typeof value.name === 'string';
}

function isAllowedTool(tools, toolName) {
  return tools.includes('*') || (typeof toolName === 'string' && tools.includes(toolName));
}

/**
 * Join an already-created thenable while observing an abort signal.
 * Rejections are consumed here (also when already aborted) so a rejected
 * whenIdle() can never become an unhandled rejection.
 * Resolves to 'settled' | 'rejected' | 'aborted'.
 */
export function joinAbortable(value, signal) {
  return new Promise((resolve) => {
    let finished = false;
    function finish(status) {
      if (finished) return;
      finished = true;
      signal?.removeEventListener?.('abort', onAbort);
      resolve(status);
    }
    function onAbort() {
      finish('aborted');
    }
    if (signal?.aborted) finish('aborted');
    else signal?.addEventListener?.('abort', onAbort, { once: true });
    Promise.resolve(value).then(
      () => finish('settled'),
      () => finish('rejected'),
    );
  });
}

/**
 * Abortable sleep that always clears its timeout and removes its abort listener.
 * Resolves to 'elapsed' | 'aborted'.
 */
export function abortableSleep(ms, signal) {
  return new Promise((resolve) => {
    let finished = false;
    let timer = null;
    function finish(status) {
      if (finished) return;
      finished = true;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      signal?.removeEventListener?.('abort', onAbort);
      resolve(status);
    }
    function onAbort() {
      finish('aborted');
    }
    if (signal?.aborted) {
      finish('aborted');
      return;
    }
    signal?.addEventListener?.('abort', onAbort, { once: true });
    timer = setTimeout(() => finish('elapsed'), ms);
  });
}

/**
 * Fuse caller cancellation, waiter-ticket abort and an optional max-wait timer.
 * Cleanup is idempotent and also runs immediately when any source aborts.
 * Long finite delays are split into Node's maximum single-timeout chunks.
 */
export function createAbortDeadline(callerSignal, ticketSignal, maxWaitMs) {
  const controller = new AbortController();
  let timer = null;
  let finished = false;
  let remainingMs = typeof maxWaitMs === 'number' && Number.isFinite(maxWaitMs) && maxWaitMs > 0
    ? maxWaitMs
    : 0;

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }
  function cleanup() {
    if (finished) return;
    finished = true;
    clearTimer();
    callerSignal?.removeEventListener?.('abort', onCaller);
    ticketSignal?.removeEventListener?.('abort', onTicket);
  }
  function abort(reason) {
    if (!controller.signal.aborted) controller.abort(reason);
    cleanup();
  }
  function onCaller() {
    abort('caller');
  }
  function onTicket() {
    abort(ticketSignal?.reason ?? 'ticket');
  }
  function arm() {
    if (finished) return;
    const chunk = Math.min(remainingMs, MAX_TIMER_DELAY_MS);
    timer = setTimeout(() => {
      timer = null;
      if (finished) return;
      remainingMs -= chunk;
      if (remainingMs > 0) arm();
      else abort('timeout');
    }, chunk);
  }

  if (callerSignal?.aborted) {
    abort('caller');
  } else if (ticketSignal?.aborted) {
    abort(ticketSignal?.reason ?? 'ticket');
  } else {
    try {
      callerSignal?.addEventListener?.('abort', onCaller, { once: true });
      ticketSignal?.addEventListener?.('abort', onTicket, { once: true });
    } catch (error) {
      cleanup();
      throw error;
    }
    if (remainingMs > 0) arm();
  }

  return { signal: controller.signal, dispose: cleanup };
}

/**
 * Await a service call without relying on the callee to honour its signal.
 * Rejections are returned as data and are always consumed.
 */
function awaitResult(operation, signal) {
  return new Promise((resolve) => {
    let finished = false;
    function finish(outcome) {
      if (finished) return;
      finished = true;
      signal?.removeEventListener?.('abort', onAbort);
      resolve(outcome);
    }
    function onAbort() {
      finish({ aborted: true, ok: false });
    }
    if (signal?.aborted) {
      finish({ aborted: true, ok: false });
      return;
    }
    signal?.addEventListener?.('abort', onAbort, { once: true });
    let pending;
    try {
      pending = operation();
    } catch (error) {
      finish({ aborted: false, ok: false, error });
      return;
    }
    Promise.resolve(pending).then(
      (value) => finish({ aborted: false, ok: true, value }),
      (error) => finish({ aborted: false, ok: false, error }),
    );
  });
}

/**
 * Factory consumed by the host root. It is mounted once, also while master is OFF.
 * @param {{ isEnabled?: () => boolean, getOptions?: () => unknown }} accessors
 */
export function createWaiterPlugin({ isEnabled, getOptions } = {}) {
  return {
    name: WAITER_PLUGIN_NAME,
    inject: ['tools', 'subagents', 'agents'],
    apply(ctx) {
      const tickets = new Set();
      let disposed = false;
      let offMonitor = null;

      const warn = (message) => {
        const text = LOG_PREFIX + ' ' + message;
        try {
          const logger = ctx.logger;
          if (logger && typeof logger.warn === 'function') {
            logger.warn(text);
            return;
          }
        } catch {
          // Logging must never turn a wait failure into a tool failure.
        }
        try {
          if (typeof console !== 'undefined' && console && typeof console.warn === 'function') {
            console.warn(text);
          }
        } catch {
          // No usable logger: warnings are best-effort only.
        }
      };

      const enabledNow = () => {
        if (disposed) return false;
        try {
          if (typeof isEnabled !== 'function') throw new TypeError('isEnabled callback is missing');
          return isEnabled() === true;
        } catch (error) {
          warn('isEnabled() failed; waiting disabled: ' + errorText(error));
          return false;
        }
      };

      const readPolicy = () => {
        if (!enabledNow()) return null;
        try {
          if (typeof getOptions !== 'function') throw new TypeError('getOptions callback is missing');
          // Snapshot once per call; the returned object is never trusted or mutated.
          return normalizeWaiterOptions(getOptions());
        } catch (error) {
          warn('getOptions() failed; waiting disabled: ' + errorText(error));
          return null;
        }
      };

      const stopMonitor = () => {
        if (offMonitor !== null) {
          clearInterval(offMonitor);
          offMonitor = null;
        }
      };

      const releaseAll = (reason) => {
        stopMonitor();
        const active = [...tickets];
        tickets.clear();
        for (const ticket of active) {
          try {
            ticket.abort(reason);
          } catch {
            // Keep releasing the remaining independent tickets.
          }
        }
      };

      const ensureMonitor = () => {
        if (disposed || offMonitor !== null) return;
        offMonitor = setInterval(() => {
          if (disposed || tickets.size === 0) {
            stopMonitor();
            return;
          }
          if (!enabledNow()) {
            // enabledNow() has already warned if the probe itself threw.
            stopMonitor();
            releaseAll('disabled');
          }
        }, OFF_CHECK_INTERVAL_MS);
      };

      const waitForChild = async (exec, result, policy, callerSignal) => {
        const toolName = typeof exec.name === 'string' ? exec.name : '<unknown>';
        const childName = result.value.name;
        const ticket = new AbortController();
        tickets.add(ticket);
        let deadline = null;
        try {
          ensureMonitor();
          deadline = createAbortDeadline(callerSignal, ticket.signal, policy.maxWaitMs);
          if (deadline.signal.aborted) return result;

          const resolved = await awaitResult(
            () => ctx.subagents.resolveName(exec.agent, childName, deadline.signal),
            deadline.signal,
          );
          if (resolved.aborted || deadline.signal.aborted) return result;
          if (!resolved.ok) throw resolved.error;

          const childId = resolved.value;
          const child = ctx.agents.get(childId);
          // Absent means already settled/unloaded, external, or simply not a local agent.
          if (child == null) return result;

          const joined = await joinAbortable(child.whenIdle(), deadline.signal);
          if (joined === 'aborted' || deadline.signal.aborted) return result;
          if (joined === 'rejected') {
            warn('whenIdle() rejected for child "' + childName + '" (tool "' + toolName + '")');
            return result;
          }

          if (!policy.waitForDescendants) return result;

          /*
           * Descendant diagnostic policy.
           * Runtime listDescendants() can return { kind: 'diagnostic', id, reason, ... }
           * when a branch catalog is corrupt, unavailable, or unsupported. Such a row
           * is never evidence of a clean tree and must never advance cleanPasses.
           *
           * - Warn once per ticket for each unique id/reason pair (the branch may stay
           *   in every scan, so repeated warnings would flood logs).
           * - If the diagnostic id still has a local Agent with status 'running',
           *   treat that branch as busy and keep polling. A live running Agent is
           *   observable work; maxWaitMs/OFF/exec.signal/dispose still bound the wait.
           * - Otherwise (no local Agent, or status is not 'running') the subtree is
           *   unknown and cannot prove quiescence. Fail open for that call, but only
           *   with the explicit warning above. Waiting on an unknown idle/missing
           *   branch with maxWaitMs: 0 could hang forever through no visible work,
           *   so an unknown diagnostic does not itself keep the tool call blocked.
           *   Known running work (ordinary busy children/diagnostics) is awaited first.
           */
          const warnedDiagnostics = new Set();
          let cleanPasses = 0;
          while (!deadline.signal.aborted && cleanPasses < 2) {
            const listed = await awaitResult(
              () => ctx.subagents.listDescendants(childId, deadline.signal),
              deadline.signal,
            );
            if (listed.aborted || deadline.signal.aborted) return result;
            if (!listed.ok) throw listed.error;

            const rows = listed.value;
            if (!Array.isArray(rows)) {
              warn('listDescendants() returned a non-array for "' + childName + '" (tool "' + toolName + '")');
              return result;
            }
            if (rows.length === 0) break;

            let busy = false;
            let unknownDiagnostic = false;
            for (const row of rows) {
              if (row === null || typeof row !== 'object') continue;

              if (row.kind === 'diagnostic') {
                const diagnosticId = row.id === undefined ? '<unknown>' : String(row.id);
                const diagnosticReason = row.reason === undefined ? 'unknown' : String(row.reason);
                const diagnosticKey = diagnosticId + '\u0000' + diagnosticReason;
                const localAgent = ctx.agents.get(row.id);
                const localStatus = localAgent?.status;
                const statusLabel = localAgent == null
                  ? 'missing'
                  : (typeof localStatus === 'string' ? localStatus : String(localStatus));
                if (!warnedDiagnostics.has(diagnosticKey)) {
                  warnedDiagnostics.add(diagnosticKey);
                  warn(
                    'listDescendants() diagnostic for descendant id="' + diagnosticId
                    + '" reason="' + diagnosticReason
                    + '" while waiting for child "' + childName + '" (tool "' + toolName
                    + '"), local Agent.status=' + statusLabel
                    + '; branch state is unknown: treat as busy while local Agent is running, otherwise fail-open',
                  );
                }
                if (localStatus === 'running') busy = true;
                else unknownDiagnostic = true;
                continue;
              }

              if (row.kind !== 'child' || row.activity !== 'running') continue;
              // activity:'running' means the session is resident/cached, not necessarily working.
              // A parked resident descendant has Agent.status === 'idle'; only a running (or not-yet-resolved) Agent is busy.
              if ((ctx.agents.get(row.id)?.status ?? 'running') === 'running') busy = true;
            }

            if (busy) {
              // Known running work, including a live Agent behind a diagnostic, resets clean scans.
              cleanPasses = 0;
            } else if (unknownDiagnostic) {
              // Already warned once per diagnostic pair: explicit fail-open, never a silent clean pass.
              return result;
            } else {
              cleanPasses += 1;
            }
            if (cleanPasses >= 2) break;

            const slept = await abortableSleep(policy.pollIntervalMs, deadline.signal);
            if (slept === 'aborted' || deadline.signal.aborted) return result;
          }
          return result;
        } catch (error) {
          // Timeout/caller abort/OFF/dispose are expected control flow and are deliberately quiet.
          if (!deadline?.signal.aborted) {
            warn('wait failed for child "' + childName + '" (tool "' + toolName + '"): ' + errorText(error));
          }
          return result;
        } finally {
          deadline?.dispose();
          tickets.delete(ticket);
          if (tickets.size === 0) stopMonitor();
        }
      };

      const onExecute = async (exec, next) => {
        // next() rejects propagate to the tool pipeline; only our own wait errors are contained.
        const result = await next();
        if (disposed) return result;
        try {
          if (exec === null || typeof exec !== 'object') return result;
          if (result === null || result === undefined || result.isError) return result;
          if (exec.agent === undefined || exec.agent === null) return result;
          if (!isActivationValue(result.value)) return result;

          const policy = readPolicy();
          if (policy === null) return result;
          if (!isAllowedTool(policy.tools, exec.name)) return result;

          // The pipeline may swap exec.signal while next() runs: read it only after next() settles.
          const callerSignal = exec.signal;
          if (callerSignal?.aborted) return result;
          return await waitForChild(exec, result, policy, callerSignal);
        } catch (error) {
          warn('wait pipeline failed: ' + errorText(error));
          return result;
        }
      };

      // Local flag closes the race where the listener is still in next() during fiber teardown.
      ctx.effect(() => () => {
        disposed = true;
        stopMonitor();
        releaseAll('dispose');
      }, 'opencode-old-ui-waiter.lifetime');

      // A plain, single Cordis listener: master OFF never mounts/unmounts or duplicates it.
      ctx.on('tools/execute', onExecute);
    },
  };
}
