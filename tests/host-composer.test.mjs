import test from 'node:test'
import assert from 'node:assert/strict'
import { libUrl } from './helpers/runtime.mjs'

const root = await import(libUrl('index.js'))
const config = await import(libUrl('config.js'))

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const clone = (value) => structuredClone(value)
const sorted = (iterable) => [...iterable].sort()
const BASE_HOSTS = ['classic-sidebar', 'waiter', 'task-agents', 'message-rewind', 'agent-delegate']
const FEATURE_HOSTS = [...BASE_HOSTS, 'notifications.tray']
const ALL_NOTIFY_HOSTS = [...FEATURE_HOSTS, 'notifications.notify']
const ALL_DESKTOP_HOSTS = [...FEATURE_HOSTS, 'notifications.bridge', 'notifications.desktop']

/** Map the real vendored module namespace to the composer's stable child key. */
function labelFor(module) {
  if (module.name === 'opencode-old-ui-waiter') return 'waiter'
  if (module.name === 'task-agents') return 'task-agents'
  if (module.name === 'agent-delegate') return 'agent-delegate'
  if (module.name === 'dsh-tray-flash') return 'notifications.tray'
  if (module.name === 'dsh-notify') return 'notifications.notify'
  if (module.name === 'dsh-desktop-notifications') return 'notifications.desktop'
  if (module.name === 'opencode-old-ui-notify-bridge') return 'notifications.bridge'
  const inject = Array.isArray(module.inject) ? module.inject : []
  if (inject.length === 1 && inject[0] === 'connection') return 'classic-sidebar'
  if (inject.includes('sessionController') && inject.includes('sessionQuery')) return 'message-rewind'
  return 'unknown:' + String(module.name) + ':' + inject.join(',')
}

/**
 * Fake Cordis root: records ordered lifecycle events, returns thenable fibers
 * with real async dispose(), and never calls a vendored apply() (no FFI, no
 * timers, no notifications, no routes).
 */
function createFakeContext({ mountDelay = 0, disposeDelay = 0, failMount = [], failActivate = [], failDispose = [] } = {}) {
  const logs = []
  const events = []
  const live = new Map()
  const listeners = new Map()
  const cleanups = []
  const failMountSet = new Set(failMount)
  const failActivateSet = new Set(failActivate)
  const failDisposeSet = new Set(failDispose)
  let seq = 0
  let ops = 0
  let maxOps = 0
  let capturedWaiter
  const beginOp = () => {
    ops += 1
    maxOps = Math.max(maxOps, ops)
    let ended = false
    return () => {
      if (ended) return
      ended = true
      ops -= 1
    }
  }
  const ctx = {
    logs,
    events,
    live,
    get opsInFlight() { return ops },
    get maxOpsInFlight() { return maxOps },
    get waiterModule() { return capturedWaiter },
    logger: {
      warn: (message) => logs.push(String(message)),
      info: () => {},
      debug: () => {},
      error: (message) => logs.push('ERROR ' + String(message)),
    },
    effect(execute) {
      const disposer = execute()
      if (typeof disposer === 'function') cleanups.push(disposer)
    },
    on(event, listener) {
      let set = listeners.get(event)
      if (set === undefined) {
        set = new Set()
        listeners.set(event, set)
      }
      set.add(listener)
      return () => set.delete(listener)
    },
    plugin(module, plainConfig) {
      const key = labelFor(module)
      const id = ++seq
      if (key === 'waiter') capturedWaiter = module
      const endOp = beginOp()
      events.push({ type: 'plugin-call', key, id })
      if (failMountSet.has(key)) {
        endOp()
        throw new Error('sync mount failure ' + key)
      }
      const cfg = plainConfig === undefined ? undefined : clone(plainConfig)
      return new Promise((resolve, reject) => {
        const finish = () => {
          if (failActivateSet.has(key)) {
            endOp()
            events.push({ type: 'activate-failed', key, id })
            reject(new Error('activation failure ' + key))
            return
          }
          const fiber = {
            id,
            key,
            module,
            config: cfg,
            async dispose() {
              const endDispose = beginOp()
              events.push({ type: 'dispose-call', key, id })
              await sleep(disposeDelay)
              live.delete(key)
              endDispose()
              events.push({ type: 'disposed', key, id })
              if (failDisposeSet.has(key)) throw new Error('dispose failure ' + key)
            },
          }
          live.set(key, { id, config: cfg, module })
          events.push({ type: 'mounted', key, id })
          endOp()
          resolve(fiber)
        }
        if (mountDelay > 0) setTimeout(finish, mountDelay)
        else queueMicrotask(finish)
      })
    },
    fireVolatile(paths = [['test']]) {
      for (const listener of [...(listeners.get('loader/volatile-update') ?? [])]) listener(paths)
    },
    async disposeRoot() {
      for (const dispose of [...cleanups].reverse()) await dispose()
    },
    async waitFor(predicate, timeout = 5000) {
      const start = Date.now()
      while (Date.now() - start < timeout) {
        if (predicate()) return
        await sleep(5)
      }
      throw new Error('waitFor timeout; live=' + sorted(live.keys()).join(',') + '; logs=' + logs.join(' | '))
    },
    async settle(quietMs = 50, timeout = 8000) {
      const start = Date.now()
      let lastCount = events.length
      let lastChange = Date.now()
      while (Date.now() - start < timeout) {
        await sleep(10)
        if (events.length !== lastCount) {
          lastCount = events.length
          lastChange = Date.now()
        } else if (ops === 0 && Date.now() - lastChange >= quietMs) {
          return
        }
      }
      throw new Error('settle timeout; ops=' + ops + '; live=' + sorted(live.keys()).join(',') + '; logs=' + logs.join(' | '))
    },
  }
  return ctx
}

