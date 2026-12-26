/**
 * OpenCode Old UI — host root and single bundle entry.
 *
 * One Cordis plugin owns the reactive row config. Eight volatile master
 * toggles and one volatile options snapshot drive a serialized reconciliation
 * loop that mounts, updates and disposes vendored host plugins as children of
 * this fiber. The unified waiter is mounted once for the whole lifetime and
 * reads the master flag and its options live; client-only features (theme,
 * rightbar pin, compact button, file drag) have no host side and are ignored
 * here.
 */
import * as classicSidebar from './host/classic-sidebar/index.js'
import * as taskAgents from './host/task-agents/index.js'
import * as agentDelegate from './host/agent-delegate/index.js'
import * as messageRewind from './host/message-rewind/index.js'
import * as notify from './host/notify/index.js'
import * as trayFlash from './host/tray-flash/lib/index.js'
import * as desktopNotifications from './host/desktop-notifications/lib/index.js'
import * as notifyBridge from './host/notify-bridge/index.js'
import { createWaiterPlugin } from './host/waiter/index.js'
import { Config, BASE_WAIT_TOOLS, defaultOptions, normalizeOptions } from './config.js'

export { Config }

/** Plugin name of the host root (the client id is the package name). */
export const name = 'opencode-old-ui'

/** No root-level service dependency: children declare their own inject lists. */
export const inject = []

const LOG_PREFIX = '[opencode-old-ui]'
const TOAST_ENGINE_NOTIFY = 'dsh-notify'
const TOAST_ENGINE_DESKTOP = 'dsh-desktop-notifications'
// Inline task cards in the vendored client are keyed by the literal tool name 'task'.
// options.taskAgents.toolName stays in the schema for display only and is deliberately ignored.
const FIXED_TASK_TOOL_NAME = 'task'

function errorText(error) {
  if (error instanceof Error) return error.message || error.name
  try {
    return String(error)
  } catch {
    return 'unknown error'
  }
}

/** Read a volatile ref, a plain value, or fall back when a ref throws. */
function readSource(source, fallback) {
  if (source !== null && typeof source === 'object' && typeof source.get === 'function') {
    try {
      const value = source.get()
      return value === undefined ? fallback : value
    } catch {
      return fallback
    }
  }
  return source === undefined ? fallback : source
}

function stableStringify(value) {
  if (value === undefined) return 'undefined'
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map((item) => stableStringify(item)).join(',') + ']'
  return '{' + Object.keys(value).sort().map((key) => JSON.stringify(key) + ':' + stableStringify(value[key])).join(',') + '}'
}

function nonEmptyName(value, fallback) {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed !== '') return trimmed
  }
  return fallback
}

/** All tool names the unified waiter understands: user list + bases + the fixed task name + the configurable delegate name. */
export function effectiveWaiterTools(options) {
  const names = []
  const seen = new Set()
  const add = (list) => {
    if (!Array.isArray(list)) return
    for (const item of list) {
      if (typeof item !== 'string') continue
      const name = item.trim()
      if (name === '' || seen.has(name)) continue
      seen.add(name)
      names.push(name)
    }
  }
  add(options.waitForSubagent?.tools)
  add(BASE_WAIT_TOOLS)
  add([FIXED_TASK_TOOL_NAME])
  add([nonEmptyName(options.agentDelegate?.toolName, 'delegate_agent')])
  return names
}

/** Plain config for vendored task-agents: toolName is always fixed to task; its own waiting is off because the unified waiter owns it. */
export function buildTaskAgentsConfig(options) {
  const source = options.taskAgents
  const config = {
    toolName: FIXED_TASK_TOOL_NAME,
    wait: false,
    maxWaitMs: 0,
    waitForDescendants: false,
    descriptionLimit: source.descriptionLimit,
    waitSubagent: false,
    subagentToolName: 'subagent',
  }
  if (Array.isArray(source.agentsDirs) && source.agentsDirs.length > 0) config.agentsDirs = [...source.agentsDirs]
  return config
}

/** Plain config for agent-delegate: spawn is fixed because it is the reliable activation provider. */
export function buildAgentDelegateConfig(options) {
  return {
    provider: 'spawn',
    toolName: nonEmptyName(options.agentDelegate.toolName, 'delegate_agent'),
  }
}

/**
 * Host root body. Never raises a notification, touches the tray or performs a
 * destructive operation itself; mounting a feature only registers its host
 * listeners/routes in the child fiber.
 * @param ctx - root Cordis context.
 * @param config - resolved row config: volatile refs for the masters and options.
 */
