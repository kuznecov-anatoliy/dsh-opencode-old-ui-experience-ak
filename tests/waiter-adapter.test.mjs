// Real-Cordis adapter simulation for the production waiter module.
// Run with any Node >=22 that can load the DSH runtime Cordis entry. No external packages.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const userHome = process.env.USERPROFILE || homedir();
const localAppData = process.env.LOCALAPPDATA || join(userHome, 'AppData', 'Local');
const cordisEntry = process.env.DSH_CORDIS_ENTRY || join(
  localAppData,
  'Programs', 'DeepSeek Harness', 'resources', 'app.asar', 'dsh', 'node_modules',
  '@deepseek-ai', 'cordis', 'lib', 'index.js',
);
if (!existsSync(cordisEntry)) {
  throw new Error('Cordis runtime entry not found: ' + cordisEntry + ' (set DSH_CORDIS_ENTRY)');
}
const { Context } = await import(pathToFileURL(cordisEntry).href);
const waiterModule = await import(pathToFileURL(join(here, '..', 'lib', 'host', 'waiter', 'index.js')).href);
const {
  createWaiterPlugin, normalizeWaiterOptions, isActivationValue, joinAbortable,
  abortableSleep, createAbortDeadline, WAITER_PLUGIN_NAME,
} = waiterModule;

const sleepReal = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const timeoutCount = () => process.getActiveResourcesInfo().filter((name) => name === 'Timeout').length;
const unhandled = [];
process.on('unhandledRejection', (reason) => { unhandled.push(reason); });

const results = [];
const cleanups = [];

async function within(promise, ms, label) {
  let timer = null;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('TIMEOUT after ' + ms + 'ms: ' + label)), ms);
      }),
    ]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

async function waitUntil(predicate, timeoutMs = 1500, label = 'condition') {
  const started = Date.now();
  while (!predicate()) {
    if (Date.now() - started > timeoutMs) throw new Error('waitUntil timeout: ' + label);
    await sleepReal(2);
  }
}

async function test(name, fn) {
  let ok = true;
  let detail = '';
  try {
    await fn();
  } catch (error) {
    ok = false;
    detail = error && error.stack ? error.stack.split('\n').slice(0, 3).join(' | ') : String(error);
  }
  while (cleanups.length > 0) {
    const cleanup = cleanups.pop();
    try {
      await cleanup();
    } catch (error) {
      if (ok) {
        ok = false;
        detail = 'cleanup failed: ' + (error && error.stack ? error.message : String(error));
      }
    }
  }
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (ok ? '' : ' | ' + detail));
}

const ACTIVATION_TOOLS = ['task', 'subagent', 'subagent_fork', 'delegate_agent'];
const DEFAULT_OPTIONS = {
  maxWaitMs: 0,
  waitForDescendants: false,
  tools: ['*'],
  pollIntervalMs: 20,
};

async function makeWorld(init = {}) {
  const ctx = new Context();
  const agents = new Map();
  const names = new Map();
  const desc = new Map();
  const resultsLog = [];
  let childSeq = 0;
  const stats = { resolveCalls: 0, resolveArgs: [], listCalls: 0, listSignals: [] };
  const state = {
    enabled: init.enabled ?? true,
    options: { ...DEFAULT_OPTIONS, ...(init.options || {}) },
    isEnabledFn: init.isEnabledFn || null,
    getOptionsFn: init.getOptionsFn || null,
    throwResolve: false,
    throwList: false,
    resolveHook: null,
    listHook: null,
    spawnDelay: init.spawnDelay ?? 5,
  };

  ctx.provide('tools', {});
  ctx.provide('subagents', {
    async resolveName(caller, name, signal) {
      stats.resolveCalls += 1;
      stats.resolveArgs.push({ caller, name, signal });
      if (state.resolveHook) return state.resolveHook(caller, name, signal, stats.resolveCalls);
      await Promise.resolve();
      if (signal && signal.aborted) throw new Error('resolve aborted');
      if (state.throwResolve) throw new Error('catalog unavailable');
      return names.get(name) ?? name;
    },
    async listDescendants(rootId, signal) {
      stats.listCalls += 1;
      stats.listSignals.push(signal);
      await Promise.resolve();
      if (signal && signal.aborted) throw new Error('list aborted');
      if (state.listHook) return state.listHook(rootId, signal, stats.listCalls);
      if (state.throwList) throw new Error('listing failed');
      return (desc.get(rootId) ?? []).map((row) => ({ ...row }));
    },
  });
  ctx.provide('agents', { get: (id) => agents.get(id) });

  function mkChild(name, opts = {}) {
    const waiters = [];
    const child = {
      id: opts.id ?? ('id-' + name),
      name,
      status: opts.status ?? 'running',
      resident: opts.resident ?? true,
      disposed: false,
      idleCalls: 0,
      whenIdleImpl: null,
      whenIdle() {
        child.idleCalls += 1;
        if (child.whenIdleImpl) return child.whenIdleImpl();
        if (child.status === 'idle') return Promise.resolve('idle');
        return new Promise((resolve, reject) => { waiters.push({ resolve, reject }); });
      },
      finish() {
        if (child.status === 'idle') return;
        child.status = 'idle';
        for (const waiter of waiters.splice(0)) waiter.resolve('idle');
      },
      dispose() {
        child.resident = false;
        child.disposed = true;
        child.finish();
        agents.delete(child.id);
      },
    };
    agents.set(child.id, child);
    names.set(name, child.id);
    return child;
  }

  const parent = { id: 'parent', status: 'running' };

  async function invoke(name, args, exec) {
    await sleepReal(state.spawnDelay);
    if (args.throwError) throw args.throwError;
    const isActivationTool = ACTIVATION_TOOLS.includes(name)
      || name === 'renamed_task' || name.startsWith('act_') || args.activate === true;
    let result;
    if (isActivationTool) {
      const childName = args.name ?? ('child-' + (++childSeq));
      let child = null;
      if (!args.noChild) {
        child = mkChild(childName, args.childOptions || {});
        if (args.onChild) args.onChild(child);
        if (args.removeChildBeforeReturn) child.dispose();
      } else if (args.onChild) {
        args.onChild(null);
      }
      if (args.beforeReturn) await args.beforeReturn(exec, child);
      let value;
      if (args.valueOverride !== undefined) value = args.valueOverride;
      else if (name === 'task' || name === 'renamed_task') value = { kind: 'activation', agent: args.preset ?? 'general', name: childName };
      else if (name === 'delegate_agent') value = { kind: 'activation', agent: args.preset ?? 'build', name: childName };
      else value = { kind: 'activation', name: childName };
      result = {
        isError: args.isError ?? false,
        value: Object.freeze(value),
        content: [{ type: 'text', text: 'started ' + name }],
        meta: { kind: 'activation', name: childName, tool: name },
      };
    } else if (name === 'send_message') {
      result = { isError: false, value: { messageId: 'm1' }, content: [{ type: 'text', text: 'sent' }] };
    } else if (name === 'wait_agent') {
      result = { isError: false, value: { status: 'idle', agent: 'some-child' }, content: [{ type: 'text', text: 'idle' }] };
    } else if (name === 'list_agents') {
      result = { isError: false, value: { agents: [] }, content: [{ type: 'text', text: 'listed' }] };
    } else {
      result = { isError: false, value: { kind: 'other', name }, content: [] };
    }
    if (args.onResult) args.onResult(result);
    resultsLog.push(result);
    return result;
  }

  function call(name, args = {}, opts = {}) {
    const signal = Object.hasOwn(opts, 'signal') ? opts.signal : new AbortController().signal;
    const agent = Object.hasOwn(opts, 'agent') ? opts.agent : parent;
    const exec = { name, arguments: args, agent, signal };
    return ctx.waterfall('tools/execute', exec, () => invoke(name, args, exec));
  }

  const plugin = createWaiterPlugin({
    isEnabled: () => (state.isEnabledFn ? state.isEnabledFn() : state.enabled),
    getOptions: () => (state.getOptionsFn ? state.getOptionsFn() : state.options),
  });
  const fiber = await ctx.plugin(plugin);
  cleanups.push(async () => { await fiber.dispose(); });

  return {
    ctx, fiber, plugin, state, stats, agents, names, desc, parent, results: resultsLog, mkChild,
    call,
    setEnabled(value) { state.enabled = value; },
    setOptions(options) { state.options = options; },
    hookCount() { return (ctx.events._hooks['tools/execute'] || []).length; },
    warnLogs() {
      return ctx.logger.buffer
        .filter((message) => message.type === 'warn')
        .map((message) => String((message.args || [])[0] ?? ''));
    },
  };
}