/** Fake row config refs with live mutation helpers. */
function createHarness(fakeOptions = {}) {
  const ctx = createFakeContext(fakeOptions)
  const refs = {}
  for (const key of config.MASTER_KEYS) {
    let value = true
    refs[key] = { get: () => value }
  }
  let currentOptions = clone(config.defaultOptions)
  refs.options = { get: () => currentOptions }
  const harness = {
    ctx,
    refs,
    async start() {
      await root.apply(ctx, refs)
      return harness
    },
    setMaster(key, value) {
      refs[key] = { get: () => value }
      ctx.fireVolatile([[key]])
    },
    patchOptions(mutator) {
      const next = clone(currentOptions)
      mutator(next)
      currentOptions = next
      ctx.fireVolatile([['options']])
    },
    options: () => currentOptions,
  }
  return harness
}

function liveIds(ctx) {
  return Object.fromEntries([...ctx.live.entries()].map(([key, record]) => [key, record.id]))
}

test('all masters ON: mounts complete expected host set with forced configs', async () => {
  const h = await createHarness().start()
  const ctx = h.ctx
  assert.deepEqual(sorted(ctx.live.keys()), sorted(ALL_NOTIFY_HOSTS))
  assert.equal(ctx.logs.length, 0, 'no warnings expected: ' + ctx.logs.join(' | '))
  assert.equal(ctx.live.get('classic-sidebar').config, undefined)
  assert.equal(ctx.live.get('waiter').config, undefined)
  assert.equal(ctx.live.get('message-rewind').config, undefined)
  assert.deepEqual(ctx.live.get('task-agents').config, {
    toolName: 'task', wait: false, maxWaitMs: 0, waitForDescendants: false, descriptionLimit: 240, waitSubagent: false, subagentToolName: 'subagent',
  })
  assert.equal(Object.hasOwn(ctx.live.get('task-agents').config, 'agentsDirs'), false)
  assert.deepEqual(ctx.live.get('agent-delegate').config, { provider: 'spawn', toolName: 'delegate_agent' })
  assert.deepEqual(ctx.live.get('notifications.tray').config, { ...config.defaultOptions.notifications.tray, enabled: true })
  assert.equal(ctx.live.get('notifications.tray').config.maxFlashSeconds, 1800)
  assert.deepEqual(ctx.live.get('notifications.notify').config, { ...config.defaultOptions.notifications.notify, enabled: true })
  assert.equal(ctx.live.get('notifications.notify').config.notifyComplete, false)
  // Mount order: core, waiter, then optional features in deterministic order.
  assert.deepEqual(ctx.events.filter((e) => e.type === 'mounted').map((e) => e.key), ALL_NOTIFY_HOSTS)
  // Every mounted module is a real Cordis-shaped plugin.
  for (const [key, record] of ctx.live) assert.equal(typeof record.module.apply, 'function', key)
  await ctx.disposeRoot()
})

test('each master OFF affects only its own host child', async () => {
  const cases = [
    ['taskAgents', ALL_NOTIFY_HOSTS.filter((k) => k !== 'task-agents')],
    ['rightbarPin', ALL_NOTIFY_HOSTS],
    ['compactButton', ALL_NOTIFY_HOSTS],
    ['notifications', BASE_HOSTS],
    ['waitForSubagent', ALL_NOTIFY_HOSTS],
    ['agentDelegate', ALL_NOTIFY_HOSTS.filter((k) => k !== 'agent-delegate')],
    ['fileDrag', ALL_NOTIFY_HOSTS],
    ['messageRewind', ALL_NOTIFY_HOSTS.filter((k) => k !== 'message-rewind')],
  ]
  for (const [master, expected] of cases) {
    const h = await createHarness().start()
    const before = liveIds(h.ctx)
    const mark = h.ctx.events.length
    h.setMaster(master, false)
    await h.ctx.settle()
    assert.deepEqual(sorted(h.ctx.live.keys()), sorted(expected), master + ' OFF live set')
    const events = h.ctx.events.slice(mark)
    const disposed = events.filter((e) => e.type === 'dispose-call').map((e) => e.key)
    const mounted = events.filter((e) => e.type === 'mounted').map((e) => e.key)
    const removed = ALL_NOTIFY_HOSTS.filter((k) => !expected.includes(k))
    assert.deepEqual(sorted(disposed), sorted(removed), master + ' OFF disposed set')
    assert.deepEqual(mounted, [])
    for (const key of expected) assert.equal(h.ctx.live.get(key).id, before[key], master + ' OFF must keep ' + key)
    const logsBefore = h.ctx.logs.length
    assert.equal(logsBefore, 0, master + ' OFF produced warnings: ' + h.ctx.logs.join(' | '))
    await h.ctx.disposeRoot()
  }
})

