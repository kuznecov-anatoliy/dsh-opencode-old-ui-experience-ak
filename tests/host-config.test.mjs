import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { libUrl, runtimeModules } from './helpers/runtime.mjs'

const config = await import(libUrl('config.js'))
const root = await import(libUrl('index.js'))
const trayVendor = await import(libUrl('host/tray-flash/src/options.mjs'))
const notifyVendor = await import(libUrl('host/notify/lib/notify.js'))
const desktopVendor = await import(libUrl('host/desktop-notifications/lib/impl.js'))
const taskVendor = await import(libUrl('host/task-agents/index.js'))
const delegateVendor = await import(libUrl('host/agent-delegate/index.js'))
const dshCompatibility = await import(pathToFileURL(
  path.join(runtimeModules, '@deepseek-ai', 'dsh-app-boot', 'lib', 'index.js'),
).href)

test('root module shape and manifest exports', () => {
  assert.equal(root.name, 'opencode-old-ui')
  assert.deepEqual(root.inject, [])
  assert.equal(typeof root.apply, 'function')
  assert.equal(root.Config, config.Config)
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(pkg.name, 'dsh-opencode-old-ui-experience-ak')
  assert.equal(pkg.version, '0.1.5')
  assert.equal(pkg.private, undefined)
  assert.equal(pkg.exports['.'], './lib/index.js')
  assert.equal(pkg.exports['./client'], './lib/client.js')
  assert.equal(pkg.dependencies.koffi, '3.3.8', 'koffi is pinned to the profile-allowed version')
  assert.equal(pkg.scripts['build:client'], 'node scripts/build-client.mjs')
  assert.equal(pkg.scripts.prepack, 'node scripts/build-client.mjs --check')
  assert.equal(new Set(pkg.dsh.client.inject).size, pkg.dsh.client.inject.length)
  // Union of the 9 original client manifests (11 edges) plus the two stock UI packages
  // our authored root/form inject as Cordis services (slots, configForms).
  assert.equal(pkg.dsh.client.inject.length, 13)
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-api-remotes'))
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-slots'))
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-settings'))
})

test('engines.dsh passes the installed DSH evaluator for tested prereleases and rejects 1.0.0-0 and above', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(pkg.engines.dsh, '>=0.3.0-rc.5 <1.0.0-0')
  assert.equal(dshCompatibility.getDshRuntimeVersion(), '0.4.0-rc.1')
  const evaluate = (runtimeVersion) => dshCompatibility.evaluatePluginCompatibility(
    { name: pkg.name, version: pkg.version, engines: pkg.engines },
    {},
    runtimeVersion,
  )
  // DSH's loader evaluates engines with semver's includePrerelease option.
  assert.equal(evaluate(dshCompatibility.getDshRuntimeVersion()), undefined, 'the installed 0.4.0-rc.1 must be admitted')
  for (const admitted of ['0.3.0-rc.5', '0.3.0', '0.4.0-rc.1', '0.4.0', '0.5.0-rc.1', '0.5.0', '0.9.9']) {
    assert.equal(evaluate(admitted), undefined, admitted + ' should be admitted by the declared range')
  }
  for (const rejected of ['0.3.0-rc.4', '0.2.9', '1.0.0-0', '1.0.0-alpha.1', '1.0.0', '1.0.1']) {
    assert.deepEqual(evaluate(rejected)?.requirements, { 'engines.dsh': pkg.engines.dsh }, rejected + ' must be rejected')
  }
})

test('Config({}) yields volatile refs for 8 masters and one options object', () => {
  const parsed = config.Config({})
  assert.deepEqual(Object.keys(parsed), [...config.MASTER_KEYS, 'options'])
  assert.equal(config.MASTER_KEYS.length, 8)
  for (const key of config.MASTER_KEYS) {
    assert.equal(typeof parsed[key].get, 'function', key + ' must be a volatile ref')
    assert.equal(parsed[key].get(), true, key + ' defaults ON')
  }
  assert.equal(typeof parsed.options.get, 'function', 'options must be one volatile ref')
  assert.equal(typeof parsed.options.get, 'function')
  const snapshot = parsed.options.get()
  assert.ok(Object.isFrozen(snapshot))
  assert.ok(Object.isFrozen(snapshot.notifications))
  assert.ok(Object.isFrozen(snapshot.notifications.tray))
  assert.deepEqual(snapshot, config.defaultOptions)
  assert.deepEqual(Object.keys(snapshot), ['taskAgents', 'notifications', 'waitForSubagent', 'agentDelegate'])
})