export async function apply(ctx, config) {
  const rootConfig = config !== null && typeof config === 'object' ? config : {}
  const logger = ctx?.logger
  let disposed = false
  let shutdownPromise = null
  let offVolatile = null
  const warned = new Set()
  const active = new Map()
  let queue = Promise.resolve()

  const warn = (message, error) => {
    const text = LOG_PREFIX + ' ' + message + (error === undefined ? '' : ': ' + errorText(error))
    try {
      if (logger !== undefined && logger !== null && typeof logger.warn === 'function') logger.warn(text)
    } catch {
      /* logging must never break composition */
    }
  }
  const warnOnce = (key, message, error) => {
    if (warned.has(key)) return
    warned.add(key)
    warn(message, error)
  }

  const readMaster = (key) => {
    const value = readSource(rootConfig[key], true)
    return typeof value === 'boolean' ? value : true
  }

  const currentOptions = () => {
    const raw = readSource(rootConfig.options, undefined)
    if (raw === undefined || raw === null) return defaultOptions
    try {
      return normalizeOptions(raw)
    } catch (error) {
      warnOnce('invalid-options', 'invalid options snapshot; using defaults', error)
      return defaultOptions
    }
  }

  // Live closures handed to the single waiter fiber. They read the row refs on
  // every call, so master toggles and options edits need no remount.
  const waiterPlugin = createWaiterPlugin({
    isEnabled: () => !disposed && readMaster('waitForSubagent') === true,
    getOptions: () => {
      const options = currentOptions()
      const waiting = options.waitForSubagent
      return {
        maxWaitMs: waiting.maxWaitMs,
        waitForDescendants: waiting.waitForDescendants,
        tools: effectiveWaiterTools(options),
        pollIntervalMs: waiting.pollIntervalMs,
      }
    },
  })

  const buildDesired = (options) => {
    const desired = new Map()
    const add = (key, module, plainConfig) => {
      desired.set(key, { module, config: plainConfig, signature: stableStringify(plainConfig) })
    }

    // Core: always mounted, never remounted while the root lives.
    add('classic-sidebar', classicSidebar, undefined)
    // Unified waiter: always mounted (pass-through while its master is OFF).
    add('waiter', waiterPlugin, undefined)

    if (readMaster('taskAgents')) add('task-agents', taskAgents, buildTaskAgentsConfig(options))
    if (readMaster('messageRewind')) add('message-rewind', messageRewind, undefined)
    if (readMaster('agentDelegate')) add('agent-delegate', agentDelegate, buildAgentDelegateConfig(options))

    if (readMaster('notifications')) {
      const settings = options.notifications
      // Tray/taskbar attention is the core of the notifications feature and is
      // independent of toasts and of the selected toast engine.
      add('notifications.tray', trayFlash, { ...settings.tray, enabled: true })
      if (settings.showToasts === true) {
        if (settings.toastEngine === TOAST_ENGINE_DESKTOP) {
          add('notifications.bridge', notifyBridge, undefined)
          add('notifications.desktop', desktopNotifications, { ...settings.desktop, enabled: true })
        } else {
          if (settings.toastEngine !== TOAST_ENGINE_NOTIFY) {
            warnOnce('toast-engine', 'unknown toast engine; falling back to ' + TOAST_ENGINE_NOTIFY)
          }
          add('notifications.notify', notify, { ...settings.notify, enabled: true })
        }
      }
    }
    return desired
  }

  const disposeRecord = async (key, record) => {
    try {
      if (record !== null && record !== undefined && record.fiber !== null && record.fiber !== undefined && typeof record.fiber.dispose === 'function') {
        await record.fiber.dispose()
      }
    } catch (error) {
      warn('failed to dispose ' + key, error)
    }
  }

  const reconcileOnce = async () => {
    if (disposed) return
    const desired = buildDesired(currentOptions())
    if (disposed) return

    // 1. Remove obsolete or changed children first. A toast engine switch thus
    //    disposes the old engine completely before the new one is mounted.
    for (const [key, record] of [...active.entries()]) {
      const want = desired.get(key)
      if (want !== undefined && want.module === record.module && want.signature === record.signature) continue
      active.delete(key)
      await disposeRecord(key, record)
      if (disposed) return
    }

    // 2. Mount additions / replacements in deterministic order.
    for (const [key, want] of desired) {
      if (disposed) return
      if (active.has(key)) continue
      let pending
      try {
        pending = ctx.plugin(want.module, want.config)
      } catch (error) {
        warn('failed to mount ' + key, error)
        continue
      }
      let fiber
      try {
        fiber = await pending
      } catch (error) {
        warn('failed to activate ' + key, error)
        try {
          await pending?.dispose?.()
        } catch {
          /* already failed */
        }
        continue
      }
      if (disposed) {
        // Root disposal raced this mount: release the late child immediately.
        try {
          await fiber?.dispose?.()
        } catch (error) {
          warn('failed to release ' + key + ' after shutdown', error)
        }
        return
      }
      active.set(key, { module: want.module, config: want.config, signature: want.signature, fiber })
    }
  }

  /** Serialize every reconcile through one promise chain; failures are logged, never fatal. */
  const schedule = () => {
    if (disposed) return Promise.resolve()
    const run = async () => {
      if (disposed) return
      try {
        await reconcileOnce()
      } catch (error) {
        warn('reconcile failed', error)
      }
    }
    const next = queue.then(run, run)
    queue = next.catch(() => {})
    return next
  }

  const shutdown = async () => {
    if (shutdownPromise !== null) return shutdownPromise
    disposed = true
    if (offVolatile !== null) {
      try {
        offVolatile()
      } catch (error) {
        warn('failed to detach volatile listener', error)
      }
      offVolatile = null
    }
    shutdownPromise = (async () => {
      try {
        await queue
      } catch {
        /* run() already logs */
      }
      const records = [...active.entries()].reverse()
      active.clear()
      for (const [key, record] of records) await disposeRecord(key, record)
    })()
    return shutdownPromise
  }

  // Cleanup is registered first so Cordis awaits the full child teardown.
  ctx.effect(() => () => shutdown(), 'opencode-old-ui: host children')
  try {
    offVolatile = ctx.on('loader/volatile-update', () => {
      if (disposed) return
      void schedule()
    })
  } catch (error) {
    warn('failed to subscribe to loader/volatile-update', error)
  }

  await schedule()
}