test('turning a master back ON remounts only that child; core and waiter never restart', async () => {
  const h = await createHarness().start()
  const ctx = h.ctx
  const initial = liveIds(ctx)
  h.setMaster('taskAgents', false)
  await ctx.waitFor(() => !ctx.live.has('task-agents'))
  await ctx.settle(30)
  const afterOff = liveIds(ctx)
  assert.equal(afterOff['classic-sidebar'], initial['classic-sidebar'])
  assert.equal(afterOff.waiter, initial.waiter)
  assert.equal(afterOff['notifications.notify'], initial['notifications.notify'])
  h.setMaster('taskAgents', true)
  await ctx.waitFor(() => ctx.live.has('task-agents'))
  await ctx.settle(30)
  const afterOn = liveIds(ctx)
  assert.notEqual(afterOn['task-agents'], initial['task-agents'])
  assert.equal(afterOn['classic-sidebar'], initial['classic-sidebar'])
  assert.equal(afterOn.waiter, initial.waiter)
  assert.equal(afterOn['message-rewind'], initial['message-rewind'])
  assert.equal(afterOn['notifications.tray'], initial['notifications.tray'])
  assert.equal(afterOn['notifications.notify'], initial['notifications.notify'])
  await ctx.disposeRoot()
})

test('notifications matrix: tray is primary; toasts are secondary and exactly one engine', async () => {
  // showToasts=false -> only tray, regardless of selected engine.
  for (const engine of ['dsh-notify', 'dsh-desktop-notifications']) {
    const h = await createHarness().start()
    h.patchOptions((o) => { o.notifications.showToasts = false; o.notifications.toastEngine = engine })
    await h.ctx.waitFor(() => !h.ctx.live.has('notifications.notify') && !h.ctx.live.has('notifications.desktop') && !h.ctx.live.has('notifications.bridge'))
    await h.ctx.settle(30)
    assert.deepEqual(sorted(h.ctx.live.keys()), sorted(FEATURE_HOSTS), 'showToasts=false engine=' + engine)
    await h.ctx.disposeRoot()
  }
  // notifications=false -> nothing notification-related, even with desktop engine configured.
  {
    const h = await createHarness().start()
    h.patchOptions((o) => { o.notifications.toastEngine = 'dsh-desktop-notifications' })
    await h.ctx.waitFor(() => h.ctx.live.has('notifications.desktop') && h.ctx.live.has('notifications.bridge'))
    h.setMaster('notifications', false)
    await h.ctx.settle()
    assert.deepEqual(sorted(h.ctx.live.keys()), sorted(BASE_HOSTS))
    await h.ctx.disposeRoot()
  }
  // desktop engine on -> bridge + desktop host, no notify host; configs and bridge dispatch.
  {
    const h = await createHarness().start()
    h.patchOptions((o) => { o.notifications.toastEngine = 'dsh-desktop-notifications' })
    await h.ctx.waitFor(() => h.ctx.live.has('notifications.desktop') && h.ctx.live.has('notifications.bridge') && !h.ctx.live.has('notifications.notify'))
    await h.ctx.settle(30)
    assert.deepEqual(sorted(h.ctx.live.keys()), sorted(ALL_DESKTOP_HOSTS))
    assert.equal(h.ctx.live.get('notifications.bridge').config, undefined)
    const desktop = h.ctx.live.get('notifications.desktop').config
    assert.equal(desktop.enabled, true)
    assert.equal(desktop.notifyComplete, false)
    assert.equal(desktop.useElectron, true)
    assert.equal(desktop.titleMaxChars, 60)
    assert.deepEqual(desktop, { ...config.defaultOptions.notifications.desktop, enabled: true })
    assert.equal(h.ctx.logs.length, 0, h.ctx.logs.join(' | '))
    await h.ctx.disposeRoot()
  }
})