function activationOutput(value, expectedName) {
  assert.equal(value.kind, 'activation');
  assert.equal(typeof value.name, 'string');
  if (expectedName !== undefined) assert.equal(value.name, expectedName);
}

// ---------------------------------------------------------------------------
// Pure helpers and normalization
// ---------------------------------------------------------------------------

await test('factory metadata: WAITER_PLUGIN_NAME, inject and apply', async () => {
  assert.equal(WAITER_PLUGIN_NAME, 'opencode-old-ui-waiter');
  const plugin = createWaiterPlugin({ isEnabled: () => false, getOptions: () => ({}) });
  assert.equal(plugin.name, 'opencode-old-ui-waiter');
  assert.deepEqual(plugin.inject, ['tools', 'subagents', 'agents']);
  assert.equal(typeof plugin.apply, 'function');
  assert.equal(isActivationValue({ kind: 'activation', name: 'x' }), true);
  assert.equal(isActivationValue({ kind: 'activation', name: '' }), true);
  for (const bad of [null, undefined, 1, 'activation', {}, { kind: 'activation' }, { kind: 'activation', name: 7 }, { kind: 'other', name: 'x' }]) {
    assert.equal(isActivationValue(bad), false, 'not activation: ' + String(bad && JSON.stringify(bad)));
  }
});

await test('normalizeWaiterOptions: garbage shapes fall back to safe defaults', async () => {
  const defaults = { maxWaitMs: 0, waitForDescendants: false, tools: [], pollIntervalMs: 1000 };
  for (const raw of [null, undefined, 0, 1, true, 'garbage', [], () => {}, Symbol('x')]) {
    assert.deepEqual(normalizeWaiterOptions(raw), defaults);
  }
});

await test('normalizeWaiterOptions: maxWaitMs accepts only finite non-negative numbers', async () => {
  for (const good of [0, 1, 60, 250.5, 60000]) {
    assert.equal(normalizeWaiterOptions({ maxWaitMs: good }).maxWaitMs, good);
  }
  for (const bad of [-1, -0.1, NaN, Infinity, -Infinity, '500', null, true, {}, []]) {
    assert.equal(normalizeWaiterOptions({ maxWaitMs: bad }).maxWaitMs, 0, 'bad maxWaitMs ' + String(bad));
  }
});

await test('normalizeWaiterOptions: waitForDescendants requires a real boolean', async () => {
  assert.equal(normalizeWaiterOptions({ waitForDescendants: true }).waitForDescendants, true);
  assert.equal(normalizeWaiterOptions({ waitForDescendants: false }).waitForDescendants, false);
  for (const bad of ['true', 'false', 'yes', 1, 0, null, {}, []]) {
    assert.equal(normalizeWaiterOptions({ waitForDescendants: bad }).waitForDescendants, false, 'bad flag ' + String(bad));
  }
});

await test('normalizeWaiterOptions: tools trims, filters, deduplicates and preserves wildcard', async () => {
  assert.deepEqual(normalizeWaiterOptions({ tools: [' task ', '', '   ', 'task', 42, null, {}, 'subagent', '*', '*'] }).tools, ['task', 'subagent', '*']);
  for (const bad of ['task', null, undefined, 5, {}, ['', '  ', 1, null]]) {
    assert.deepEqual(normalizeWaiterOptions({ tools: bad }).tools, [], 'bad tools ' + String(bad));
  }
});

await test('normalizeWaiterOptions: pollIntervalMs clamps positive finite values and defaults invalid ones', async () => {
  const poll = (value) => normalizeWaiterOptions({ pollIntervalMs: value }).pollIntervalMs;
  assert.equal(poll(undefined), 1000);
  for (const invalid of [0, -1, -100, NaN, Infinity, -Infinity, '20', null, true]) assert.equal(poll(invalid), 1000, 'invalid ' + String(invalid));
  assert.equal(poll(1), 10);
  assert.equal(poll(0.5), 10);
  assert.equal(poll(20), 20);
  assert.equal(poll(20.9), 20);
  assert.equal(poll(999999), 60000);
});

await test('joinAbortable: synchronous thenable settles without hanging', async () => {
  let thenCalled = false;
  const thenable = { then(resolve) { thenCalled = true; resolve('done'); } };
  const status = await within(joinAbortable(thenable, new AbortController().signal), 200, 'sync thenable');
  assert.equal(status, 'settled');
  assert.equal(thenCalled, true);
});

await test('joinAbortable: rejected promise is reported as rejected with no unhandled rejection', async () => {
  const status = await within(joinAbortable(Promise.reject(new Error('idle failed')), new AbortController().signal), 200, 'rejected');
  assert.equal(status, 'rejected');
  await sleepReal(5);
});

await test('joinAbortable: pre-aborted signal still consumes a rejected promise', async () => {
  const ac = new AbortController();
  ac.abort('already');
  const rejected = Promise.reject(new Error('late rejected'));
  const status = await within(joinAbortable(rejected, ac.signal), 200, 'pre-aborted rejected');
  assert.equal(status, 'aborted');
  await sleepReal(5);
});

await test('joinAbortable: active abort wins and a later resolution is ignored', async () => {
  const ac = new AbortController();
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  const joined = joinAbortable(pending, ac.signal);
  ac.abort('caller');
  assert.equal(await within(joined, 200, 'join abort'), 'aborted');
  release('too late');
  await sleepReal(5);
});

await test('abortableSleep: abort returns promptly and clears its long timeout', async () => {
  const baseline = timeoutCount();
  const ac = new AbortController();
  const sleeping = abortableSleep(5000, ac.signal);
  assert.ok(timeoutCount() >= baseline + 1, 'sleep timer should be armed');
  const started = Date.now();
  ac.abort('off');
  assert.equal(await within(sleeping, 200, 'sleep abort'), 'aborted');
  assert.ok(Date.now() - started < 100);
  assert.equal(timeoutCount(), baseline, 'sleep timeout must be cleared on abort');
  assert.equal(await within(abortableSleep(15, new AbortController().signal), 200, 'sleep elapsed'), 'elapsed');
});

await test('createAbortDeadline: timeout/caller/ticket abort reasons and cleanup', async () => {
  const baseline = timeoutCount();
  const caller = new AbortController();
  const ticket = new AbortController();
  const timed = createAbortDeadline(caller.signal, ticket.signal, 30);
  await within(new Promise((resolve) => timed.signal.addEventListener('abort', resolve, { once: true })), 250, 'deadline timeout');
  assert.equal(timed.signal.aborted, true);
  assert.equal(timed.signal.reason, 'timeout');
  timed.dispose();
  timed.dispose();
  assert.equal(timeoutCount(), baseline, 'deadline timeout must clear itself');

  const caller2 = new AbortController();
  const dl2 = createAbortDeadline(caller2.signal, new AbortController().signal, 0);
  caller2.abort('parent');
  assert.equal(dl2.signal.aborted, true);
  assert.equal(dl2.signal.reason, 'caller');
  dl2.dispose();

  const ticket3 = new AbortController();
  const dl3 = createAbortDeadline(new AbortController().signal, ticket3.signal, 5000);
  assert.ok(timeoutCount() >= baseline + 1);
  ticket3.abort('disabled');
  assert.equal(dl3.signal.aborted, true);
  assert.equal(dl3.signal.reason, 'disabled');
  dl3.dispose();
  assert.equal(timeoutCount(), baseline, 'ticket abort must clear deadline timeout');
});