test('defaults are complete and match original vendor defaults', () => {
  const options = config.defaultOptions
  assert.deepEqual(options.taskAgents, {
    agentsDirs: [],
    toolName: 'task',
    descriptionLimit: 240,
    wait: false,
    waitSubagent: false,
  })
  const expectedTray = { ...trayVendor.DEFAULTS, maxFlashSeconds: 1800 }
  delete expectedTray.enabled
  assert.deepEqual(options.notifications.tray, expectedTray)
  assert.equal(options.notifications.showToasts, true)
  assert.equal(options.notifications.toastEngine, 'dsh-notify')
  assert.equal(options.notifications.tray.maxFlashSeconds, 1800)
  assert.equal(options.notifications.tray.allowTestFlash, true)
  assert.equal(options.notifications.tray.trayBlink, true)

  const vendorNotify = notifyVendor.Config({})
  assert.equal(Object.keys(vendorNotify).length, 27)
  const expectedNotify = { ...vendorNotify }
  delete expectedNotify.enabled
  assert.deepEqual(options.notifications.notify, expectedNotify)
  assert.equal(Object.keys(options.notifications.notify).length, 26)

  const vendorDesktop = desktopVendor.Config({})
  assert.equal(Object.keys(vendorDesktop).length, 26)
  const expectedDesktop = { ...vendorDesktop, notifyComplete: false }
  delete expectedDesktop.enabled
  assert.deepEqual(options.notifications.desktop, expectedDesktop)
  assert.equal(options.notifications.desktop.notifyComplete, false)
  assert.equal(Object.keys(options.notifications.desktop).length, 25)
  for (const group of ['tray', 'notify', 'desktop']) assert.equal('enabled' in options.notifications[group], false)

  assert.deepEqual(options.waitForSubagent, {
    maxWaitMs: 0,
    waitForDescendants: true,
    tools: ['task', 'subagent', 'subagent_fork', 'delegate_agent'],
    pollIntervalMs: 1000,
  })
  assert.deepEqual(options.agentDelegate, { toolName: 'delegate_agent' })
  assert.deepEqual(config.DEFAULTS, { ...config.MASTER_DEFAULTS, options })
  assert.ok(Object.isFrozen(config.DEFAULTS))
})

test('task-agents internal wait fields and toolName are disabled metadata; host forces the real policy', () => {
  const taskDict = config.Config.dict.options.dict.taskAgents.dict
  assert.equal(taskDict.wait.meta.disabled, true)
  assert.equal(taskDict.waitSubagent.meta.disabled, true)
  assert.equal(taskDict.toolName.meta.disabled, true, 'toolName stays visible in the form but is display-only')
  assert.equal(taskDict.toolName.meta.default, 'task')
  assert.equal(taskDict.toolName.meta.description, 'Фиксировано: task (inline-карточки привязаны к имени)')
  assert.equal(taskDict.agentsDirs.meta.disabled, undefined)
  assert.equal(taskDict.descriptionLimit.meta.disabled, undefined)
  assert.equal(config.defaultOptions.taskAgents.toolName, 'task')
  const forced = root.buildTaskAgentsConfig({ ...config.defaultOptions, taskAgents: { ...config.defaultOptions.taskAgents, toolName: 'task2', wait: true, waitSubagent: true, maxWaitMs: 999, waitForDescendants: true } })
  assert.equal(forced.toolName, 'task', 'manual YAML task2 must be ignored: inline cards are keyed by task')
  assert.equal(forced.wait, false)
  assert.equal(forced.waitSubagent, false)
  assert.equal(forced.maxWaitMs, 0)
  assert.equal(forced.waitForDescendants, false)
  assert.equal(Object.hasOwn(forced, 'agentsDirs'), false, 'empty agentsDirs must not override native directories')
  assert.deepEqual(taskVendor.Config(forced), { ...forced, agentsDirs: [] })
})

test('partial raw config fills nested defaults and validates bounds', () => {
  const parsed = config.Config({
    taskAgents: false,
    options: {
      taskAgents: { toolName: 'task2', descriptionLimit: 300, agentsDirs: ['C:/agents'] },
      notifications: {
        showToasts: false,
        toastEngine: 'dsh-desktop-notifications',
        notify: { logPath: 'C:/logs/notify.log' },
        tray: { maxFlashSeconds: 900 },
      },
      waitForSubagent: { maxWaitMs: 5000, tools: ['subagent'], pollIntervalMs: 250 },
    },
  })
  assert.equal(parsed.taskAgents.get(), false)
  const o = parsed.options.get()
  assert.equal(o.taskAgents.toolName, 'task2', 'raw snapshot may carry the manual value for display')
  assert.equal(root.buildTaskAgentsConfig(o).toolName, 'task', 'but the host always registers task')
  assert.equal(o.taskAgents.descriptionLimit, 300)
  assert.deepEqual(o.taskAgents.agentsDirs, ['C:/agents'])
  assert.equal(o.notifications.showToasts, false)
  assert.equal(o.notifications.toastEngine, 'dsh-desktop-notifications')
  assert.equal(o.notifications.notify.logPath, 'C:/logs/notify.log')
  assert.equal(o.notifications.notify.titleMaxChars, 54)
  assert.equal(o.notifications.tray.maxFlashSeconds, 900)
  assert.equal(o.notifications.tray.pollIntervalMs, 1000)
  assert.equal(o.notifications.desktop.notifyComplete, false)
  assert.deepEqual(o.waitForSubagent, { maxWaitMs: 5000, waitForDescendants: true, tools: ['subagent'], pollIntervalMs: 250 })
  assert.deepEqual(o.agentDelegate, { toolName: 'delegate_agent' })
  assert.deepEqual(config.normalizeOptions(undefined), config.defaultOptions)
  assert.notEqual(config.normalizeOptions({}), config.defaultOptions)
})