test('engine switch is ordered: old engine fully disposed before new engine mounts', async () => {
  const h = await createHarness({ mountDelay: 4, disposeDelay: 4 }).start()
  const ctx = h.ctx
  const trayId = ctx.live.get('notifications.tray').id
  let mark = ctx.events.length
  h.patchOptions((o) => { o.notifications.toastEngine = 'dsh-desktop-notifications' })
  await ctx.waitFor(() => !ctx.live.has('notifications.notify') && ctx.live.has('notifications.desktop') && ctx.live.has('notifications.bridge'))
  await ctx.settle()
  let events = ctx.events.slice(mark)
  assert.equal(ctx.live.get('notifications.tray').id, trayId, 'tray stays mounted across engine switch')
  let notifyDisposed = events.findIndex((e) => e.type === 'disposed' && e.key === 'notifications.notify')
  let firstNewMount = Math.min(...events.filter((e) => e.type === 'mounted' && (e.key === 'notifications.desktop' || e.key === 'notifications.bridge')).map((e) => ctx.events.indexOf(e)))
  const notifyDisposedAbs = ctx.events.findIndex((e, i) => i >= mark && e.type === 'disposed' && e.key === 'notifications.notify')
  assert.ok(notifyDisposedAbs >= 0 && notifyDisposedAbs < firstNewMount, 'notify must be disposed before desktop/bridge mount')
  assert.equal(events.filter((e) => e.type === 'mounted').length, 2)

  mark = ctx.events.length
  h.patchOptions((o) => { o.notifications.toastEngine = 'dsh-notify' })
  await ctx.waitFor(() => ctx.live.has('notifications.notify') && !ctx.live.has('notifications.desktop') && !ctx.live.has('notifications.bridge'))
  await ctx.settle()
  events = ctx.events.slice(mark)
  const lastDesktopDisposeAbs = Math.max(...['notifications.desktop', 'notifications.bridge'].map((key) => ctx.events.findIndex((e, i) => i >= mark && e.type === 'disposed' && e.key === key)))
  const notifyMountAbs = ctx.events.findIndex((e, i) => i >= mark && e.type === 'mounted' && e.key === 'notifications.notify')
  assert.ok(lastDesktopDisposeAbs >= 0 && lastDesktopDisposeAbs < notifyMountAbs, 'desktop+bridge must be fully disposed before notify mounts')
  assert.equal(ctx.live.get('notifications.tray').id, trayId)
  // At no point in the ordered log were both toast engines mounted.
  let liveToasts = new Set()
  for (const e of ctx.events) {
    if (e.type === 'mounted' && (e.key === 'notifications.notify' || e.key === 'notifications.desktop')) liveToasts.add(e.key)
    if (e.type === 'disposed') liveToasts.delete(e.key)
    assert.ok(liveToasts.size <= 1, 'two toast engines overlapped')
  }
  await ctx.disposeRoot()
})

test('showToasts toggle disposes only the engine and never remounts tray', async () => {
  const h = await createHarness({ disposeDelay: 2 }).start()
  const ctx = h.ctx
  const trayId = ctx.live.get('notifications.tray').id
  const notifyId = ctx.live.get('notifications.notify').id
  let mark = ctx.events.length
  h.patchOptions((o) => { o.notifications.showToasts = false })
  await ctx.waitFor(() => !ctx.live.has('notifications.notify'))
  await ctx.settle()
  assert.deepEqual(ctx.events.slice(mark).map((e) => e.type + ':' + e.key), ['dispose-call:notifications.notify', 'disposed:notifications.notify'])
  assert.equal(ctx.live.get('notifications.tray').id, trayId)
  assert.deepEqual(sorted(ctx.live.keys()), sorted(FEATURE_HOSTS))
  h.patchOptions((o) => { o.notifications.showToasts = true })
  await ctx.waitFor(() => ctx.live.has('notifications.notify'))
  await ctx.settle()
  assert.notEqual(ctx.live.get('notifications.notify').id, notifyId)
  assert.equal(ctx.live.get('notifications.tray').id, trayId)
  assert.deepEqual(sorted(ctx.live.keys()), sorted(ALL_NOTIFY_HOSTS))
  await ctx.disposeRoot()
})