// ---------------------------------------------------------------------------
// Real Cordis plugin: ON/OFF semantics
// ---------------------------------------------------------------------------

await test('real Cordis: plugin mounts once with one tools/execute listener and two fiber effects', async () => {
  const w = await makeWorld({ enabled: false });
  assert.equal(w.hookCount(), 1);
  assert.equal(w.fiber.state, 2);
  const labels = w.fiber.getEffects().map((effect) => effect.label).sort();
  assert.deepEqual(labels, ['ctx.on("tools/execute")', 'opencode-old-ui-waiter.lifetime']);
});

for (const tool of ACTIVATION_TOOLS) {
  await test('ON holds ' + tool + ' until child idle, resolves name to id, returns identical original result', async () => {
    const w = await makeWorld({ options: { tools: ACTIVATION_TOOLS, maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
    let child = null;
    let finished = false;
    const pending = w.call(tool, { name: 'a-' + tool, onChild: (c) => { child = c; } });
    pending.then(() => { finished = true; }, () => { finished = true; });
    await waitUntil(() => child !== null, 1000, 'child created');
    await sleepReal(25);
    assert.equal(finished, false, 'must stay blocked while child is running');
    assert.equal(w.results.length, 1);
    assert.equal(child.idleCalls, 1, 'whenIdle exactly once');
    assert.equal(w.stats.resolveCalls, 1);
    const args = w.stats.resolveArgs[0];
    assert.equal(args.caller, w.parent);
    assert.equal(args.name, 'a-' + tool);
    assert.equal(args.signal instanceof AbortSignal, true);
    assert.equal(args.signal.aborted, false);
    child.finish();
    child.dispose();
    const result = await within(pending, 500, 'ON ' + tool);
    assert.equal(result, w.results[0], 'same result object, not a clone');
    activationOutput(result.value, 'a-' + tool);
    assert.equal(result.isError, false);
    assert.equal(result.content[0].text, 'started ' + tool);
    assert.equal(result.meta.tool, tool);
    assert.deepEqual(w.warnLogs(), []);
    assert.equal(w.hookCount(), 1);
  });
}

await test('OFF: all four activation tools return asynchronously without resolveName or whenIdle', async () => {
  const w = await makeWorld({ enabled: false, options: { tools: ACTIVATION_TOOLS, maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  assert.equal(w.hookCount(), 1, 'adapter is mounted even while master is OFF');
  for (const tool of ACTIVATION_TOOLS) {
    let child = null;
    const started = Date.now();
    const result = await within(w.call(tool, { name: 'off-' + tool, onChild: (c) => { child = c; } }), 200, 'OFF ' + tool);
    const elapsed = Date.now() - started;
    assert.ok(elapsed < 100, 'OFF ' + tool + ' should not wait, elapsed=' + elapsed);
    assert.equal(child.idleCalls, 0);
    assert.equal(w.stats.resolveCalls, 0);
    assert.equal(result, w.results[w.results.length - 1]);
    activationOutput(result.value, 'off-' + tool);
    child.finish();
    child.dispose();
  }
  assert.deepEqual(w.warnLogs(), []);
  assert.equal(w.hookCount(), 1);
});

await test('live OFF -> ON -> OFF cycles: one listener, each ON waits exactly once, no duplicate tickets', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ACTIVATION_TOOLS, maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  for (let round = 1; round <= 3; round += 1) {
    w.setEnabled(true);
    let child = null;
    let done = false;
    const pending = w.call('task', { name: 'cycle-' + round, onChild: (c) => { child = c; } });
    pending.then(() => { done = true; }, () => { done = true; });
    await waitUntil(() => child !== null, 1000, 'cycle child');
    await sleepReal(15);
    assert.equal(done, false, 'round ' + round + ' should still be waiting');
    assert.equal(child.idleCalls, 1, 'round ' + round + ' duplicate whenIdle call');
    assert.equal(w.hookCount(), 1, 'round ' + round + ' duplicate listener');
    child.finish();
    child.dispose();
    const result = await within(pending, 500, 'cycle ' + round);
    assert.equal(result, w.results[w.results.length - 1]);
    assert.equal(w.hookCount(), 1);

    w.setEnabled(false);
    let offChild = null;
    const offResult = await within(w.call('task', { name: 'cycle-off-' + round, onChild: (c) => { offChild = c; } }), 200, 'cycle off ' + round);
    assert.equal(offChild.idleCalls, 0);
    assert.equal(offResult, w.results[w.results.length - 1]);
    assert.equal(w.hookCount(), 1);
    offChild.finish();
    offChild.dispose();
  }
  assert.deepEqual(w.warnLogs(), []);
  assert.equal(w.stats.resolveCalls, 3, 'only the three ON cycles resolve a child');
});

await test('OFF during an in-flight join releases promptly, keeps child running; next ON waits again once', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ACTIVATION_TOOLS, maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const pending = w.call('subagent', { name: 'toggle-inflight', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'inflight child');
  await sleepReal(20);
  assert.equal(done, false);
  const started = Date.now();
  w.setEnabled(false);
  const result = await within(pending, 300, 'OFF releases inflight');
  const latency = Date.now() - started;
  assert.ok(latency < 150, 'OFF release latency ' + latency + 'ms');
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'toggle-inflight');
  assert.equal(child.status, 'running', 'waiter must not cancel or finish the child');
  assert.equal(child.idleCalls, 1);
  assert.deepEqual(w.warnLogs(), []);
  assert.equal(w.hookCount(), 1);

  w.setEnabled(true);
  let second = null;
  let doneSecond = false;
  const pendingSecond = w.call('subagent', { name: 'after-reenable', onChild: (c) => { second = c; } });
  pendingSecond.then(() => { doneSecond = true; }, () => { doneSecond = true; });
  await waitUntil(() => second !== null, 1000, 'second child');
  await sleepReal(25);
  assert.equal(doneSecond, false, 'new ON call must wait');
  assert.equal(second.idleCalls, 1);
  child.finish();
  child.dispose();
  await sleepReal(12);
  assert.equal(doneSecond, false, 'old child finishing after OFF must not release the new wait');
  second.finish();
  second.dispose();
  const secondResult = await within(pendingSecond, 300, 'second wait');
  assert.equal(secondResult, w.results[1]);
  assert.deepEqual(w.warnLogs(), []);
  assert.equal(w.hookCount(), 1);
});

await test('OFF during a descendant-poll sleep releases promptly and clears the long sleep timer', async () => {
  const baseline = timeoutCount();
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 5000 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'sleep-parent', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'sleep parent child');
  const grand = w.mkChild('sleep-parent/grand');
  w.desc.set(child.id, [{ kind: 'child', id: grand.id, activity: 'running' }]);
  child.finish();
  await waitUntil(() => w.stats.listCalls >= 1, 1000, 'listDescendants called');
  await sleepReal(20);
  assert.equal(done, false, 'should be sleeping while resident grandchild runs');
  const started = Date.now();
  w.setEnabled(false);
  const result = await within(pending, 300, 'OFF breaks sleep');
  const latency = Date.now() - started;
  assert.ok(latency < 150, 'OFF sleep release latency ' + latency + 'ms');
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'sleep-parent');
  assert.equal(grand.status, 'running', 'grandchild must not be cancelled');
  assert.deepEqual(w.warnLogs(), []);
  await sleepReal(25);
  assert.equal(timeoutCount(), baseline, 'sleep and monitor timers must be cleared');
  grand.dispose();
  child.dispose();
});

await test('OFF while awaiting next(): returns activation after body, but never starts waiting', async () => {
  const w = await makeWorld({ enabled: true, spawnDelay: 70, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child = null;
  const started = Date.now();
  const pending = w.call('task', { name: 'off-in-next', onChild: (c) => { child = c; } });
  await sleepReal(15);
  w.setEnabled(false);
  const result = await within(pending, 400, 'OFF in next');
  const elapsed = Date.now() - started;
  assert.ok(elapsed >= 55, 'call should have spent time in the tool body');
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'off-in-next');
  assert.equal(child.idleCalls, 0, 'must not call whenIdle after policy was turned OFF');
  assert.equal(w.stats.resolveCalls, 0);
  assert.deepEqual(w.warnLogs(), []);
  child.finish();
  child.dispose();
});

await test('OFF during pending resolveName releases promptly even if the service ignores its abort signal', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  w.state.resolveHook = () => new Promise(() => {});
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'resolve-forever', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => w.stats.resolveCalls === 1, 1000, 'resolveName called');
  await sleepReal(15);
  assert.equal(done, false);
  const started = Date.now();
  w.setEnabled(false);
  const result = await within(pending, 300, 'OFF resolve');
  const latency = Date.now() - started;
  assert.ok(latency < 150, 'OFF latency during resolveName ' + latency + 'ms');
  assert.equal(result, w.results[0]);
  assert.equal(child.status, 'running');
  assert.equal(child.idleCalls, 0);
  assert.deepEqual(w.warnLogs(), []);
  child.finish();
  child.dispose();
});

// ---------------------------------------------------------------------------
// Pass-through eligibility and tool set
// ---------------------------------------------------------------------------

await test('non-activation tools (send_message, wait_agent, list_agents) pass through untouched even with tools:*', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['*'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  for (const tool of ['send_message', 'wait_agent', 'list_agents']) {
    const result = await within(w.call(tool, {}), 150, tool);
    assert.equal(result, w.results[w.results.length - 1]);
    assert.notEqual(result.value.kind, 'activation');
  }
  assert.equal(w.stats.resolveCalls, 0);
  assert.equal(w.stats.listCalls, 0);
  assert.deepEqual(w.warnLogs(), []);
});

await test('isError activation result passes through untouched without resolving or waiting', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ACTIVATION_TOOLS, maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  let child = null;
  const result = await within(w.call('task', { name: 'errored-activation', isError: true, onChild: (c) => { child = c; } }), 150, 'isError');
  assert.equal(result, w.results[0]);
  assert.equal(result.isError, true);
  activationOutput(result.value);
  assert.equal(child.idleCalls, 0);
  assert.equal(w.stats.resolveCalls, 0);
  assert.deepEqual(w.warnLogs(), []);
  child.finish();
  child.dispose();
});

