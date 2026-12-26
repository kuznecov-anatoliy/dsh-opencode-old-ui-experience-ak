#!/usr/bin/env node
/**
 * Контрактные проверки собранного lib/client.js без DSH и без браузера.
 *
 * Запуск:
 *   node tests/client-contract.test.mjs
 * Для разработки можно указать другой бандл:
 *   CLIENT_BUNDLE=.tmp-client-impl/fixture-repo/lib/client.js node tests/client-contract.test.mjs
 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(HERE, '..')
const BUNDLE_PATH = process.env.CLIENT_BUNDLE
  ? path.resolve(process.cwd(), process.env.CLIENT_BUNDLE)
  : path.join(REPO_ROOT, 'lib', 'client.js')
const PACKAGE_ID = 'dsh-opencode-old-ui-experience-ak'
const LOADER_TOKEN = 'window.__ModuleLoader__.load('
const MASTER_KEYS = [
  'taskAgents', 'rightbarPin', 'compactButton', 'notifications',
  'waitForSubagent', 'agentDelegate', 'fileDrag', 'messageRewind',
]
const CORE_LABELS = ['classic', 'form', 'theme']
const FULL_LABELS = ['classic', 'compact', 'fileDrag', 'form', 'notify', 'rewind', 'rightbar', 'task', 'theme', 'tray']
const WITHOUT_NOTIFY = FULL_LABELS.filter((label) => label !== 'notify')
const WITHOUT_TRAY_NOTIFY = FULL_LABELS.filter((label) => label !== 'tray' && label !== 'notify')

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const sorted = (values) => [...values].sort()
const sameList = (a, b) => a.length === b.length && a.every((value, index) => value === b[index])

function countOccurrences(text, needle) {
  return text.split(needle).length - 1
}

const baseReact = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
  useEffect: () => {},
  useLayoutEffect: () => {},
  useMemo: (factory) => factory(),
  useCallback: (factory) => factory,
  useRef: (value) => ({ current: value }),
  useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
  useContext: (context) => context?._currentValue,
  forwardRef: (render) => render,
  memo: (component) => component,
  createContext: (value) => ({ _currentValue: value, Provider: 'Provider', Consumer: 'Consumer' }),
  Children: { map: (children) => children, toArray: (children) => Array.isArray(children) ? children : [children] },
  isValidElement: () => false,
  cloneElement: (element) => element,
  Fragment: 'Fragment',
  StrictMode: 'StrictMode',
}
const fakeReact = new Proxy(baseReact, {
  get(target, property) {
    if (property in target) return target[property]
    if (typeof property === 'symbol') return undefined
    return (...args) => ({ __fakeReact: String(property), args })
  },
})

function signatureOf(plugin) {
  if (plugin === null || (typeof plugin !== 'object' && typeof plugin !== 'function')) return 'invalid'
  switch (plugin.name) {
    case 'opencode-old-ui-settings-form': return 'form'
    case 'dsh-message-rewind': return 'rewind'
    case 'dsh-notify': return 'notify'
    case 'dsh-tray-flash': return 'tray'
    default: break
  }
  if (plugin.name === undefined && plugin.inject === undefined) return 'theme'
  if (plugin.name === undefined && Array.isArray(plugin.inject)) {
    const inject = plugin.inject.join(',')
    if (inject === 'slots') return 'classic'
    if (inject === 'slots,locale,sessions,uiWorkspace') return 'task'
    if (inject === 'sidebarRight,slots,locale') return 'rightbar'
    if (inject === 'slots,locale,remote,remote.commands') return 'compact'
    if (inject === 'slots,locale,remote,remote.workspaceFiles,sessions') return 'fileDrag'
    if (inject === 'uiSession') return 'tray'
  }
  return 'unknown(name=' + String(plugin.name) + ',inject=' + JSON.stringify(plugin.inject) + ')'
}

async function loadBundleAsync({ code: suppliedCode, isCode = false } = {}) {
  const code = isCode ? suppliedCode : await readFile(suppliedCode ?? BUNDLE_PATH, 'utf8')
  const registrations = []
  const logs = { warn: [], error: [], log: [] }
  const requireCalls = []
  const fetchCalls = []
  const windowListeners = new Map()
  const windowObject = {
    __ModuleLoader__: { load(registration) { registrations.push(registration) } },
    addEventListener(type, listener) {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set())
      windowListeners.get(type).add(listener)
    },
    removeEventListener(type, listener) {
      windowListeners.get(type)?.delete(listener)
    },
  }
  const sandbox = {
    window: windowObject,
    console: {
      log: (...args) => logs.log.push(args.map(String).join(' ')),
      warn: (...args) => logs.warn.push(args.map(String).join(' ')),
      error: (...args) => logs.error.push(args.map(String).join(' ')),
    },
    fetch: async (url, init) => {
      fetchCalls.push([url, init])
      return { ok: true, status: 200, async json() { return {} } }
    },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  }
  vm.createContext(sandbox)
  new vm.Script(code, { filename: 'lib-client-under-test.js' }).runInContext(sandbox)
  function requireFn(name) {
    requireCalls.push(name)
    if (name === 'react') return fakeReact
    throw new Error('unexpected require: ' + name)
  }
  return {
    code,
    registrations,
    logs,
    requireCalls,
    fetchCalls,
    dispatchWindowEvent(type) {
      const listeners = [...(windowListeners.get(type) ?? [])]
      for (const listener of listeners) listener({ type })
      return listeners.length
    },
    windowListenerCount(type) { return windowListeners.get(type)?.size ?? 0 },
    get registration() { return registrations[0] },
    createPlugin() {
      assert.equal(typeof registrations[0]?.factory, 'function')
      return registrations[0].factory(requireFn)
    },
  }
}

function makeRef(initial, { withGetSnapshot = true } = {}) {
  let value = initial
  const listeners = new Set()
  const ref = {
    get() { return value },
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(next) {
      value = next
      for (const listener of [...listeners]) listener()
    },
    listenerCount() { return listeners.size },
  }
  if (withGetSnapshot) ref.getSnapshot = () => value
  return ref
}

function makeDefaultRefs(options = { notifications: { showToasts: true, toastEngine: 'dsh-notify' } }) {
  const refs = {}
  for (const key of MASTER_KEYS) refs[key] = makeRef(true)
  refs.options = makeRef(options)
  return refs
}

function makeCtx({ delayMs = 0, failDispose = null } = {}) {
  const calls = []
  const effects = []
  const state = {
    disposeInFlight: 0,
    maxConcurrentDispose: 0,
    disposalsStarted: 0,
    disposalsCompleted: 0,
  }
  function plugin(pluginObject, config) {
    const record = { index: calls.length, plugin: pluginObject, config, disposed: false }
    record.fiber = {
      dispose() {
        if (record.disposed) return Promise.resolve()
        record.disposed = true
        state.disposalsStarted += 1
        state.disposeInFlight += 1
        state.maxConcurrentDispose = Math.max(state.maxConcurrentDispose, state.disposeInFlight)
        return new Promise((resolve, reject) => {
          const finish = () => {
            state.disposeInFlight -= 1
            try {
              if (failDispose !== null && failDispose(record)) {
                reject(new Error('simulated dispose failure for ' + signatureOf(record.plugin)))
                return
              }
              state.disposalsCompleted += 1
              resolve()
            } catch (error) {
              reject(error)
            }
          }
          if (delayMs > 0) setTimeout(finish, delayMs)
          else Promise.resolve().then(finish)
        })
      },
    }
    calls.push(record)
    return record.fiber
  }
  return {
    calls,
    effects,
    state,
    plugin,
    effect(fn, label) {
      const cleanup = fn()
      effects.push({ label, cleanup })
      return () => {}
    },
  }
}

function activeRecords(ctx) {
  return ctx.calls.filter((record) => !record.disposed)
}
function activeLabels(ctx) {
  return sorted(activeRecords(ctx).map((record) => signatureOf(record.plugin)))
}
function activeRecordByLabel(ctx, label) {
  const found = activeRecords(ctx).filter((record) => signatureOf(record.plugin) === label)
  assert.ok(found.length <= 1, 'expected at most one active record for ' + label + ', got ' + found.length)
  return found[0]
}
function activePluginByLabel(ctx, label) {
  const record = activeRecordByLabel(ctx, label)
  return record?.plugin
}

async function waitFor(predicate, label, { timeout = 2500, settle = 8 } = {}) {
  const started = Date.now()
  while (true) {
    let ok = false
    try { ok = Boolean(predicate()) } catch { ok = false }
    if (ok) {
      if (settle > 0) await sleep(settle)
      if (predicate()) return
    }
    if (Date.now() - started > timeout) throw new Error('timeout waiting for: ' + label)
    await sleep(2)
  }
}

const tests = []
function test(name, fn) { tests.push({ name, fn }) }

test('bundle contract: one outer loader call, valid root plugin, lazy factories, no absolute user paths', async () => {
  const rt = await loadBundleAsync()
  assert.equal(rt.registrations.length, 1)
  assert.equal(rt.registration.id, PACKAGE_ID)
  assert.equal(typeof rt.registration.factory, 'function')
  assert.equal(countOccurrences(rt.code, LOADER_TOKEN), 1, 'bundle must contain exactly one loader call')
  assert.equal(countOccurrences(rt.code, '__dshRegister('), 9, 'exactly nine vendor registrations expected')
  assert.match(rt.code, /GENERATED FILE — DO NOT EDIT/)
  assert.equal(countOccurrences(rt.code, 'PATCH (opencode-old-ui)'), 1, 'declared tray cleanup patch must be embedded once')
  assert.ok(!rt.code.includes('__STUB_FORM_APPLIED__'))
  const header = rt.code.slice(0, rt.code.indexOf(LOADER_TOKEN))
  assert.match(header, /Generated behavior patches \(raw snapshots unchanged\):\n \*   dsh-opencode-task-agents@0\.2\.3 patch:delegate-agent-card-and-live-status\n \*   dsh-tray-flash@0\.5\.2 patch:tray-clear-on-pagehide-only/)
  assert.doesNotMatch(header, /[A-Za-z]:[\\/]/, 'generated header must not contain absolute paths')
  assert.ok(!rt.code.includes(os.userInfo().username), 'bundle must not contain the local user name')
  assert.ok(!rt.code.includes('deepseek-harness\\default-workspace'), 'bundle must not contain the workspace absolute path')

  const plugin = rt.createPlugin()
  assert.equal(plugin.name, PACKAGE_ID)
  assert.deepEqual([...plugin.inject], ['slots'])
  assert.equal(typeof plugin.apply, 'function')
  assert.equal(Object.hasOwn(plugin, 'Config'), false)
  assert.deepEqual(sorted(Object.keys(plugin)), ['apply', 'inject', 'name'])
  assert.equal(rt.requireCalls.length, 0, 'vendor factories must not run before materialize()')
})

test('default config with options: mounts core + form and all 9 vendor plugins; cfg is plain {}', async () => {
  const rt = await loadBundleAsync()
  const ctx = makeCtx()
  const refs = makeDefaultRefs()
  const plugin = rt.createPlugin()
  plugin.apply(ctx, refs)
  await waitFor(() => ctx.calls.length === 10 && ctx.state.disposeInFlight === 0, 'initial full mount')
  assert.deepEqual(activeLabels(ctx), FULL_LABELS)
  for (const record of ctx.calls) {
    assert.equal(typeof record.plugin.apply, 'function')
    assert.deepEqual({ ...record.config }, {})
    assert.notEqual(record.config, refs.options)
  }
  const tray = activeRecordByLabel(ctx, 'tray')
  assert.equal(tray.plugin.name, 'dsh-tray-flash')
  assert.deepEqual([...tray.plugin.inject], ['uiSession', 'uiSession.sessionStatus'])
  assert.ok(rt.requireCalls.length >= 6, 'six React-using vendor factories expected')
  assert.ok(rt.requireCalls.every((name) => name === 'react'))
  assert.equal(rt.logs.error.length, 0)
  assert.equal(rt.logs.warn.length, 0)
  await ctx.effects[0].cleanup()
})

test('missing config/options: defaults ON, options fallback to showToasts=true + dsh-notify, warned once', async () => {
  const rt = await loadBundleAsync()
  const ctx = makeCtx()
  const taskRef = makeRef(true)
  rt.createPlugin().apply(ctx, { taskAgents: taskRef })
  await waitFor(() => ctx.calls.length === 10 && ctx.state.disposeInFlight === 0, 'defaults without options')
  assert.deepEqual(activeLabels(ctx), FULL_LABELS)
  assert.equal(rt.logs.warn.length, 1)
  assert.match(rt.logs.warn[0], /\[dsh-opencode-old-ui\].*options.*showToasts=true.*dsh-notify/)
  assert.equal(rt.logs.error.length, 0)

  taskRef.set(false)
  await waitFor(() => sameList(activeLabels(ctx), sorted(FULL_LABELS.filter((label) => label !== 'task'))), 'task off without options')
  taskRef.set(true)
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS), 'task on without options')
  assert.equal(rt.logs.warn.length, 1, 'fallback warning must be emitted once per root apply')
  await ctx.effects[0].cleanup()

  const rt2 = await loadBundleAsync()
  const ctx2 = makeCtx()
  rt2.createPlugin().apply(ctx2, undefined)
  await waitFor(() => ctx2.calls.length === 10, 'completely absent config')
  assert.deepEqual(activeLabels(ctx2), FULL_LABELS)
  assert.equal(rt2.logs.warn.length, 1)
  assert.equal(rt2.logs.error.length, 0)
  await ctx2.effects[0].cleanup()
})

test('live master toggles: dispose/remount only changed feature, cache identity, core never remounted', async () => {
  const rt = await loadBundleAsync()
  const ctx = makeCtx()
  const refs = makeDefaultRefs()
  const rootPlugin = rt.createPlugin()
  rootPlugin.apply(ctx, refs)
  await waitFor(() => ctx.calls.length === 10 && ctx.state.disposeInFlight === 0, 'initial full mount')
  const initialByLabel = new Map(ctx.calls.map((record) => [signatureOf(record.plugin), record]))
  const initialRequireCalls = rt.requireCalls.length
  const coreFiber = (label) => initialByLabel.get(label).fiber

  const toggles = [
    ['taskAgents', ['task']],
    ['rightbarPin', ['rightbar']],
    ['compactButton', ['compact']],
    ['messageRewind', ['rewind']],
    ['fileDrag', ['fileDrag']],
    ['notifications', ['tray', 'notify']],
  ]
  for (const [key, labels] of toggles) {
    const callsBeforeOff = ctx.calls.length
    refs[key].set(false)
    const expectedOff = sorted(FULL_LABELS.filter((label) => !labels.includes(label)))
    await waitFor(
      () => sameList(activeLabels(ctx), expectedOff) && ctx.state.disposeInFlight === 0,
      key + ' OFF',
    )
    assert.equal(ctx.calls.length, callsBeforeOff, key + ' OFF must not mount/materialize anything')
    for (const label of labels) assert.equal(initialByLabel.get(label).disposed, true)
    for (const label of CORE_LABELS) assert.equal(initialByLabel.get(label).disposed, false)

    const callsBeforeOn = ctx.calls.length
    refs[key].set(true)
    await waitFor(
      () => sameList(activeLabels(ctx), FULL_LABELS) && ctx.state.disposeInFlight === 0,
      key + ' ON',
    )
    const newRecords = ctx.calls.slice(callsBeforeOn)
    assert.deepEqual(sorted(newRecords.map((record) => signatureOf(record.plugin))), sorted(labels))
    for (const record of newRecords) {
      const label = signatureOf(record.plugin)
      assert.strictEqual(record.plugin, initialByLabel.get(label).plugin, label + ' must reuse cached plugin')
      assert.notStrictEqual(record.fiber, initialByLabel.get(label).fiber, label + ' must get a new fiber')
    }
    for (const label of CORE_LABELS) {
      assert.strictEqual(activeRecordByLabel(ctx, label).fiber, coreFiber(label), label + ' fiber must stay untouched')
    }
  }

  const callsBeforeNoop = ctx.calls.length
  const disposalsBeforeNoop = ctx.state.disposalsStarted
  for (const key of ['waitForSubagent', 'agentDelegate']) {
    refs[key].set(false)
    await sleep(10)
    refs[key].set(true)
    await sleep(10)
  }
  assert.equal(ctx.calls.length, callsBeforeNoop, 'host-only toggles must not mount client plugins')
  assert.equal(ctx.state.disposalsStarted, disposalsBeforeNoop)
  assert.deepEqual(activeLabels(ctx), FULL_LABELS)

  for (const key of MASTER_KEYS) refs[key].set(false)
  await waitFor(() => sameList(activeLabels(ctx), sorted(CORE_LABELS)) && ctx.state.disposeInFlight === 0, 'all masters OFF')
  for (const label of CORE_LABELS) assert.strictEqual(activeRecordByLabel(ctx, label).fiber, coreFiber(label))

  for (const key of MASTER_KEYS) refs[key].set(true)
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS) && ctx.state.disposeInFlight === 0, 'all masters ON')
  for (const label of FULL_LABELS) {
    if (CORE_LABELS.includes(label)) continue
    assert.strictEqual(activePluginByLabel(ctx, label), initialByLabel.get(label).plugin, label + ' plugin identity after all-off cycle')
  }
  for (const label of CORE_LABELS) assert.strictEqual(activeRecordByLabel(ctx, label).fiber, coreFiber(label))
  assert.equal(rt.requireCalls.length, initialRequireCalls, 'materialize cache must prevent factory re-execution')
  assert.equal(rt.logs.error.length, 0)
  assert.equal(rt.logs.warn.length, 0)
  await ctx.effects[0].cleanup()
})

test('notifications matrix: tray follows master; notify transport follows showToasts for both engines; options ref live', async () => {
  const rt = await loadBundleAsync()
  const ctx = makeCtx()
  const refs = makeDefaultRefs()
  rt.createPlugin().apply(ctx, refs)
  await waitFor(() => ctx.calls.length === 10 && ctx.state.disposeInFlight === 0, 'initial full mount')
  const initialTray = activeRecordByLabel(ctx, 'tray')
  const initialNotify = activeRecordByLabel(ctx, 'notify')
  const trayPlugin = initialTray.plugin
  const notifyPlugin = initialNotify.plugin

  // showToasts=false при любом движке: остаётся только tray-flash.
  refs.options.set({ notifications: { showToasts: false, toastEngine: 'dsh-notify' } })
  await waitFor(() => sameList(activeLabels(ctx), WITHOUT_NOTIFY), 'toasts OFF keeps tray')
  assert.strictEqual(activeRecordByLabel(ctx, 'tray'), initialTray)
  assert.equal(initialNotify.disposed, true)
  assert.equal(ctx.calls.length, 10, 'toasts OFF must not mount anything')

  refs.options.set({ notifications: { showToasts: true, toastEngine: 'dsh-notify' } })
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS), 'toasts back ON with dsh-notify')
  assert.equal(ctx.calls.length, 11)
  assert.strictEqual(activeRecordByLabel(ctx, 'tray'), initialTray)
  assert.strictEqual(activePluginByLabel(ctx, 'notify'), notifyPlugin)
  const notifyAfterFirstRemount = activeRecordByLabel(ctx, 'notify')

  // (A) desktop-движок + showToasts=true: tray + тот же notify-транспорт (через host notify-bridge).
  refs.options.set({ notifications: { showToasts: true, toastEngine: 'dsh-desktop-notifications' } })
  await waitFor(
    () => sameList(activeLabels(ctx), FULL_LABELS) && ctx.state.disposeInFlight === 0,
    'desktop engine with toasts keeps tray and notify transport',
  )
  await sleep(20)
  assert.equal(ctx.calls.length, 11, 'engine switch with toasts ON must not remount anything')
  assert.strictEqual(activeRecordByLabel(ctx, 'tray'), initialTray, 'tray must not be remounted on engine switch')
  assert.strictEqual(activeRecordByLabel(ctx, 'notify'), notifyAfterFirstRemount, 'notify transport must stay mounted on engine switch')
  assert.equal(notifyAfterFirstRemount.disposed, false)

  // showToasts=false уже на desktop-движке: notify-транспорт снимается, tray остаётся.
  refs.options.set({ notifications: { showToasts: false, toastEngine: 'dsh-desktop-notifications' } })
  await waitFor(() => sameList(activeLabels(ctx), WITHOUT_NOTIFY), 'desktop engine with toasts OFF keeps tray only')
  assert.equal(ctx.calls.length, 11)
  assert.strictEqual(activeRecordByLabel(ctx, 'tray'), initialTray)
  assert.equal(notifyAfterFirstRemount.disposed, true)

  refs.options.set({ notifications: { showToasts: true, toastEngine: 'dsh-notify' } })
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS), 'back to dsh-notify with toasts ON')
  assert.equal(ctx.calls.length, 12)
  assert.strictEqual(activePluginByLabel(ctx, 'notify'), notifyPlugin)

  refs.notifications.set(false)
  await waitFor(() => sameList(activeLabels(ctx), WITHOUT_TRAY_NOTIFY), 'master OFF removes tray and notify')
  assert.equal(ctx.calls.length, 12)

  refs.notifications.set(true)
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS), 'master ON restores tray and notify')
  assert.equal(ctx.calls.length, 14)
  assert.strictEqual(activePluginByLabel(ctx, 'tray'), trayPlugin)
  assert.strictEqual(activePluginByLabel(ctx, 'notify'), notifyPlugin)

  refs.notifications.set(false)
  await waitFor(() => sameList(activeLabels(ctx), WITHOUT_TRAY_NOTIFY), 'master OFF again')
  refs.options.set({ notifications: { showToasts: true, toastEngine: 'dsh-desktop-notifications' } })
  await sleep(15)
  assert.deepEqual(activeLabels(ctx), WITHOUT_TRAY_NOTIFY)
  assert.equal(ctx.calls.length, 14)
  refs.notifications.set(true)
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS), 'master ON with desktop engine mounts tray + notify transport')
  assert.equal(ctx.calls.length, 16, 'both tray and notify transport are mounted for desktop + toasts')
  assert.strictEqual(activePluginByLabel(ctx, 'tray'), trayPlugin)
  assert.strictEqual(activePluginByLabel(ctx, 'notify'), notifyPlugin)
  const trayOnDesktop = activeRecordByLabel(ctx, 'tray')
  const notifyOnDesktop = activeRecordByLabel(ctx, 'notify')

  // Обратное переключение движка при включённых тостах ничего не перемонтирует.
  refs.options.set({ notifications: { showToasts: true, toastEngine: 'dsh-notify' } })
  await sleep(20)
  assert.deepEqual(activeLabels(ctx), FULL_LABELS)
  assert.equal(ctx.calls.length, 16)
  assert.strictEqual(activeRecordByLabel(ctx, 'tray'), trayOnDesktop)
  assert.strictEqual(activeRecordByLabel(ctx, 'notify'), notifyOnDesktop)

  assert.equal(rt.logs.error.length, 0)
  assert.equal(rt.logs.warn.length, 0)
  await ctx.effects[0].cleanup()
})

test('options as plain object and as get()-only ref', async () => {
  const rt = await loadBundleAsync()
  const ctx = makeCtx()
  const refs = makeDefaultRefs()
  const config = {}
  for (const key of MASTER_KEYS) config[key] = refs[key]
  config.options = { notifications: { showToasts: true, toastEngine: 'dsh-notify' } }
  rt.createPlugin().apply(ctx, config)
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS) && ctx.calls.length === 10, 'plain options mount')
  refs.notifications.set(false)
  await waitFor(() => sameList(activeLabels(ctx), WITHOUT_TRAY_NOTIFY), 'plain options master OFF')
  refs.notifications.set(true)
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS), 'plain options master ON')
  assert.equal(rt.logs.warn.length, 0)
  assert.equal(rt.logs.error.length, 0)
  await ctx.effects[0].cleanup()

  const rt2 = await loadBundleAsync()
  const ctx2 = makeCtx()
  const refs2 = makeDefaultRefs()
  const getOnlyOptions = makeRef(
    { notifications: { showToasts: true, toastEngine: 'dsh-notify' } },
    { withGetSnapshot: false },
  )
  const config2 = {}
  for (const key of MASTER_KEYS) config2[key] = refs2[key]
  config2.options = getOnlyOptions
  rt2.createPlugin().apply(ctx2, config2)
  await waitFor(() => sameList(activeLabels(ctx2), FULL_LABELS) && ctx2.calls.length === 10, 'get-only options mount')
  getOnlyOptions.set({ notifications: { showToasts: true, toastEngine: 'dsh-desktop-notifications' } })
  await sleep(25)
  assert.deepEqual(activeLabels(ctx2), FULL_LABELS, 'desktop + toasts via get()-only ref keeps tray and notify transport')
  assert.equal(ctx2.calls.length, 10)
  const getOnlyTray = activeRecordByLabel(ctx2, 'tray')
  const getOnlyNotify = activeRecordByLabel(ctx2, 'notify')
  getOnlyOptions.set({ notifications: { showToasts: false, toastEngine: 'dsh-desktop-notifications' } })
  await waitFor(() => sameList(activeLabels(ctx2), WITHOUT_NOTIFY), 'get-only options update to toasts OFF')
  assert.equal(ctx2.calls.length, 10)
  assert.strictEqual(activeRecordByLabel(ctx2, 'tray'), getOnlyTray)
  assert.equal(getOnlyNotify.disposed, true)
  assert.equal(rt2.logs.warn.length, 0)
  assert.equal(rt2.logs.error.length, 0)
  await ctx2.effects[0].cleanup()
})

test('root dispose: unsubscribes all refs, awaits queued work, disposes every child once; post-dispose is inert', async () => {
  const rt = await loadBundleAsync()
  const ctx = makeCtx()
  const refs = makeDefaultRefs()
  rt.createPlugin().apply(ctx, refs)
  await waitFor(() => ctx.calls.length === 10 && ctx.state.disposeInFlight === 0, 'initial full mount')
  assert.equal(ctx.effects.length, 1)
  assert.equal(ctx.effects[0].label, 'opencode-old-ui: root lifecycle')
  for (const key of [...MASTER_KEYS, 'options']) assert.equal(refs[key].listenerCount(), 1, key + ' subscribed')

  const cleanupPromise = ctx.effects[0].cleanup()
  assert.equal(typeof cleanupPromise.then, 'function')
  await cleanupPromise
  await waitFor(() => activeRecords(ctx).length === 0 && ctx.state.disposeInFlight === 0, 'all children disposed')
  assert.equal(ctx.state.disposalsStarted, 10)
  assert.equal(ctx.state.disposalsCompleted, 10)
  for (const key of [...MASTER_KEYS, 'options']) assert.equal(refs[key].listenerCount(), 0, key + ' unsubscribed')

  const callsAfter = ctx.calls.length
  const disposalsAfter = ctx.state.disposalsStarted
  refs.taskAgents.set(false)
  refs.taskAgents.set(true)
  refs.options.set({ notifications: { showToasts: true, toastEngine: 'dsh-desktop-notifications' } })
  await sleep(30)
  assert.equal(ctx.calls.length, callsAfter)
  assert.equal(ctx.state.disposalsStarted, disposalsAfter)
  assert.strictEqual(ctx.effects[0].cleanup(), cleanupPromise, 'teardown must be idempotent')
  await cleanupPromise
  assert.equal(rt.logs.error.length, 0)
})

test('dispose during in-flight reconcile: queue drains and all remaining children are disposed', async () => {
  const rt = await loadBundleAsync()
  const refs = makeDefaultRefs()
  const ctx = makeCtx({ delayMs: 15 })
  rt.createPlugin().apply(ctx, refs)
  await waitFor(() => ctx.calls.length === 10 && ctx.state.disposeInFlight === 0, 'initial full mount')
  refs.taskAgents.set(false)
  await waitFor(() => ctx.state.disposeInFlight > 0, 'dispose in flight', { settle: 0 })
  const cleanupPromise = ctx.effects[0].cleanup()
  await cleanupPromise
  await waitFor(() => activeRecords(ctx).length === 0 && ctx.state.disposeInFlight === 0, 'teardown after in-flight reconcile')
  assert.equal(activeRecords(ctx).length, 0)
  assert.equal(ctx.state.disposeInFlight, 0)
  assert.equal(ctx.state.maxConcurrentDispose, 1)
  assert.equal(rt.logs.error.length, 0)
})

test('regression D1: tray adapter injects uiSession.sessionStatus and OFF→ON remount stays error-free', async () => {
  const rt = await loadBundleAsync()
  const ctx = makeCtx()
  const refs = makeDefaultRefs()
  rt.createPlugin().apply(ctx, refs)
  await waitFor(() => ctx.calls.length === 10 && ctx.state.disposeInFlight === 0, 'initial full mount')
  const firstTray = activeRecordByLabel(ctx, 'tray')
  assert.ok(firstTray, 'tray child mounted')
  assert.equal(firstTray.plugin.name, 'dsh-tray-flash')
  assert.deepEqual([...firstTray.plugin.inject], ['uiSession', 'uiSession.sessionStatus'])

  refs.notifications.set(false)
  await waitFor(
    () => sameList(activeLabels(ctx), WITHOUT_TRAY_NOTIFY) && ctx.state.disposeInFlight === 0,
    'tray disposed on notifications OFF',
  )
  assert.equal(firstTray.disposed, true)
  assert.equal(rt.logs.error.length, 0)
  assert.equal(rt.logs.warn.length, 0)

  refs.notifications.set(true)
  await waitFor(
    () => sameList(activeLabels(ctx), FULL_LABELS) && ctx.state.disposeInFlight === 0,
    'tray remounted on notifications ON',
  )
  const secondTray = activeRecordByLabel(ctx, 'tray')
  assert.ok(secondTray)
  assert.notStrictEqual(secondTray.fiber, firstTray.fiber, 'remount creates a fresh fiber')
  assert.strictEqual(secondTray.plugin, firstTray.plugin, 'adapter is cached and reused')
  assert.equal(secondTray.plugin.name, 'dsh-tray-flash')
  assert.deepEqual([...secondTray.plugin.inject], ['uiSession', 'uiSession.sessionStatus'])
  await sleep(20)
  assert.equal(rt.logs.error.length, 0, 'no failed-to-apply notifications on remount')
  assert.equal(rt.logs.warn.length, 0)
  await ctx.effects[0].cleanup()
})

test('tray cleanup lifecycle: OFF suppresses DELETE; HMR with master ON sends keepalive DELETE once; pagehide deduplicates; listeners do not leak', async () => {
  const rt = await loadBundleAsync()
  const ctx = makeCtx()
  const refs = makeDefaultRefs()
  rt.createPlugin().apply(ctx, refs)
  await waitFor(() => ctx.calls.length === 10 && ctx.state.disposeInFlight === 0, 'initial full mount')
  const trayPlugin = activePluginByLabel(ctx, 'tray')
  assert.ok(trayPlugin)
  assert.equal(trayPlugin.name, 'dsh-tray-flash')
  assert.deepEqual([...trayPlugin.inject], ['uiSession', 'uiSession.sessionStatus'])

  function mountStrictTray() {
    const statuses = new Map([['session-1', { completionUnread: true, pendingInteraction: undefined }]])
    let statusSubscriptions = 0
    let currentSubscriptions = 0
    const cleanups = []
    const strictUiSession = {
      get sessionStatus() {
        if (!trayPlugin.inject.includes('uiSession.sessionStatus')) {
          throw new Error('cannot get property "uiSession.sessionStatus" without inject')
        }
        return {
          getSnapshot: () => statuses,
          subscribe: () => {
            statusSubscriptions += 1
            return () => { statusSubscriptions -= 1 }
          },
        }
      },
      current: {
        getSnapshot: () => ({ key: 'session-1' }),
        subscribe: () => {
          currentSubscriptions += 1
          return () => { currentSubscriptions -= 1 }
        },
      },
    }
    const strictCtx = {
      get uiSession() {
        if (!trayPlugin.inject.includes('uiSession')) {
          throw new Error('cannot get property "uiSession" without inject')
        }
        return strictUiSession
      },
      effect(execute, label) {
        assert.match(label, /^tray-flash: /)
        const cleanup = execute()
        assert.equal(typeof cleanup, 'function')
        cleanups.push({ label, cleanup })
        return () => {}
      },
    }
    trayPlugin.apply(strictCtx, {})
    return {
      cleanups,
      labels: cleanups.map((entry) => entry.label),
      get statusSubscriptions() { return statusSubscriptions },
      get currentSubscriptions() { return currentSubscriptions },
      cleanupAll() {
        for (const { cleanup } of [...cleanups].reverse()) cleanup()
      },
    }
  }

  const expectedLabels = [
    'tray-flash: track pagehide for host dots',
    'tray-flash: dot reports',
    'tray-flash: clear dots on pagehide',
    'tray-flash: clear dots on client-only dispose',
  ]
  const assertInitialReport = () => {
    assert.equal(rt.fetchCalls.length, 1)
    const [url, init] = rt.fetchCalls[0]
    assert.equal(url, '/__tray-flash/dots')
    assert.equal(init.method, 'POST')
    const payload = JSON.parse(init.body)
    assert.deepEqual(payload.counts, { approval: 0, question: 0, unread: 1 })
    assert.equal(payload.mainSessionId, 'session-1')
  }

  // 1) notifications OFF: ref уже false к моменту Cordis cleanup → DELETE не отправляется (нет 405).
  rt.fetchCalls.length = 0
  const offMount = mountStrictTray()
  assert.deepEqual(offMount.labels, expectedLabels)
  assert.equal(offMount.statusSubscriptions, 1)
  assert.equal(offMount.currentSubscriptions, 1)
  assert.equal(rt.windowListenerCount('pagehide'), 2, 'adapter guard + vendor pagehide handler')
  assert.equal(rt.windowListenerCount('pageshow'), 1)
  assertInitialReport()
  refs.notifications.set(false)
  offMount.cleanupAll()
  assert.equal(offMount.statusSubscriptions, 0)
  assert.equal(offMount.currentSubscriptions, 0)
  assert.equal(rt.windowListenerCount('pagehide'), 0)
  assert.equal(rt.windowListenerCount('pageshow'), 0)
  assert.equal(rt.fetchCalls.length, 1, 'OFF cleanup must not send DELETE')
  await waitFor(
    () => sameList(activeLabels(ctx), WITHOUT_TRAY_NOTIFY) && ctx.state.disposeInFlight === 0,
    'root fake tray OFF',
  )

  // 2) client-only dispose/HMR при живом host и master notifications=true: ровно один DELETE keepalive.
  refs.notifications.set(true)
  await waitFor(
    () => sameList(activeLabels(ctx), FULL_LABELS) && ctx.state.disposeInFlight === 0,
    'root fake tray ON before HMR scenario',
  )
  rt.fetchCalls.length = 0
  const hmrMount = mountStrictTray()
  assert.deepEqual(hmrMount.labels, expectedLabels)
  assert.equal(rt.windowListenerCount('pagehide'), 2)
  assertInitialReport()
  hmrMount.cleanupAll()
  assert.equal(hmrMount.statusSubscriptions, 0)
  assert.equal(hmrMount.currentSubscriptions, 0)
  assert.equal(rt.windowListenerCount('pagehide'), 0)
  assert.equal(rt.windowListenerCount('pageshow'), 0)
  assert.equal(rt.fetchCalls.length, 2, 'HMR cleanup sends exactly one DELETE')
  const [hmrUrl, hmrInit] = rt.fetchCalls.at(-1)
  assert.equal(hmrUrl, '/__tray-flash/dots')
  assert.equal(hmrInit.method, 'DELETE')
  assert.equal(hmrInit.credentials, 'same-origin')
  assert.equal(hmrInit.keepalive, true)

  // 3) pagehide: вендорный обработчик шлёт DELETE, Cordis cleanup после него дубль не отправляет.
  rt.fetchCalls.length = 0
  const pageMount = mountStrictTray()
  assert.deepEqual(pageMount.labels, expectedLabels)
  assertInitialReport()
  assert.equal(rt.dispatchWindowEvent('pagehide'), 2, 'adapter flag listener runs before vendor clear')
  assert.equal(rt.fetchCalls.length, 2, 'pagehide sends one DELETE')
  const [pageUrl, pageInit] = rt.fetchCalls.at(-1)
  assert.equal(pageUrl, '/__tray-flash/dots')
  assert.equal(pageInit.method, 'DELETE')
  assert.equal(pageInit.keepalive, true)
  pageMount.cleanupAll()
  assert.equal(rt.fetchCalls.length, 2, 'cleanup after pagehide must not duplicate DELETE')
  assert.equal(pageMount.statusSubscriptions, 0)
  assert.equal(pageMount.currentSubscriptions, 0)
  assert.equal(rt.windowListenerCount('pagehide'), 0)
  assert.equal(rt.windowListenerCount('pageshow'), 0)
  assert.equal(rt.dispatchWindowEvent('pagehide'), 0, 'no pagehide listeners remain')
  assert.equal(rt.fetchCalls.length, 2)

  assert.equal(rt.logs.error.length, 0)
  assert.equal(rt.logs.warn.length, 0)
  await ctx.effects[0].cleanup()
})

test('generator guard: clearOnUnload identifier count is enforced before and after the tray patch; extra call fails', async () => {
  const { VENDOR_GENERATED_PATCHES } = await import('../scripts/build-client.mjs')
  const patches = VENDOR_GENERATED_PATCHES['tray-flash']
  assert.equal(patches.length, 1)
  const patch = patches[0]
  assert.equal(patch.id, 'tray-clear-on-pagehide-only')
  const raw = (await readFile(path.join(REPO_ROOT, 'vendor/client/tray-flash/client.js'), 'utf8')).replace(/\r\n?/g, '\n')
  assert.equal((raw.match(/\bclearOnUnload\b/g) ?? []).length, 2, 'raw snapshot: one declaration + one call')
  assert.equal((raw.match(/\bfunction\s+clearOnUnload\s*\(/g) ?? []).length, 1)
  assert.equal((raw.match(/\bclearOnUnload\s*\(/g) ?? []).length, 2, 'raw call-like tokens: declaration + call')

  const patched = patch.apply(raw, 'unit-valid')
  assert.equal((patched.match(/\bclearOnUnload\b/g) ?? []).length, 2, 'patched: declaration + pagehide call only')
  assert.equal((patched.match(/\bfunction\s+clearOnUnload\s*\(/g) ?? []).length, 1)
  assert.equal((patched.match(/\bclearOnUnload\s*\(/g) ?? []).length, 2)
  assert.equal((patched.match(/\bconst\s+clearOnPageHide\s*=\s*\(\)\s*=>\s*clearOnUnload\(\)/g) ?? []).length, 1)
  assert.ok(!patched.includes("          clearOnUnload()\n        }\n      }, 'tray-flash: dot reports')"))

  const anchor = '    function apply(ctx) {\n      ctx.effect(() => {'
  assert.ok(raw.includes(anchor), 'negative-test anchor exists')
  const extraCall = raw.replace(anchor, '    function apply(ctx) {\n      clearOnUnload()\n      ctx.effect(() => {')
  assert.equal((extraCall.match(/\bclearOnUnload\b/g) ?? []).length, 3)
  assert.throws(
    () => patch.apply(extraCall, 'unit-extra-call'),
    /generated patch tray-clear-on-pagehide-only precondition failed: expected exactly 2 "clearOnUnload" identifiers.*got identifiers=3, declarations=1, callSites=2/,
  )
  const missingCall = raw.replace('          clearOnUnload()\n', '')
  assert.throws(
    () => patch.apply(missingCall, 'unit-missing-call'),
    /precondition failed: expected exactly 2 "clearOnUnload" identifiers.*got identifiers=1, declarations=1, callSites=0/,
  )
})

test('serialized reconciliation under rapid live changes: no parallel disposes, converges, keeps core fibers', async () => {
  const rt = await loadBundleAsync()
  const refs = makeDefaultRefs()
  const ctx = makeCtx({ delayMs: 20 })
  rt.createPlugin().apply(ctx, refs)
  await waitFor(() => ctx.calls.length === 10 && ctx.state.disposeInFlight === 0, 'initial full mount')
  const initialCore = new Map(CORE_LABELS.map((label) => [label, activeRecordByLabel(ctx, label).fiber]))
  const initialPlugins = new Map(FULL_LABELS.map((label) => [label, activePluginByLabel(ctx, label)]))

  refs.taskAgents.set(false); await sleep(2)
  refs.rightbarPin.set(false); await sleep(2)
  refs.options.set({ notifications: { showToasts: true, toastEngine: 'dsh-desktop-notifications' } }); await sleep(2)
  refs.notifications.set(false); await sleep(2)
  refs.notifications.set(true); await sleep(2)
  refs.taskAgents.set(true); await sleep(2)
  refs.rightbarPin.set(true); await sleep(2)
  refs.compactButton.set(false); await sleep(2)
  refs.compactButton.set(true)

  // Итог: notifications ON + desktop-движок + showToasts=true → tray и notify-транспорт есть; остальные фичи ON.
  await waitFor(
    () => sameList(activeLabels(ctx), FULL_LABELS)
      && ctx.state.disposeInFlight === 0
      && ctx.state.disposalsStarted >= 1
      && ctx.calls.length >= 11,
    'rapid changes converge',
    { timeout: 5000, settle: 40 },
  )
  const callsAtConvergence = ctx.calls.length
  const disposalsAtConvergence = ctx.state.disposalsStarted
  await sleep(80)
  assert.equal(ctx.calls.length, callsAtConvergence, 'queue must be drained')
  assert.equal(ctx.state.disposalsStarted, disposalsAtConvergence, 'queue must be drained')
  assert.deepEqual(activeLabels(ctx), FULL_LABELS)
  assert.equal(ctx.state.maxConcurrentDispose, 1, 'dispose operations must be serialized')
  assert.equal(ctx.state.disposeInFlight, 0)
  for (const label of CORE_LABELS) {
    assert.strictEqual(activeRecordByLabel(ctx, label).fiber, initialCore.get(label), label + ' core fiber untouched')
  }
  for (const label of FULL_LABELS) {
    if (CORE_LABELS.includes(label)) continue
    assert.equal(activePluginByLabel(ctx, label), initialPlugins.get(label), label + ' cached plugin identity')
  }
  assert.equal(rt.logs.error.length, 0)
  await ctx.effects[0].cleanup()
})

test('fault isolation: sync throw in one child plugin apply leaves others and core mounted; retry works', async () => {
  const rt = await loadBundleAsync()
  const ctx = makeCtx()
  const refs = makeDefaultRefs()
  const originalPlugin = ctx.plugin
  let failOnce = true
  ctx.plugin = function (pluginObject, config) {
    if (failOnce && signatureOf(pluginObject) === 'task') {
      failOnce = false
      throw new Error('simulated task mount failure')
    }
    return originalPlugin.call(ctx, pluginObject, config)
  }
  rt.createPlugin().apply(ctx, refs)
  await waitFor(
    () => sameList(activeLabels(ctx), sorted(FULL_LABELS.filter((label) => label !== 'task'))) && ctx.calls.length === 9,
    'task failure leaves 9 mounted',
  )
  assert.equal(rt.logs.error.length, 1)
  assert.match(rt.logs.error[0], /\[dsh-opencode-old-ui\].*taskAgents.*simulated task mount failure/)
  assert.deepEqual(activeLabels(ctx), sorted(FULL_LABELS.filter((label) => label !== 'task')))

  // Следующий reconcile снова видит taskAgents=true: задача уже не активна, поэтому она ретраится.
  refs.rightbarPin.set(false)
  await waitFor(() => sameList(activeLabels(ctx), sorted(FULL_LABELS.filter((label) => label !== 'rightbar'))), 'rightbar OFF after task failure retries task')
  refs.rightbarPin.set(true)
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS), 'rightbar back ON after task retry')
  assert.equal(ctx.calls.length, 11)
  assert.equal(rt.logs.error.length, 1)
  await ctx.effects[0].cleanup()
})

test('fault isolation: materialize error for one vendor leaves others and core mounted', async () => {
  const base = await loadBundleAsync()
  const brokenCode = base.code.replace(
    "id: 'dsh-opencode-task-agents'",
    "id: 'dsh-opencode-task-agents-BROKEN'",
  )
  assert.notEqual(brokenCode, base.code)
  const rt = await loadBundleAsync({ code: brokenCode, isCode: true })
  const ctx = makeCtx()
  const refs = makeDefaultRefs()
  rt.createPlugin().apply(ctx, refs)
  await waitFor(
    () => sameList(activeLabels(ctx), sorted(FULL_LABELS.filter((label) => label !== 'task'))) && ctx.calls.length === 9,
    'materialize error leaves 9 mounted',
  )
  assert.equal(rt.logs.error.length, 1)
  assert.match(rt.logs.error[0], /\[dsh-opencode-old-ui\].*failed to mount taskAgents.*not registered/)
  assert.deepEqual(activeLabels(ctx), sorted(FULL_LABELS.filter((label) => label !== 'task')))
  await ctx.effects[0].cleanup()
})

test('fault isolation: rejected apply promise is logged and record is released for retry', async () => {
  const rt = await loadBundleAsync()
  const ctx = makeCtx()
  const refs = makeDefaultRefs()
  const originalPlugin = ctx.plugin
  let injectBad = true
  let badDisposeCalls = 0
  const badFiber = {
    dispose() { badDisposeCalls += 1; return Promise.resolve() },
    then(onFulfilled, onRejected) {
      return Promise.reject(new Error('simulated task apply rejection')).then(onFulfilled, onRejected)
    },
  }
  ctx.plugin = function (pluginObject, config) {
    if (injectBad && signatureOf(pluginObject) === 'task') {
      injectBad = false
      return badFiber
    }
    return originalPlugin.call(ctx, pluginObject, config)
  }
  rt.createPlugin().apply(ctx, refs)
  await waitFor(
    () => rt.logs.error.length === 1,
    'apply rejection logged',
  )
  assert.equal(rt.logs.error.length, 1)
  assert.match(rt.logs.error[0], /\[dsh-opencode-old-ui\].*failed to apply taskAgents.*simulated task apply rejection/)
  assert.equal(badDisposeCalls, 1, 'rejected apply fiber must be disposed exactly once')
  assert.deepEqual(activeLabels(ctx), sorted(FULL_LABELS.filter((label) => label !== 'task')))

  // Следующий reconcile ретраит task (его запись удалена после rejected apply) и снимает compact.
  refs.compactButton.set(false)
  await waitFor(() => sameList(activeLabels(ctx), sorted(FULL_LABELS.filter((label) => label !== 'compact'))), 'compact OFF after async failure retries task')
  refs.compactButton.set(true)
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS), 'compact back ON after async-failed task retried')
  assert.equal(rt.logs.error.length, 1)
  await ctx.effects[0].cleanup()
})

test('fault isolation: rejected dispose is logged, siblings still dispose, remount works', async () => {
  const rt = await loadBundleAsync()
  const refs = makeDefaultRefs()
  let failTrayOnce = true
  const ctx = makeCtx({
    failDispose: (record) => {
      if (failTrayOnce && signatureOf(record.plugin) === 'tray') {
        failTrayOnce = false
        return true
      }
      return false
    },
  })
  rt.createPlugin().apply(ctx, refs)
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS), 'initial full mount')
  const trayPlugin = activePluginByLabel(ctx, 'tray')
  const notifyPlugin = activePluginByLabel(ctx, 'notify')

  refs.notifications.set(false)
  await waitFor(
    () => sameList(activeLabels(ctx), WITHOUT_TRAY_NOTIFY) && ctx.state.disposeInFlight === 0,
    'tray dispose rejection still removes tray and notify',
  )
  assert.equal(rt.logs.error.length, 1)
  assert.match(rt.logs.error[0], /\[dsh-opencode-old-ui\].*failed to dispose notifications.*dsh-tray-flash.*simulated dispose failure/)

  refs.notifications.set(true)
  await waitFor(() => sameList(activeLabels(ctx), FULL_LABELS), 'notifications remount after dispose failure')
  assert.equal(activePluginByLabel(ctx, 'tray'), trayPlugin)
  assert.equal(activePluginByLabel(ctx, 'notify'), notifyPlugin)
  assert.equal(rt.logs.error.length, 1)
  await ctx.effects[0].cleanup()
})

let passed = 0
let failed = 0
for (const { name, fn } of tests) {
  try {
    await fn()
    passed += 1
    console.log('PASS ' + name)
  } catch (error) {
    failed += 1
    console.error('FAIL ' + name)
    console.error(error?.stack ?? String(error))
  }
}
console.log('\n' + passed + ' passed, ' + failed + ' failed; bundle=' + BUNDLE_PATH)
if (failed > 0) process.exitCode = 1