test('fine options remount only the affected child; waiter and tray stay live', async () => {
  const h = await createHarness({ disposeDelay: 1 }).start()
  const ctx = h.ctx
  let ids = liveIds(ctx)
  const waiterId = ids.waiter
  const trayId = ids['notifications.tray']
  const notifyId = ids['notifications.notify']
  const changedOnly = async (mutator, expectedChanged) => {
    const mark = ctx.events.length
    const before = liveIds(ctx)
    h.patchOptions(mutator)
    await ctx.settle()
    const events = ctx.events.slice(mark)
    assert.deepEqual(sorted(events.filter((e) => e.type === 'disposed').map((e) => e.key)), sorted(expectedChanged))
    assert.deepEqual(sorted(events.filter((e) => e.type === 'mounted').map((e) => e.key)), sorted(expectedChanged))
    for (const key of Object.keys(before)) {
      if (expectedChanged.includes(key)) assert.notEqual(ctx.live.get(key).id, before[key], key + ' should remount')
      else assert.equal(ctx.live.get(key).id, before[key], key + ' must not remount')
    }
    ids = liveIds(ctx)
  }

  await changedOnly((o) => { o.taskAgents.descriptionLimit = 321 }, ['task-agents'])
  assert.equal(ctx.live.get('task-agents').config.descriptionLimit, 321)
  assert.equal(ctx.live.get('task-agents').config.wait, false)
  await changedOnly((o) => { o.taskAgents.agentsDirs = ['C:/agents/one', 'C:/agents/two'] }, ['task-agents'])
  assert.deepEqual(ctx.live.get('task-agents').config.agentsDirs, ['C:/agents/one', 'C:/agents/two'])
  await changedOnly((o) => { o.taskAgents.agentsDirs = [] }, ['task-agents'])
  assert.equal(Object.hasOwn(ctx.live.get('task-agents').config, 'agentsDirs'), false)
  await changedOnly((o) => { o.notifications.notify.titleMaxChars = 77 }, ['notifications.notify'])
  assert.equal(ctx.live.get('notifications.notify').config.titleMaxChars, 77)
  assert.equal(ctx.live.get('notifications.tray').id, trayId)
  await changedOnly((o) => { o.notifications.tray.maxFlashSeconds = 900 }, ['notifications.tray'])
  assert.equal(ctx.live.get('notifications.tray').config.maxFlashSeconds, 900)
  assert.equal(ctx.live.get('notifications.notify').id, ids['notifications.notify'])
  await changedOnly((o) => { o.agentDelegate.toolName = 'delegate_custom' }, ['agent-delegate'])
  assert.deepEqual(ctx.live.get('agent-delegate').config, { provider: 'spawn', toolName: 'delegate_custom' })

  // Options consumed live by the waiter, display-only fields or inactive engines cause zero lifecycle work.
  for (const mutator of [
    (o) => { o.taskAgents.toolName = 'my_task' },
    (o) => { o.taskAgents.toolName = 'task2' },
    (o) => { o.waitForSubagent.maxWaitMs = 2500 },
    (o) => { o.waitForSubagent.waitForDescendants = false },
    (o) => { o.waitForSubagent.tools = ['subagent', 'my_task'] },
    (o) => { o.waitForSubagent.pollIntervalMs = 250 },
    (o) => { o.notifications.desktop.titleMaxChars = 88 },
    (o) => { o.notifications.desktop.sound = false },
  ]) {
    const mark = ctx.events.length
    h.patchOptions(mutator)
    await ctx.settle(40)
    assert.equal(ctx.events.length, mark, 'unexpected lifecycle events for live/inactive option')
  }
  assert.equal(ctx.live.get('task-agents').config.toolName, 'task', 'display-only toolName must never reach the vendor task tool')
  assert.equal(ctx.live.get('task-agents').id, ids['task-agents'], 'changing display-only toolName must not remount task-agents')
  assert.equal(h.options().taskAgents.toolName, 'task2', 'the raw snapshot really changed')
  assert.equal(ctx.live.get('waiter').id, waiterId)
  assert.equal(ctx.live.get('notifications.tray').id, ids['notifications.tray'])
  assert.equal(ctx.live.get('notifications.notify').id, ids['notifications.notify'])
  assert.equal(ctx.logs.length, 0, ctx.logs.join(' | '))

  // Client-only master toggles have no host side.
  for (const key of ['rightbarPin', 'compactButton', 'fileDrag']) {
    const mark = ctx.events.length
    h.setMaster(key, false)
    await ctx.settle(40)
    h.setMaster(key, true)
    await ctx.settle(40)
    assert.equal(ctx.events.length, mark, key + ' is client-only')
  }
  await ctx.disposeRoot()
})

test('desktop engine active: desktop options remount only desktop; inactive notify options are inert', async () => {
  const h = await createHarness({ disposeDelay: 1 }).start()
  const ctx = h.ctx
  h.patchOptions((o) => { o.notifications.toastEngine = 'dsh-desktop-notifications' })
  await ctx.waitFor(() => ctx.live.has('notifications.desktop') && ctx.live.has('notifications.bridge'))
  await ctx.settle()
  const before = liveIds(ctx)
  let mark = ctx.events.length
  h.patchOptions((o) => { o.notifications.notify.titleMaxChars = 90 })
  await ctx.settle(40)
  assert.equal(ctx.events.length, mark)
  mark = ctx.events.length
  h.patchOptions((o) => { o.notifications.desktop.titleMaxChars = 88 })
  await ctx.waitFor(() => ctx.live.get('notifications.desktop').config.titleMaxChars === 88)
  await ctx.settle()
  assert.deepEqual(ctx.events.slice(mark).filter((e) => e.type === 'disposed').map((e) => e.key), ['notifications.desktop'])
  assert.deepEqual(ctx.events.slice(mark).filter((e) => e.type === 'mounted').map((e) => e.key), ['notifications.desktop'])
  assert.notEqual(ctx.live.get('notifications.desktop').id, before['notifications.desktop'])
  for (const key of ['classic-sidebar', 'waiter', 'task-agents', 'message-rewind', 'agent-delegate', 'notifications.tray', 'notifications.bridge']) {
    assert.equal(ctx.live.get(key).id, before[key], key + ' must stay')
  }
  assert.equal(ctx.live.get('notifications.desktop').config.notifyComplete, false)
  assert.equal(ctx.live.get('notifications.desktop').config.enabled, true)
  await ctx.disposeRoot()
})