await test('exec.agent undefined or null passes through untouched without resolving or waiting', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ACTIVATION_TOOLS, maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  for (const agent of [undefined, null]) {
    let child = null;
    const result = await within(w.call('task', { name: 'no-caller-' + String(agent), onChild: (c) => { child = c; } }, { agent }), 150, 'no caller');
    assert.equal(result, w.results[w.results.length - 1]);
    activationOutput(result.value);
    assert.equal(child.idleCalls, 0);
  }
  assert.equal(w.stats.resolveCalls, 0);
  assert.equal(w.stats.listCalls, 0);
  assert.deepEqual(w.warnLogs(), []);
});

await test('tools allow-list filters by effective tool name, including a renamed activation tool', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task', 'renamed_task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let deniedChild = null;
  const denied = await within(w.call('subagent', { name: 'not-allowlisted', onChild: (c) => { deniedChild = c; } }), 200, 'not allowlisted');
  assert.equal(denied, w.results[0]);
  assert.equal(deniedChild.idleCalls, 0);
  assert.equal(w.stats.resolveCalls, 0);
  deniedChild.finish();
  deniedChild.dispose();

  let renamedChild = null;
  let done = false;
  const pending = w.call('renamed_task', { name: 'allowed-renamed', onChild: (c) => { renamedChild = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => renamedChild !== null, 1000, 'renamed child');
  await sleepReal(20);
  assert.equal(done, false, 'allow-listed effective name must wait');
  assert.equal(renamedChild.idleCalls, 1);
  assert.equal(w.stats.resolveCalls, 1);
  renamedChild.finish();
  renamedChild.dispose();
  const allowed = await within(pending, 300, 'renamed_task wait');
  assert.equal(allowed, w.results[w.results.length - 1]);
  assert.deepEqual(w.warnLogs(), []);
});

await test("tools '*' accepts arbitrary activation-shaped tools", async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['*'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const pending = w.call('act_custom', { name: 'wild-child', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'wildcard child');
  await sleepReal(20);
  assert.equal(done, false);
  child.finish();
  child.dispose();
  const result = await within(pending, 300, 'wildcard wait');
  assert.equal(result, w.results[0]);
  assert.deepEqual(w.warnLogs(), []);
});

// ---------------------------------------------------------------------------
// Child lookup and join edge cases
// ---------------------------------------------------------------------------

await test('already-idle direct child: resolved whenIdle returns immediately with original activation', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child = null;
  const pending = w.call('task', { name: 'already-idle', childOptions: { status: 'idle' }, onChild: (c) => { child = c; } });
  const result = await within(pending, 200, 'already idle');
  assert.equal(result, w.results[0]);
  assert.equal(child.idleCalls, 1);
  assert.deepEqual(w.warnLogs(), []);
  child.dispose();
});

await test('missing local Agent (already finished/unloaded or non-local id) returns immediately without whenIdle', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  let child = null;
  const started = Date.now();
  const pending = w.call('task', { name: 'vanished-child', removeChildBeforeReturn: true, onChild: (c) => { child = c; } });
  const result = await within(pending, 250, 'missing agent');
  assert.ok(Date.now() - started < 150);
  assert.equal(result, w.results[0]);
  assert.equal(child.idleCalls, 0, 'whenIdle must not be called after child lookup returned undefined');
  assert.equal(child.disposed, true);
  assert.equal(w.stats.resolveCalls, 1);
  assert.equal(w.stats.listCalls, 0);
  assert.deepEqual(w.warnLogs(), []);
});

await test('synchronous thenable from whenIdle is joined correctly', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child = null;
  const pending = w.call('task', {
    name: 'sync-thenable',
    onChild: (c) => {
      child = c;
      c.whenIdleImpl = () => ({ then(resolve) { resolve('done'); } });
    },
  });
  const result = await within(pending, 250, 'sync thenable child');
  assert.equal(result, w.results[0]);
  assert.equal(child.idleCalls, 1);
  assert.deepEqual(w.warnLogs(), []);
});

await test('rejected whenIdle logs a warning, returns original activation, and leaves no unhandled rejection', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child = null;
  const pending = w.call('task', {
    name: 'reject-idle',
    onChild: (c) => {
      child = c;
      c.whenIdleImpl = () => Promise.reject(new Error('idle exploded'));
    },
  });
  const result = await within(pending, 300, 'reject whenIdle');
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'reject-idle');
  assert.equal(child.idleCalls, 1);
  const logs = w.warnLogs();
  assert.equal(logs.length, 1, 'one warning expected: ' + JSON.stringify(logs));
  assert.ok(logs[0].includes('whenIdle() rejected') && logs[0].includes('reject-idle') && logs[0].includes('task'), logs[0]);
  await sleepReal(20);
  assert.equal(unhandled.length, 0, 'rejected whenIdle must be consumed');
  child.finish();
  child.dispose();
});