test('schema rejects invalid masters, engine, enum and numeric ranges', () => {
  const cases = [
    { taskAgents: 'yes' },
    { options: { notifications: { toastEngine: 'other' } } },
    { options: { notifications: { notify: { theme: 'blue' } } } },
    { options: { notifications: { tray: { maxFlashSeconds: 86401 } } } },
    { options: { notifications: { tray: { pollIntervalMs: 199 } } } },
    { options: { notifications: { tray: { flashCount: 1.5 } } } },
    { options: { notifications: { desktop: { titleMaxChars: 0 } } } },
    { options: { waitForSubagent: { pollIntervalMs: 5 } } },
    { options: { waitForSubagent: { maxWaitMs: -1 } } },
    { options: { taskAgents: { descriptionLimit: 2 } } },
  ]
  for (const raw of cases) assert.throws(() => config.Config(raw), undefined, JSON.stringify(raw))
})

test('forced child configs validate against original vendor schemas', () => {
  const options = config.defaultOptions
  const task = root.buildTaskAgentsConfig(options)
  assert.deepEqual(taskVendor.Config(task), { ...task, agentsDirs: [] })
  const taskCustom = root.buildTaskAgentsConfig({ ...options, taskAgents: { ...options.taskAgents, agentsDirs: ['C:/a', 'C:/b'], toolName: 'task2' } })
  assert.equal(taskCustom.toolName, 'task')
  assert.deepEqual(taskVendor.Config(taskCustom).agentsDirs, ['C:/a', 'C:/b'])
  assert.equal(taskVendor.Config(taskCustom).toolName, 'task')
  const delegateCustom = root.buildAgentDelegateConfig({ ...options, agentDelegate: { toolName: 'delegate_custom' } })
  assert.deepEqual(delegateCustom, { provider: 'spawn', toolName: 'delegate_custom' })
  assert.deepEqual(delegateVendor.Config(delegateCustom), delegateCustom, 'agentDelegate.toolName remains configurable')
  const delegate = root.buildAgentDelegateConfig(options)
  assert.deepEqual(delegate, { provider: 'spawn', toolName: 'delegate_agent' })
  assert.deepEqual(delegateVendor.Config(delegate), delegate)
  // Notify/desktop vendor configs are validated by their own resolvers when mounted;
  // here their defaults were compared above and the host adds enabled:true.
  const notifyPlain = { ...options.notifications.notify, enabled: true }
  const desktopPlain = { ...options.notifications.desktop, enabled: true }
  assert.deepEqual(notifyVendor.resolveConfig(notifyPlain), notifyPlain)
  assert.equal(desktopPlain.notifyComplete, false)
})

test('waiter tool names: user list + bases + fixed task + configurable delegate name, deduplicated', () => {
  const options = config.defaultOptions
  assert.deepEqual(root.effectiveWaiterTools(options), ['task', 'subagent', 'subagent_fork', 'delegate_agent'])
  const custom = {
    ...options,
    waitForSubagent: { ...options.waitForSubagent, tools: ['subagent', ' task ', 'custom', '*', 'custom', ''] },
    taskAgents: { ...options.taskAgents, toolName: 'task2' },
    agentDelegate: { ...options.agentDelegate, toolName: 'my_delegate' },
  }
  assert.deepEqual(root.effectiveWaiterTools(custom), ['subagent', 'task', 'custom', '*', 'subagent_fork', 'delegate_agent', 'my_delegate'])
  assert.equal(root.effectiveWaiterTools(custom).includes('task2'), false, 'display-only task name never reaches the waiter')
  const empty = { ...options, waitForSubagent: { ...options.waitForSubagent, tools: [] }, taskAgents: { ...options.taskAgents, toolName: '  ' }, agentDelegate: { toolName: '' } }
  assert.deepEqual(root.effectiveWaiterTools(empty), ['task', 'subagent', 'subagent_fork', 'delegate_agent'])
})

test('model-facing tool descriptions stay neutral about the active wait policy', () => {
  const taskSource = fs.readFileSync(new URL('../lib/host/task-agents/index.js', import.meta.url), 'utf8')
  const delegateSource = fs.readFileSync(new URL('../lib/host/agent-delegate/index.js', import.meta.url), 'utf8')
  assert.ok(!taskSource.includes('with wait enabled'), 'task must not promise its own always-waiting behaviour')
  assert.ok(taskSource.includes('returns its activation name'))
  assert.ok(taskSource.includes('determined by the active wait policy'))
  assert.ok(!delegateSource.includes('immediately returns'), 'delegate must not promise immediate return when the waiter is ON')
  assert.ok(!delegateSource.includes('completion notice with the result arrives later'))
  assert.ok(delegateSource.includes('returns its activation name'))
  assert.ok(delegateSource.includes('determined by the active wait policy'))
  assert.ok(delegateSource.includes('if it is still running'))
})