test('rapid volatile toggles are serialized by one queue: one lifecycle op at a time, final state wins', async () => {
  const h = await createHarness({ mountDelay: 6, disposeDelay: 6 }).start()
  const ctx = h.ctx
  assert.equal(ctx.maxOpsInFlight, 1)
  const mark = ctx.events.length
  // Start a slow removal, then fire a burst of toggles while that operation is in flight.
  h.setMaster('notifications', false)
  await ctx.waitFor(() => ctx.events.some((e) => e.type === 'dispose-call' && e.key === 'notifications.notify'))
  assert.equal(ctx.opsInFlight, 1, 'first reconcile is mid-dispose')
  for (let index = 0; index < 4; index += 1) {
    h.setMaster('notifications', true)
    h.setMaster('notifications', false)
  }
  h.setMaster('notifications', true)
  h.setMaster('taskAgents', false)
  h.setMaster('agentDelegate', false)
  h.setMaster('agentDelegate', true)
  const finalExpected = ALL_NOTIFY_HOSTS.filter((k) => k !== 'task-agents')
  await sleep(10)
  await ctx.waitFor(() => {
    if (ctx.opsInFlight !== 0) return false
    return sorted(ctx.live.keys()).join('|') === sorted(finalExpected).join('|')
  }, 10000)
  await ctx.settle(100, 10000)
  assert.equal(ctx.maxOpsInFlight, 1, 'lifecycle operations never overlapped')
  assert.equal(ctx.opsInFlight, 0)
  assert.deepEqual(sorted(ctx.live.keys()), sorted(finalExpected))
  assert.equal(ctx.live.get('notifications.notify').config.enabled, true)
  assert.equal(ctx.live.get('task-agents'), undefined)
  assert.deepEqual(ctx.live.get('agent-delegate').config, { provider: 'spawn', toolName: 'delegate_agent' })
  const events = ctx.events.slice(mark)
  assert.ok(events.filter((e) => e.type === 'mounted').length >= 2, 'a later queued reconcile must remount the final state')
  assert.ok(events.filter((e) => e.type === 'disposed' && e.key === 'task-agents').length >= 1, 'queued master OFF must be applied')
  for (const key of ['classic-sidebar', 'waiter', 'message-rewind']) {
    assert.equal(events.filter((e) => e.type === 'mounted' && e.key === key).length, 0, key + ' must never restart')
  }
  assert.equal(events.filter((e) => e.type === 'mounted' && e.key === 'agent-delegate').length, 0, 'unchanged agent-delegate must not restart')
  // Each mounted fiber is live; no stale record remains.
  for (const key of sorted(ctx.live.keys())) assert.ok(finalExpected.includes(key))
  assert.equal(ctx.logs.length, 0, ctx.logs.join(' | '))
  await ctx.disposeRoot()
})

test('root disposal detaches listener, awaits every child dispose and ignores later volatile events', async () => {
  const h = await createHarness({ disposeDelay: 5 }).start()
  const ctx = h.ctx
  const before = liveIds(ctx)
  const mark = ctx.events.length
  await ctx.disposeRoot()
  const events = ctx.events.slice(mark)
  assert.equal(ctx.live.size, 0)
  assert.equal(ctx.opsInFlight, 0)
  assert.equal(ctx.maxOpsInFlight, 1)
  const disposedKeys = events.filter((e) => e.type === 'dispose-call').map((e) => e.key)
  assert.deepEqual(sorted(disposedKeys), sorted(ALL_NOTIFY_HOSTS), 'every mounted child disposed exactly once')
  assert.equal(events.filter((e) => e.type === 'mounted').length, 0)
  // Reverse-ish ordering is deterministic: waiter was mounted second, so disposed near the end.
  assert.ok(events.findIndex((e) => e.type === 'dispose-call' && e.key === 'notifications.notify') < events.findIndex((e) => e.type === 'dispose-call' && e.key === 'waiter'))
  const afterDisposeEvents = ctx.events.length
  ctx.fireVolatile([['taskAgents'], ['options']])
  h.setMaster('taskAgents', true)
  await sleep(80)
  assert.equal(ctx.events.length, afterDisposeEvents, 'no remounts after root disposal')
  assert.equal(ctx.live.size, 0)
  // Idempotent second cleanup call.
  await ctx.disposeRoot()
  assert.equal(ctx.live.size, 0)
  assert.ok(before.waiter)
})

test('disposal during queued rapid toggles finishes with no live children', async () => {
  const h = await createHarness({ mountDelay: 8, disposeDelay: 8 }).start()
  const ctx = h.ctx
  h.setMaster('notifications', false)
  h.setMaster('taskAgents', false)
  h.setMaster('notifications', true)
  const disposing = ctx.disposeRoot()
  ctx.fireVolatile([['options']])
  await disposing
  await sleep(60)
  assert.equal(ctx.live.size, 0)
  assert.equal(ctx.opsInFlight, 0)
  assert.equal(ctx.maxOpsInFlight, 1)
  // All fibers ever mounted were disposed: count mounted per key equals disposed per key.
  for (const key of ALL_NOTIFY_HOSTS) {
    const mounted = ctx.events.filter((e) => e.type === 'mounted' && e.key === key).length
    const disposed = ctx.events.filter((e) => e.type === 'disposed' && e.key === key).length
    assert.equal(disposed, mounted, key + ' leaked a fiber')
  }
})