await test('synchronous throw from whenIdle logs a warning and returns original activation', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['subagent'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child = null;
  const pending = w.call('subagent', {
    name: 'throw-idle',
    onChild: (c) => {
      child = c;
      c.whenIdleImpl = () => { throw new Error('sync idle exploded'); };
    },
  });
  const result = await within(pending, 300, 'throw whenIdle');
  assert.equal(result, w.results[0]);
  const logs = w.warnLogs();
  assert.equal(logs.length, 1, 'one warning expected: ' + JSON.stringify(logs));
  assert.ok(logs[0].includes('sync idle exploded') && logs[0].includes('throw-idle'), logs[0]);
  child.finish();
  child.dispose();
});

// ---------------------------------------------------------------------------
// Descendants
// ---------------------------------------------------------------------------

await test('waitForDescendants:false skips listDescendants after direct child becomes idle', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'no-descendants', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'child');
  await sleepReal(15);
  assert.equal(done, false);
  child.finish();
  child.dispose();
  const result = await within(pending, 300, 'no descendants');
  assert.equal(result, w.results[0]);
  assert.equal(w.stats.listCalls, 0);
  assert.deepEqual(w.warnLogs(), []);
});

await test('running descendant keeps call waiting after direct child idle; resolves after descendant idle and two clean scans', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'desc-parent', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'parent child');
  const grand = w.mkChild('desc-parent/grand');
  w.desc.set(child.id, [{ kind: 'child', id: grand.id, activity: 'running' }]);
  await sleepReal(15);
  child.finish();
  await sleepReal(85);
  assert.equal(done, false, 'running grandchild must prolong wait');
  assert.ok(w.stats.listCalls >= 1);
  grand.finish();
  const result = await within(pending, 500, 'grandchild idle');
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  assert.ok(w.stats.listCalls >= 4, 'expected busy scans followed by two clean scans, got ' + w.stats.listCalls);
  assert.deepEqual(w.warnLogs(), []);
  grand.dispose();
  child.dispose();
});

await test('parked idle resident descendant (activity:running, Agent.status:idle) does not hang and needs two clean scans', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 25 } });
  let child = null;
  let done = false;
  const started = Date.now();
  const pending = w.call('task', { name: 'parked-parent', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'parked parent');
  const parked = w.mkChild('parked-parent/parked', { status: 'idle', resident: true });
  w.desc.set(child.id, [{ kind: 'child', id: parked.id, activity: 'running' }]);
  child.finish();
  const result = await within(pending, 400, 'parked descendant');
  const elapsed = Date.now() - started;
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  assert.equal(w.stats.listCalls, 2, 'two clean scans are required for a non-empty resident list');
  assert.ok(elapsed >= 20, 'two scans must be separated by the poll sleep, elapsed=' + elapsed);
  assert.ok(elapsed < 350, 'must not wait indefinitely for parked resident, elapsed=' + elapsed);
  assert.deepEqual(w.warnLogs(), []);
  parked.dispose();
  child.dispose();
});

await test('no descendants (rows.length === 0) exits immediately without an extra poll interval', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 300 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'leaf-parent', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'leaf child');
  await sleepReal(15);
  assert.equal(done, false);
  const started = Date.now();
  child.finish();
  const result = await within(pending, 500, 'leaf after idle');
  const afterIdle = Date.now() - started;
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  assert.equal(w.stats.listCalls, 1);
  assert.ok(afterIdle < 150, 'empty descendant list must not sleep, afterIdle=' + afterIdle + 'ms');
  assert.deepEqual(w.warnLogs(), []);
  child.dispose();
});

await test('running descendant without a resolvable Agent is treated as busy (status fallback running)', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'ghost-desc-parent', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'ghost parent');
  w.desc.set(child.id, [{ kind: 'child', id: 'ghost-no-agent', activity: 'running' }]);
  await sleepReal(15);
  child.finish();
  await sleepReal(65);
  assert.equal(done, false, 'unresolved Agent.status must default to running/busy');
  assert.ok(w.stats.listCalls >= 2);
  w.desc.set(child.id, []);
  const result = await within(pending, 400, 'ghost removed');
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  assert.deepEqual(w.warnLogs(), []);
  child.dispose();
});

await test('diagnostic with a live running Agent is busy: warns once per unique id/reason pair, stays blocked over scans, then fails open with existing warning when Agent is no longer running', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'diag-running-parent', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'diagnostic running parent');
  const grand = w.mkChild('diag-running-grand', { id: 'g-running-diag', status: 'running', resident: true });
  w.desc.set(child.id, [
    { kind: 'diagnostic', id: grand.id, reason: 'unavailable', parentId: child.id, depth: 1 },
    { kind: 'diagnostic', id: grand.id, reason: 'corrupt', parentId: child.id, depth: 1 },
    { kind: 'diagnostic', id: grand.id, reason: 'unavailable', parentId: child.id, depth: 1 },
  ]);
  child.finish();
  await waitUntil(() => w.stats.listCalls >= 4, 1000, 'several diagnostic scans');
  assert.equal(done, false, 'diagnostic behind a live running Agent must be treated as busy, never a clean scan');
  let logs = w.warnLogs();
  assert.equal(logs.length, 2, 'one warning per unique id/reason pair, duplicates and later scans are quiet: ' + JSON.stringify(logs));
  const unavailable = logs.find((line) => line.includes('reason="unavailable"'));
  const corrupt = logs.find((line) => line.includes('reason="corrupt"'));
  assert.ok(unavailable && unavailable.includes('diagnostic') && unavailable.includes('id="g-running-diag"'), String(unavailable));
  assert.ok(unavailable.includes('local Agent.status=running') && unavailable.includes('fail-open') && unavailable.includes('diag-running-parent') && unavailable.includes('task'), unavailable);
  assert.ok(corrupt && corrupt.includes('id="g-running-diag"') && corrupt.includes('local Agent.status=running'), String(corrupt));

  grand.status = 'idle';
  const result = await within(pending, 400, 'diagnostic Agent no longer running');
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'diag-running-parent');
  assert.ok(w.stats.listCalls >= 5, 'should take another scan after Agent leaves running state');
  logs = w.warnLogs();
  assert.equal(logs.length, 2, 'fail-open after prior busy scans must not spam warnings');
  assert.deepEqual(unhandled, []);
  grand.dispose();
  child.dispose();
});

await test('diagnostic without a local Agent fails open promptly with explicit warning and never waits for clean scans', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 300 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'diag-ghost-parent', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'diagnostic ghost parent');
  w.desc.set(child.id, [{ kind: 'diagnostic', id: 'g-missing-diag', reason: 'corrupt', parentId: child.id, depth: 1 }]);
  child.finish();
  const result = await within(pending, 250, 'unknown diagnostic fail-open');
  assert.equal(done, true);
  assert.equal(result, w.results[0], 'original activation result must be returned on explicit fail-open');
  activationOutput(result.value, 'diag-ghost-parent');
  assert.equal(w.stats.listCalls, 1, 'unknown diagnostic must not be counted as clean and sleep for another scan');
  const logs = w.warnLogs();
  assert.equal(logs.length, 1, 'one explicit warning expected: ' + JSON.stringify(logs));
  assert.ok(logs[0].includes('diagnostic') && logs[0].includes('id="g-missing-diag"') && logs[0].includes('reason="corrupt"'), logs[0]);
  assert.ok(logs[0].includes('local Agent.status=missing') && logs[0].includes('fail-open') && logs[0].includes('diag-ghost-parent') && logs[0].includes('task'), logs[0]);
  assert.deepEqual(unhandled, []);
  child.dispose();
});

await test('diagnostic whose local Agent exists but is idle fails open explicitly without unbounded polling', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 300 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'diag-idle-parent', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'diagnostic idle parent');
  const idleDescendant = w.mkChild('diag-idle-grand', { id: 'g-idle-diag', status: 'idle', resident: true });
  w.desc.set(child.id, [{ kind: 'diagnostic', id: idleDescendant.id, reason: 'unsupported', parentId: child.id, depth: 1 }]);
  child.finish();
  const result = await within(pending, 250, 'idle diagnostic fail-open');
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  assert.equal(w.stats.listCalls, 1, 'unknown idle subtree must not be treated as clean or busy forever without timeout');
  const logs = w.warnLogs();
  assert.equal(logs.length, 1, 'one explicit warning expected: ' + JSON.stringify(logs));
  assert.ok(logs[0].includes('id="g-idle-diag"') && logs[0].includes('reason="unsupported"'), logs[0]);
  assert.ok(logs[0].includes('local Agent.status=idle') && logs[0].includes('fail-open'), logs[0]);
  assert.deepEqual(unhandled, []);
  idleDescendant.dispose();
  child.dispose();
});

await test('unknown diagnostic fails open only after known running descendants are idle; known work is awaited first', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'diag-mixed-parent', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'diagnostic mixed parent');
  const knownRunning = w.mkChild('diag-mixed-known-child', { id: 'g-known-running', status: 'running', resident: true });
  w.desc.set(child.id, [
    { kind: 'diagnostic', id: 'g-unknown-mixed', reason: 'unavailable', parentId: child.id, depth: 1 },
    { kind: 'child', id: knownRunning.id, activity: 'running', parentId: child.id, depth: 1 },
  ]);
  child.finish();
  await waitUntil(() => w.stats.listCalls >= 3, 1000, 'mixed scans while known running');
  assert.equal(done, false, 'unknown diagnostic must not cause early fail-open while known running work remains');
  assert.equal(w.warnLogs().length, 1, 'unknown branch warned once while mixed scans continue');
  assert.ok(w.warnLogs()[0].includes('id="g-unknown-mixed"') && w.warnLogs()[0].includes('diag-mixed-parent'), w.warnLogs()[0]);
  knownRunning.finish();
  const result = await within(pending, 400, 'mixed known child idle then fail-open');
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  assert.ok(w.stats.listCalls >= 4);
  assert.equal(w.warnLogs().length, 1, 'no repeated warning while polling or on final fail-open');
  assert.deepEqual(unhandled, []);
  knownRunning.dispose();
  child.dispose();
});

await test('maxWaitMs bounds a diagnostic kept busy by a live running Agent; warning once, descendants not cancelled, timers cleaned', async () => {
  const baseline = timeoutCount();
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 70, waitForDescendants: true, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const started = Date.now();
  const pending = w.call('task', { name: 'diag-timeout-parent', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'diagnostic timeout parent');
  const grand = w.mkChild('diag-timeout-grand', { id: 'g-diag-timeout', status: 'running', resident: true });
  w.desc.set(child.id, [{ kind: 'diagnostic', id: grand.id, reason: 'unavailable', parentId: child.id, depth: 1 }]);
  child.finish();
  const result = await within(pending, 500, 'diagnostic maxWaitMs');
  const elapsed = Date.now() - started;
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'diag-timeout-parent');
  assert.ok(elapsed >= 55, 'returned before diagnostic budget: ' + elapsed);
  assert.ok(elapsed < 300, 'diagnostic timeout too late: ' + elapsed);
  assert.equal(grand.status, 'running', 'deadline must not cancel live descendant behind diagnostic');
  assert.ok(w.stats.listCalls >= 2, 'should poll busy diagnostic before deadline');
  const logs = w.warnLogs();
  assert.equal(logs.length, 1, 'busy diagnostic must warn once across multiple scans: ' + JSON.stringify(logs));
  assert.ok(logs[0].includes('id="g-diag-timeout"') && logs[0].includes('local Agent.status=running'), logs[0]);
  await sleepReal(30);
  assert.equal(timeoutCount(), baseline, 'deadline timer and monitor must be cleared after diagnostic wait ends');
  assert.deepEqual(unhandled, []);
  grand.dispose();
  child.dispose();
});

await test('OFF releases a diagnostic kept busy by a live running Agent promptly and clears its long poll timer', async () => {
  const baseline = timeoutCount();
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 5000 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'diag-off-parent', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'diagnostic OFF parent');
  const grand = w.mkChild('diag-off-grand', { id: 'g-diag-off', status: 'running', resident: true });
  w.desc.set(child.id, [{ kind: 'diagnostic', id: grand.id, reason: 'unavailable', parentId: child.id, depth: 1 }]);
  child.finish();
  await waitUntil(() => w.stats.listCalls >= 1, 1000, 'diagnostic OFF first scan');
  await sleepReal(20);
  assert.equal(done, false, 'busy diagnostic should be sleeping between scans');
  assert.equal(w.warnLogs().length, 1);
  const started = Date.now();
  w.setEnabled(false);
  const result = await within(pending, 300, 'OFF releases busy diagnostic');
  const latency = Date.now() - started;
  assert.ok(latency < 150, 'OFF diagnostic release latency ' + latency + 'ms');
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  assert.equal(grand.status, 'running', 'OFF must not cancel descendant behind diagnostic');
  assert.equal(w.warnLogs().length, 1, 'no warning for expected OFF and no repeated diagnostic spam');
  await sleepReal(25);
  assert.equal(timeoutCount(), baseline, 'long poll sleep and monitor must be cleared on OFF');
  assert.deepEqual(unhandled, []);
  grand.dispose();
  child.dispose();
});

await test('listDescendants rejection logs a warning and returns original activation', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'list-throws', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'list error child');
  await sleepReal(15);
  w.state.throwList = true;
  child.finish();
  const result = await within(pending, 400, 'list throws');
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'list-throws');
  const logs = w.warnLogs();
  assert.equal(logs.length, 1, 'one warning expected: ' + JSON.stringify(logs));
  assert.ok(logs[0].includes('listing failed') && logs[0].includes('list-throws') && logs[0].includes('task'), logs[0]);
  assert.equal(w.stats.listCalls, 1);
  await sleepReal(10);
  assert.equal(unhandled.length, 0);
  child.dispose();
});

await test('listDescendants returning a non-array logs a warning and returns original activation', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  w.state.listHook = () => null;
  let child = null;
  const pending = w.call('task', { name: 'list-null', onChild: (c) => { child = c; } });
  await waitUntil(() => child !== null, 1000, 'list null child');
  child.finish();
  const result = await within(pending, 300, 'non-array list');
  assert.equal(result, w.results[0]);
  const logs = w.warnLogs();
  assert.equal(logs.length, 1, 'one warning expected: ' + JSON.stringify(logs));
  assert.ok(logs[0].includes('non-array') && logs[0].includes('list-null'), logs[0]);
  child.dispose();
});

await test('maxWaitMs bounds the whole wait, including descendant polling, without cancelling descendants', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 75, waitForDescendants: true, pollIntervalMs: 25 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'timeout-desc', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'timeout desc child');
  const grand = w.mkChild('timeout-desc/grand', { status: 'running', resident: true });
  w.desc.set(child.id, [{ kind: 'child', id: grand.id, activity: 'running' }]);
  await sleepReal(15);
  child.finish();
  const result = await within(pending, 500, 'timeout during descendant polling');
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'timeout-desc');
  assert.ok(w.stats.listCalls >= 1, 'should have reached descendant polling before deadline');
  assert.equal(grand.status, 'running', 'deadline must not cancel grandchild');
  assert.deepEqual(w.warnLogs(), []);
  grand.dispose();
  child.dispose();
});

// ---------------------------------------------------------------------------
// Parallelism, timeout, caller cancellation
// ---------------------------------------------------------------------------