test('one failing child is logged and never blocks the others; failing dispose does not stop cleanup', async () => {
  const h = await createHarness({ failMount: ['agent-delegate'], failActivate: ['task-agents'], failDispose: ['message-rewind'] }).start()
  const ctx = h.ctx
  assert.deepEqual(sorted(ctx.live.keys()), sorted(['classic-sidebar', 'waiter', 'message-rewind', 'notifications.tray', 'notifications.notify']))
  assert.ok(ctx.logs.some((line) => line.startsWith('[opencode-old-ui] failed to mount agent-delegate')))
  assert.ok(ctx.logs.some((line) => line.startsWith('[opencode-old-ui] failed to activate task-agents')))
  assert.equal(ctx.logs.filter((line) => line.includes('message-rewind')).length, 0)
  // message-rewind dispose throws, but its record is removed and other children still dispose.
  const mark = ctx.events.length
  await ctx.disposeRoot()
  assert.equal(ctx.live.size, 0)
  assert.ok(ctx.logs.some((line) => line.startsWith('[opencode-old-ui] failed to dispose message-rewind')))
  const disposedKeys = ctx.events.slice(mark).filter((e) => e.type === 'dispose-call').map((e) => e.key)
  assert.deepEqual(sorted(disposedKeys), sorted(['classic-sidebar', 'waiter', 'message-rewind', 'notifications.tray', 'notifications.notify']))
})

test('invalid options snapshot falls back to defaults with one warning; unknown engine never mounts both', async () => {
  const h = createHarness()
  const ctx = h.ctx
  // Bypass the schema with a malformed plain snapshot (read-only ref.get is still supported).
  const originalOptions = config.defaultOptions
  const bad = clone(originalOptions)
  bad.notifications.toastEngine = 'bogus'
  h.refs.options = { get: () => bad }
  await root.apply(ctx, h.refs)
  assert.deepEqual(sorted(ctx.live.keys()), sorted(ALL_NOTIFY_HOSTS))
  assert.ok(ctx.logs.filter((line) => line.includes('invalid options snapshot')).length === 1)
  // A second volatile update with the same bad snapshot does not spam the warning.
  ctx.fireVolatile([['options']])
  await ctx.settle(40)
  assert.equal(ctx.logs.filter((line) => line.includes('invalid options snapshot')).length, 1)
  await ctx.disposeRoot()
})

test('waiter holds the real plugin object with live closures: OFF passes through, ON waits, live OFF releases', async () => {
  const h = await createHarness({ mountDelay: 0, disposeDelay: 0 }).start()
  const ctx = h.ctx
  const waiterModule = ctx.waiterModule
  assert.equal(waiterModule.name, 'opencode-old-ui-waiter')
  assert.deepEqual(waiterModule.inject, ['tools', 'subagents', 'agents'])

  const createWaiterHarness = () => {
    let listener
    let resolveIdle
    const idle = new Promise((resolve) => { resolveIdle = resolve })
    const cleanups = []
    const warnings = []
    const calls = { resolveName: [], listDescendants: [] }
    const waiterCtx = {
      logger: { warn: (line) => warnings.push(String(line)), info() {}, debug() {}, error() {} },
      effect(execute) {
        const disposer = execute()
        if (typeof disposer === 'function') cleanups.push(disposer)
      },
      on(event, fn) {
        if (event === 'tools/execute') listener = fn
        return () => {}
      },
      subagents: {
        async resolveName(parent, name) {
          calls.resolveName.push({ parent, name })
          return 'child-1'
        },
        async listDescendants(id) {
          calls.listDescendants.push(id)
          return []
        },
      },
      agents: {
        get(id) {
          if (id !== 'child-1') return undefined
          return { id, status: 'running', whenIdle: () => idle }
        },
      },
    }
    waiterModule.apply(waiterCtx)
    return {
      calls,
      warnings,
      get listener() { return listener },
      resolveIdle: () => resolveIdle(),
      async dispose() { for (const dispose of cleanups.reverse()) await dispose() },
    }
  }
  const original = { isError: false, value: { kind: 'activation', name: 'kid', agent: 'x' } }
  const next = async () => original
  const makeExec = (name) => ({ name, agent: { id: 'parent' }, signal: new AbortController().signal })
  const outcomeWithin = (promise, ms) => Promise.race([promise.then((value) => ({ done: true, value })), sleep(ms).then(() => ({ done: false }))])
  const until = async (predicate, timeout = 1000) => {
    const start = Date.now()
    while (!predicate()) {
      if (Date.now() - start > timeout) throw new Error('waiter condition timeout')
      await sleep(4)
    }
  }

  // Master OFF: the tool result passes straight through, no child lookup.
  h.setMaster('waitForSubagent', false)
  await ctx.settle(30)
  let w = createWaiterHarness()
  let outcome = await outcomeWithin(w.listener(makeExec('subagent'), next), 80)
  assert.equal(outcome.done, true)
  assert.equal(outcome.value, original)
  assert.equal(w.calls.resolveName.length, 0)
  await w.dispose()

  // Master ON: call remains pending until the child becomes idle; original value returned.
  h.setMaster('waitForSubagent', true)
  await ctx.settle(30)
  w = createWaiterHarness()
  let pending = w.listener(makeExec('subagent'), next)
  await until(() => w.calls.resolveName.length === 1)
  outcome = await outcomeWithin(pending, 40)
  assert.equal(outcome.done, false, 'must wait while child is running')
  w.resolveIdle()
  outcome = await outcomeWithin(pending, 1000)
  assert.equal(outcome.done, true)
  assert.equal(outcome.value, original)
  assert.equal(w.calls.listDescendants.length >= 1, true)
  await w.dispose()

  // Live OFF while a wait is pending releases it promptly without resolving the child.
  w = createWaiterHarness()
  pending = w.listener(makeExec('subagent'), next)
  await until(() => w.calls.resolveName.length === 1)
  outcome = await outcomeWithin(pending, 30)
  assert.equal(outcome.done, false)
  h.setMaster('waitForSubagent', false)
  outcome = await outcomeWithin(pending, 800)
  assert.equal(outcome.done, true, 'OFF must release a pending wait')
  assert.equal(outcome.value, original)
  w.resolveIdle()
  await w.dispose()

  // Display-only task name: manual task2 is ignored by the waiter; the real 'task' tool is still waited for.
  h.setMaster('waitForSubagent', true)
  h.patchOptions((o) => { o.taskAgents.toolName = 'task2' })
  await ctx.settle(30)
  w = createWaiterHarness()
  outcome = await outcomeWithin(w.listener(makeExec('task2'), next), 80)
  assert.equal(outcome.done, true)
  assert.equal(outcome.value, original)
  assert.equal(w.calls.resolveName.length, 0, 'task2 must never be intercepted')
  pending = w.listener(makeExec('task'), next)
  await until(() => w.calls.resolveName.length === 1)
  assert.equal(w.calls.resolveName[0].name, 'kid')
  assert.equal((await outcomeWithin(pending, 30)).done, false, 'fixed task tool is still waited for')
  w.resolveIdle()
  assert.equal((await outcomeWithin(pending, 1000)).done, true)
  await w.dispose()

  // Live getOptions: the delegate tool name remains configurable and is re-read on each call.
  h.patchOptions((o) => { o.agentDelegate.toolName = 'delegate_custom' })
  await ctx.settle(30)
  w = createWaiterHarness()
  pending = w.listener(makeExec('delegate_custom'), next)
  await until(() => w.calls.resolveName.length === 1)
  assert.equal((await outcomeWithin(pending, 30)).done, false, 'custom delegate tool must be waited for')
  w.resolveIdle()
  assert.equal((await outcomeWithin(pending, 1000)).done, true)
  await w.dispose()
  h.patchOptions((o) => { o.agentDelegate.toolName = 'delegate_agent' })
  await ctx.settle(30)
  w = createWaiterHarness()
  outcome = await outcomeWithin(w.listener(makeExec('delegate_custom'), next), 80)
  assert.equal(outcome.done, true)
  assert.equal(w.calls.resolveName.length, 0, 'removed custom delegate name is no longer intercepted')
  await w.dispose()

  // Live getOptions.maxWaitMs: a short budget releases an unfinished wait with the original result.
  h.patchOptions((o) => { o.waitForSubagent.maxWaitMs = 60 })
  await ctx.settle(30)
  w = createWaiterHarness()
  pending = w.listener(makeExec('subagent'), next)
  outcome = await outcomeWithin(pending, 1200)
  assert.equal(outcome.done, true, 'maxWaitMs must be read live')
  assert.equal(outcome.value, original)
  assert.equal(w.calls.resolveName.length, 1)
  assert.equal(w.calls.listDescendants.length, 0, 'timeout fired before descendant polling')
  w.resolveIdle()
  await w.dispose()

  // The root keeps exactly one waiter fiber through all option/master updates.
  assert.equal(ctx.live.get('task-agents').config.toolName, 'task')
  assert.deepEqual(ctx.live.get('agent-delegate').config, { provider: 'spawn', toolName: 'delegate_agent' })
  assert.equal(ctx.live.get('waiter').id, ctx.events.find((e) => e.type === 'mounted' && e.key === 'waiter').id)
  assert.equal(ctx.events.filter((e) => e.type === 'mounted' && e.key === 'waiter').length, 1)
  await ctx.disposeRoot()
})