await test('parallel calls wait independently for their own child; finishing one does not release the other', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ACTIVATION_TOOLS, maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child1 = null;
  let child2 = null;
  let ref1 = null;
  let ref2 = null;
  let done1 = false;
  let done2 = false;
  const pending1 = w.call('task', { name: 'par-1', onChild: (c) => { child1 = c; }, onResult: (r) => { ref1 = r; } });
  const pending2 = w.call('subagent', { name: 'par-2', onChild: (c) => { child2 = c; }, onResult: (r) => { ref2 = r; } });
  pending1.then(() => { done1 = true; }, () => { done1 = true; });
  pending2.then(() => { done2 = true; }, () => { done2 = true; });
  await waitUntil(() => child1 !== null && child2 !== null, 1000, 'parallel children');
  await sleepReal(25);
  assert.equal(done1, false);
  assert.equal(done2, false);
  assert.equal(child1.idleCalls, 1);
  assert.equal(child2.idleCalls, 1);
  child1.finish();
  child1.dispose();
  const result1 = await within(pending1, 300, 'parallel first');
  await sleepReal(35);
  assert.equal(done1, true, 'first child done');
  assert.equal(done2, false, 'second call must still wait');
  assert.equal(child2.status, 'running');
  assert.equal(child2.idleCalls, 1);
  child2.finish();
  child2.dispose();
  const result2 = await within(pending2, 300, 'parallel second');
  assert.equal(result1, ref1);
  assert.equal(result2, ref2);
  assert.notEqual(result1, result2);
  activationOutput(result1.value, 'par-1');
  activationOutput(result2.value, 'par-2');
  assert.equal(w.stats.resolveCalls, 2);
  assert.deepEqual(w.warnLogs(), []);
});

await test('maxWaitMs: returns original activation at budget, leaves child running, logs nothing, clears timers/tickets', async () => {
  const baseline = timeoutCount();
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 70, waitForDescendants: true, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const started = Date.now();
  const pending = w.call('task', { name: 'slow-child', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  const result = await within(pending, 500, 'maxWaitMs timeout');
  const elapsed = Date.now() - started;
  assert.equal(done, true);
  assert.ok(elapsed >= 55, 'returned before budget: ' + elapsed);
  assert.ok(elapsed < 300, 'timeout too late: ' + elapsed);
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'slow-child');
  assert.equal(child.status, 'running', 'timeout must not cancel child');
  assert.equal(child.idleCalls, 1);
  assert.equal(w.stats.listCalls, 0, 'timed out while joining direct child');
  assert.deepEqual(w.warnLogs(), [], 'expected timeout must not warn');
  await sleepReal(30);
  assert.equal(timeoutCount(), baseline, 'deadline timer and OFF monitor must be cleared after timeout');
  await sleepReal(40);
  assert.equal(child.idleCalls, 1, 'no late duplicate whenIdle after timeout');
  child.finish();
  child.dispose();
});

await test('maxWaitMs:0 arms no timeout and can wait longer than a finite budget would', async () => {
  const baseline = timeoutCount();
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'no-deadline', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'no deadline child');
  await sleepReal(80);
  assert.equal(done, false, '0 must mean no timer');
  assert.equal(timeoutCount(), baseline + 1, 'only the short OFF monitor interval should be active, no deadline timer');
  assert.deepEqual(w.warnLogs(), []);
  child.finish();
  child.dispose();
  const result = await within(pending, 300, 'finish no deadline');
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  await sleepReal(25);
  assert.equal(timeoutCount(), baseline, 'OFF monitor must stop once no tickets remain');
});

await test('exec.signal abort releases active wait promptly, keeps child running, logs nothing', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['subagent'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  const ac = new AbortController();
  let child = null;
  let done = false;
  const pending = w.call('subagent', { name: 'cancel-me', onChild: (c) => { child = c; } }, { signal: ac.signal });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'cancel child');
  await sleepReal(20);
  assert.equal(done, false);
  const started = Date.now();
  ac.abort('parent cancelled turn');
  const result = await within(pending, 250, 'caller abort');
  const latency = Date.now() - started;
  assert.ok(latency < 100, 'caller abort latency ' + latency + 'ms');
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'cancel-me');
  assert.equal(child.status, 'running', 'caller cancellation must not cancel child');
  assert.equal(child.idleCalls, 1);
  assert.deepEqual(w.warnLogs(), []);
  child.finish();
  child.dispose();
});

await test('exec.signal already aborted before waiting: no resolveName and no whenIdle', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  const ac = new AbortController();
  ac.abort('already cancelled');
  let child = null;
  const result = await within(w.call('task', { name: 'pre-aborted', onChild: (c) => { child = c; } }, { signal: ac.signal }), 200, 'pre-aborted caller');
  assert.equal(result, w.results[0]);
  assert.equal(child.idleCalls, 0);
  assert.equal(w.stats.resolveCalls, 0);
  assert.deepEqual(w.warnLogs(), []);
  child.finish();
  child.dispose();
});

await test('exec.signal is read after next(): swapped signal, not the pre-next one, controls the wait', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  const original = new AbortController();
  const swapped = new AbortController();
  let child = null;
  let done = false;
  const pending = w.call('task', {
    name: 'signal-swap',
    onChild: (c) => { child = c; },
    beforeReturn: (exec) => { exec.signal = swapped.signal; },
  }, { signal: original.signal });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'swap child');
  await sleepReal(15);
  original.abort('stale pre-next signal');
  await sleepReal(25);
  assert.equal(done, false, 'aborting pre-next signal must not release wait that uses swapped signal');
  const started = Date.now();
  swapped.abort('current pipeline signal');
  const result = await within(pending, 250, 'swapped signal abort');
  assert.ok(Date.now() - started < 100);
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  assert.equal(child.status, 'running');
  assert.equal(child.idleCalls, 1);
  assert.deepEqual(w.warnLogs(), []);
  child.finish();
  child.dispose();
});

// ---------------------------------------------------------------------------
// Disposal and accessor failures
// ---------------------------------------------------------------------------

await test('dispose during active join releases wait, removes listener, clears timers, returns original activation', async () => {
  const baseline = timeoutCount();
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'dispose-join', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'dispose child');
  await sleepReal(20);
  assert.equal(done, false);
  const started = Date.now();
  await w.fiber.dispose();
  const result = await within(pending, 300, 'dispose releases join');
  assert.ok(Date.now() - started < 150, 'dispose release took too long');
  assert.equal(done, true);
  assert.equal(w.fiber.state, 4);
  assert.equal(w.hookCount(), 0, 'tools/execute listener must be removed');
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'dispose-join');
  assert.equal(child.status, 'running', 'dispose must not cancel child');
  assert.equal(child.idleCalls, 1);
  assert.deepEqual(w.warnLogs(), []);
  await sleepReal(25);
  assert.equal(timeoutCount(), baseline, 'monitor/deadline timers must be gone after dispose');
  child.finish();
  child.dispose();
});

await test('dispose during active await next() prevents any late wait when the body finishes', async () => {
  const w = await makeWorld({ enabled: true, spawnDelay: 70, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  let child = null;
  const started = Date.now();
  const pending = w.call('task', { name: 'dispose-in-next', onChild: (c) => { child = c; } });
  await sleepReal(15);
  await w.fiber.dispose();
  assert.ok(Date.now() - started < 60, 'dispose should not wait for the in-flight tool body');
  const result = await within(pending, 400, 'dispose during next');
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'dispose-in-next');
  assert.equal(child.idleCalls, 0, 'disposed adapter must not start waiting after next()');
  assert.equal(w.stats.resolveCalls, 0);
  assert.equal(w.hookCount(), 0);
  assert.deepEqual(w.warnLogs(), []);
  child.finish();
  child.dispose();
});

await test('dispose during descendant-poll sleep releases promptly and clears the long sleep timer', async () => {
  const baseline = timeoutCount();
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 5000 } });
  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'dispose-sleep', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'dispose sleep child');
  const grand = w.mkChild('dispose-sleep/grand');
  w.desc.set(child.id, [{ kind: 'child', id: grand.id, activity: 'running' }]);
  child.finish();
  await waitUntil(() => w.stats.listCalls >= 1, 1000, 'dispose list called');
  await sleepReal(20);
  assert.equal(done, false);
  const started = Date.now();
  await w.fiber.dispose();
  const result = await within(pending, 300, 'dispose during sleep');
  assert.ok(Date.now() - started < 150, 'dispose while sleeping took too long');
  assert.equal(done, true);
  assert.equal(result, w.results[0]);
  assert.equal(grand.status, 'running');
  assert.equal(w.hookCount(), 0);
  assert.deepEqual(w.warnLogs(), []);
  await sleepReal(25);
  assert.equal(timeoutCount(), baseline, 'long poll sleep and monitor must be cleared by dispose');
  grand.dispose();
  child.dispose();
});

await test('getOptions throwing is contained: warn once, disable waiting, pass through original result', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  w.state.getOptionsFn = () => { throw new Error('options exploded'); };
  let child = null;
  const result = await within(w.call('task', { name: 'bad-options', onChild: (c) => { child = c; } }), 200, 'bad options');
  assert.equal(result, w.results[0]);
  activationOutput(result.value, 'bad-options');
  assert.equal(child.idleCalls, 0);
  assert.equal(w.stats.resolveCalls, 0);
  const logs = w.warnLogs();
  assert.equal(logs.length, 1, 'one warning expected: ' + JSON.stringify(logs));
  assert.ok(logs[0].includes('getOptions() failed') && logs[0].includes('options exploded'), logs[0]);
  assert.equal(w.hookCount(), 1, 'listener stays mounted and healthy');
  child.finish();
  child.dispose();
});

await test('isEnabled throwing is contained: warn once, treat as disabled, pass through original result', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: true, pollIntervalMs: 20 } });
  w.state.isEnabledFn = () => { throw new Error('enabled exploded'); };
  let child = null;
  const result = await within(w.call('task', { name: 'bad-enabled', onChild: (c) => { child = c; } }), 200, 'bad enabled');
  assert.equal(result, w.results[0]);
  assert.equal(child.idleCalls, 0);
  assert.equal(w.stats.resolveCalls, 0);
  const logs = w.warnLogs();
  assert.equal(logs.length, 1, 'one warning expected: ' + JSON.stringify(logs));
  assert.ok(logs[0].includes('isEnabled() failed') && logs[0].includes('enabled exploded'), logs[0]);
  child.finish();
  child.dispose();
});

await test('live getOptions garbage is normalized: nonnegative finite timeout only, strict boolean descendants, trimmed tool allow-list', async () => {
  const w = await makeWorld({ enabled: true });
  w.state.getOptionsFn = () => ({
    maxWaitMs: NaN,
    waitForDescendants: 'yes',
    tools: [' task ', '', 'task', 42, 'subagent', null],
    pollIntervalMs: -5,
  });
  let delegateChild = null;
  const denied = await within(w.call('delegate_agent', { name: 'garbage-denied', onChild: (c) => { delegateChild = c; } }), 250, 'garbage filter delegate');
  assert.equal(denied, w.results[0]);
  assert.equal(delegateChild.idleCalls, 0);
  assert.equal(w.stats.resolveCalls, 0);
  delegateChild.finish();
  delegateChild.dispose();

  let child = null;
  let done = false;
  const pending = w.call('task', { name: 'garbage-allowed', onChild: (c) => { child = c; } });
  pending.then(() => { done = true; }, () => { done = true; });
  await waitUntil(() => child !== null, 1000, 'garbage task child');
  const resident = w.mkChild('garbage-descendant-running');
  w.desc.set(child.id, [{ kind: 'child', id: resident.id, activity: 'running' }]);
  await sleepReal(30);
  assert.equal(done, false, 'invalid maxWaitMs must become 0 (no immediate timeout), and duplicate task is one wait');
  assert.equal(child.idleCalls, 1);
  assert.ok(w.stats.resolveCalls === 1, 'only the allow-listed task resolves');
  child.finish();
  const result = await within(pending, 300, 'garbage task direct idle');
  assert.equal(done, true);
  assert.equal(result, w.results[w.results.length - 1]);
  assert.equal(w.stats.listCalls, 0, "waitForDescendants 'yes' must normalize to false, not Boolean('yes')");
  assert.deepEqual(w.warnLogs(), [], 'normalizable garbage is not an exception');
  resident.dispose();
  child.dispose();
});

await test('getOptions returning null disables waiting without throwing or warning', async () => {
  const w = await makeWorld({ enabled: true });
  w.state.getOptionsFn = () => null;
  let child = null;
  const result = await within(w.call('task', { name: 'null-options', onChild: (c) => { child = c; } }), 200, 'null options');
  assert.equal(result, w.results[0]);
  assert.equal(child.idleCalls, 0);
  assert.equal(w.stats.resolveCalls, 0);
  assert.deepEqual(w.warnLogs(), []);
  child.finish();
  child.dispose();
});

await test('missing or throwing ctx.logger falls back safely without breaking pass-through', async () => {
  const originalWarn = console.warn;
  const fallbackMessages = [];
  console.warn = (...args) => { fallbackMessages.push(args.join(' ')); };
  try {
    function fakeContext(logger) {
      let handler = null;
      let cleanup = null;
      const ctx = {
        logger,
        on(name, fn) { if (name === 'tools/execute') handler = fn; return () => {}; },
        effect(fn) { cleanup = fn(() => {}); return () => {}; },
        agents: { get() { return undefined; } },
        subagents: { async resolveName() { throw new Error('must not resolve'); }, async listDescendants() { return []; } },
      };
      const plugin = createWaiterPlugin({ isEnabled: () => true, getOptions: () => { throw new Error('options unavailable'); } });
      plugin.apply(ctx);
      return { handler, cleanup };
    }
    for (const logger of [undefined, null, {}, { warn() { throw new Error('logger broken'); } }]) {
      const fake = fakeContext(logger);
      const original = { isError: false, value: Object.freeze({ kind: 'activation', name: 'fakename' }), content: [] };
      const exec = { name: 'task', agent: 'parent', signal: new AbortController().signal };
      const before = fallbackMessages.length;
      const returned = await fake.handler(exec, async () => original);
      assert.equal(returned, original, 'pass-through must survive missing/broken logger');
      assert.equal(fallbackMessages.length, before + 1, 'console.warn fallback should receive one warning');
      assert.ok(fallbackMessages[fallbackMessages.length - 1].includes('getOptions() failed'));
      fake.cleanup();
    }
  } finally {
    console.warn = originalWarn;
  }
});

await test('next() rejection propagates unchanged; waiter does not swallow tool-body failures', async () => {
  const w = await makeWorld({ enabled: true, options: { tools: ['task'], maxWaitMs: 0, waitForDescendants: false, pollIntervalMs: 20 } });
  const expected = new Error('tool body exploded');
  let caught = null;
  try {
    await within(w.call('explode', { throwError: expected }), 250, 'next rejection');
  } catch (error) {
    caught = error;
  }
  assert.equal(caught, expected);
  assert.deepEqual(w.warnLogs(), []);
  assert.equal(w.hookCount(), 1);
});

await sleepReal(40);
await test('no unhandled rejections accumulated across joins, failures, aborts, timers and disposal', async () => {
  assert.deepEqual(unhandled, []);
});

const failed = results.filter((entry) => !entry.ok);
console.log('SUMMARY total=' + results.length + ' passed=' + (results.length - failed.length) + ' failed=' + failed.length);
if (failed.length > 0) {
  console.log('FAILED TESTS: ' + failed.map((entry) => entry.name).join(' || '));
}
process.exitCode = failed.length > 0 ? 1 : 0;
