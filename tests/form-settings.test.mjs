#!/usr/bin/env node
/**
 * Контракт и покрытие формы настроек src/client/settings-form.js без браузера.
 *
 * Запуск: node --test tests/form-settings.test.mjs
 * (DSH_RUNTIME_MODULES при необходимости указывает на распакованный dsh/node_modules).
 *
 * Реальный React 19 DOM smoke слетается отдельно в .tmp-form-impl/browser-smoke.mjs;
 * здесь — синтаксис classic script, извлечение фабрики через vm, жизненный цикл
 * Cordis-плагина и полное покрытие leaf-путей фактического lib/config.js.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { libUrl } from './helpers/runtime.mjs'

const config = await import(libUrl('config.js'))
const SOURCE = fs.readFileSync(new URL('../src/client/settings-form.js', import.meta.url), 'utf8')
const PLUGIN_NAME = 'opencode-old-ui-settings-form'
const ROW_KEY = 'dsh-opencode-old-ui-experience-ak#opencode-old-ui'

/* ───────── Мини-React: хуки-заглушки и рекурсивный рендер дерева элементов ───────── */
const FRAGMENT = Symbol('Fragment')
function createElement(type, props, ...children) {
  const next = { ...(props || {}) }
  if (children.length === 1) next.children = children[0]
  else if (children.length > 1) next.children = children
  return { type, props: next }
}
const fakeReact = {
  Fragment: FRAGMENT,
  createElement,
  useCallback: (fn) => fn,
  useEffect: () => {},
  useRef: (value) => ({ current: value }),
  useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
  useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
}
function renderNode(node) {
  if (node === null || node === undefined || node === false || node === true) return null
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) {
    const out = []
    for (const item of node) {
      const rendered = renderNode(item)
      if (Array.isArray(rendered)) out.push(...rendered.flat(Infinity).filter((x) => x !== null))
      else if (rendered !== null) out.push(rendered)
    }
    return out
  }
  if (typeof node !== 'object') return null
  if (node.type === FRAGMENT) return renderNode(node.props.children)
  if (typeof node.type === 'function') return renderNode(node.type(node.props))
  let children = []
  for (const child of Array.isArray(node.props.children) ? node.props.children : [node.props.children]) {
    const rendered = renderNode(child)
    if (Array.isArray(rendered)) children.push(...rendered.flat(Infinity).filter((x) => x !== null))
    else if (rendered !== null) children.push(rendered)
  }
  return { tag: node.type, props: node.props, children }
}
function textOf(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(textOf).join('')
  return textOf(node.children || [])
}
function findAll(node, predicate, out = []) {
  if (node === null || node === undefined || typeof node === 'string') return out
  if (Array.isArray(node)) { for (const item of node) findAll(item, predicate, out); return out }
  if (predicate(node)) out.push(node)
  if (node.children) for (const child of node.children) findAll(child, predicate, out)
  return out
}
const hasClass = (node, name) => typeof node.props.className === 'string' && node.props.className.split(/\s+/).includes(name)

/* ───────── Загрузка фабрики из classic script в vm ───────── */
function loadFactory() {
  const sandbox = { console }
  vm.createContext(sandbox)
  assert.equal(typeof sandbox.document, 'undefined')
  assert.equal(typeof sandbox.window, 'undefined')
  vm.runInContext(SOURCE, sandbox, { filename: 'src/client/settings-form.js' })
  assert.equal(typeof sandbox.createOldUiSettingsFormPlugin, 'function')
  return sandbox.createOldUiSettingsFormPlugin
}

/* ───────── Мок Cordis ctx / configForms ───────── */
function clone(value) { return JSON.parse(JSON.stringify(value)) }
function makeValue(masterOverrides) {
  const value = clone(config.DEFAULTS)
  for (const [key, flag] of Object.entries(masterOverrides || {})) value[key] = flag
  return value
}
function makeSnapshot(overrides) {
  const value = overrides && overrides.value ? overrides.value : makeValue(overrides && overrides.masters)
  return {
    status: overrides && overrides.status ? overrides.status : 'ready',
    value,
    base: clone(value),
    user: {},
    revision: 3,
    writable: overrides && overrides.writable !== undefined ? overrides.writable : true,
  }
}
function applyPlugin(snapshot, options = {}) {
  const plugin = loadFactory()((name) => {
    assert.equal(name, 'react')
    return fakeReact
  })
  const effects = []
  const registrations = []
  const injectedKeys = []
  const getCalls = []
  const mutations = []
  const handle = {
    getSnapshot: () => snapshot,
    subscribe: () => () => {},
    mutate: async (ops, revision) => { mutations.push({ ops, revision }); return true },
  }
  const configForms = { get(id) { getCalls.push(id); return options.handleMissing ? undefined : handle } }
  const slots = {
    inject(name, callback) { injectedKeys.push(name); return callback() },
    register(regOptions, component) {
      let disposed = false
      const entry = { options: regOptions, component, isDisposed: () => disposed, dispose: () => { disposed = true } }
      registrations.push(entry)
      return entry.dispose
    },
  }
  const ctx = {
    get(name) {
      if (name === 'configForms') return options.serviceMissing ? undefined : configForms
      if (name === 'slots') return slots
      return undefined
    },
    effect(fn, label) { const cleanup = fn(); effects.push({ label, cleanup }); return cleanup },
  }
  const returned = plugin.apply(ctx)
  return { plugin, effects, registrations, injectedKeys, getCalls, mutations, entry: registrations[0], applyReturned: returned }
}
function renderEntry(entry, props) {
  const injected = entry.options.inject()
  const form = props.form !== undefined ? props.form : { state: makeSnapshot(), mutate: async () => true }
  return renderNode(entry.component({ view: 'page', form, ...injected, ...(props.extra || {}) }))
}
function tryRender(fn) {
  try { return { tree: fn(), error: null } } catch (error) { return { tree: null, error } }
}

/* ───────── Ожидаемые leaf-пути и типы из lib/config.js ───────── */
function leaves(object, prefix = []) {
  const out = []
  for (const [key, value] of Object.entries(object)) {
    const next = prefix.concat(key)
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) out.push(...leaves(value, next))
    else out.push({ path: next, key: next.join('.'), value })
  }
  return out
}
const LEAVES = leaves(config.defaultOptions)
const domIdFor = (path) => 'olu-fine-' + path.map((segment) => String(segment).replace(/[^A-Za-z0-9_-]/g, '_')).join('-')
const INTEGER_RULES = {
  'taskAgents.descriptionLimit': [3, 4000],
  'notifications.tray.maxFlashSeconds': [0, 86400],
  'notifications.tray.flashTimeout': [0, 60000],
  'notifications.tray.flashCount': [0, 100000],
  'notifications.tray.pollIntervalMs': [200, 5000],
  'notifications.tray.trayBlinkIntervalMs': [100, 5000],
  'notifications.tray.dotsStaleSeconds': [5, 3600],
  'notifications.notify.titleMaxChars': [1, 500],
  'notifications.notify.bodyMaxChars': [1, 2000],
  'notifications.desktop.titleMaxChars': [1, 500],
  'notifications.desktop.bodyMaxChars': [1, 2000],
  'waitForSubagent.maxWaitMs': [0, undefined],
  'waitForSubagent.pollIntervalMs': [10, 60000],
}
const NUMBER_KEYS = [
  'notifications.notify.titleCacheTtlMs', 'notifications.notify.approvalDelayMs', 'notifications.notify.questionDelayMs',
  'notifications.notify.idleGraceMs', 'notifications.notify.dedupeWindowMs', 'notifications.notify.logMaxBytes',
  'notifications.desktop.titleCacheTtlMs', 'notifications.desktop.approvalDelayMs', 'notifications.desktop.questionDelayMs',
  'notifications.desktop.idleGraceMs', 'notifications.desktop.dedupeWindowMs', 'notifications.desktop.logMaxBytes',
]
const ENUM_RULES = {
  'notifications.toastEngine': ['dsh-notify', 'dsh-desktop-notifications'],
  'notifications.notify.theme': ['auto', 'dark', 'light'],
}
const FIXED_KEYS = ['taskAgents.wait', 'taskAgents.waitSubagent', 'taskAgents.toolName']
const FIXED_BADGES = {
  'taskAgents.wait': 'Автоматически',
  'taskAgents.waitSubagent': 'Автоматически',
  'taskAgents.toolName': 'Фиксировано',
}

/* ═════════════════════════════ ТЕСТЫ ═════════════════════════════ */

test('classic script: синтаксис, одна top-level фабрика, без ESM/CJS и побочных эффектов', () => {
  assert.doesNotThrow(() => new vm.Script(SOURCE, { filename: 'settings-form.js' }))
  assert.match(SOURCE, /(?:^|\n)[ \t]*function[ \t]+createOldUiSettingsFormPlugin[ \t]*\([ \t]*require[ \t]*\)[ \t]*\{/)
  assert.ok(!/^[ \t]*(import|export)\b/m.test(SOURCE), 'no static import/export')
  assert.ok(!SOURCE.includes('module.exports'), 'no CommonJS export')
  const sandbox = { console }
  const before = Object.keys(sandbox).sort()
  vm.createContext(sandbox)
  const result = vm.runInContext(SOURCE, sandbox)
  assert.equal(result, undefined, 'top-level evaluation returns nothing')
  const added = Object.keys(sandbox).filter((key) => !before.includes(key)).sort()
  assert.deepEqual(added, ['createOldUiSettingsFormPlugin'], 'only one new global binding')
  const requested = []
  const plugin = sandbox.createOldUiSettingsFormPlugin((name) => { requested.push(name); return fakeReact })
  assert.deepEqual(requested, ['react'], 'require called inside factory with react only')
  assert.equal(plugin.name, 'opencode-old-ui-settings-form')
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'configForms']) // cross-realm array → host Array
  assert.equal(typeof plugin.apply, 'function')
  assert.deepEqual(Object.keys(plugin).sort(), ['apply', 'inject', 'name'])
})

test('apply(): row config registration, handle, scoped styles и освобождение через ctx.effect', () => {
  const snapshot = makeSnapshot()
  const h = applyPlugin(snapshot)
  assert.equal(h.plugin.name, PLUGIN_NAME)
  assert.deepEqual(h.getCalls, ['opencode-old-ui'])
  assert.deepEqual(h.injectedKeys, ['plugins.row.config'])
  assert.equal(h.registrations.length, 1)
  assert.equal(h.entry.options.name, 'plugins.row.config')
  assert.equal(h.entry.options.key, ROW_KEY)
  assert.equal(typeof h.entry.options.inject, 'function')
  assert.equal(h.entry.isDisposed(), false)
  const bridge = h.entry.options.inject().formBridge
  assert.equal(typeof bridge.getHandle, 'function')
  assert.equal(bridge.getHandle().getSnapshot(), snapshot)
  assert.equal(h.effects.length, 2)
  assert.ok(h.effects[0].label.includes('scoped styles'))
  assert.ok(h.effects[1].label.includes('plugins.row.config'))
  for (let i = h.effects.length - 1; i >= 0; i -= 1) assert.doesNotThrow(() => h.effects[i].cleanup())
  assert.equal(h.entry.isDisposed(), true)
  assert.equal(bridge.getHandle(), null)
  assert.equal(h.mutations.length, 0, 'apply/render never mutate on their own')
})

test('покрытие: все leaf-пути фактического defaultOptions отрисованы с верным контролом', () => {
  assert.equal(LEAVES.length, 78, 'config.js currently exposes 78 fine leaves')
  const snapshot = makeSnapshot()
  const h = applyPlugin(snapshot)
  const tree = renderEntry(h.entry, { form: { state: snapshot, mutate: async () => true } })
  assert.equal(tree.props['data-dsh-old-ui-settings'], 'page')
  const fields = findAll(tree, (n) => n.tag === 'div' && hasClass(n, 'olu-field'))
  assert.equal(fields.length, LEAVES.length)
  const expectedIds = LEAVES.map((leaf) => domIdFor(leaf.path)).sort()
  const actualIds = []
  for (const field of fields) {
    const controls = findAll(field, (n) => ['input', 'select', 'textarea', 'code'].includes(n.tag) && typeof n.props.id === 'string' && n.props.id !== '')
    assert.equal(controls.length, 1, 'one control per fine field: ' + field.props['data-kind'])
    actualIds.push(controls[0].props.id)
  }
  assert.deepEqual(actualIds.slice().sort(), expectedIds, 'metadata covers exactly every leaf in config.defaultOptions')

  const leafByKey = new Map(LEAVES.map((leaf) => [leaf.key, leaf]))
  const seenKinds = {}
  let disabledCount = 0
  for (const field of fields) {
    const control = findAll(field, (n) => ['input', 'select', 'textarea', 'code'].includes(n.tag) && typeof n.props.id === 'string' && n.props.id !== '')[0]
    const leaf = LEAVES.find((item) => domIdFor(item.path) === control.props.id)
    assert.ok(leaf, 'control id maps to a real leaf: ' + control.props.id)
    assert.ok(leafByKey.has(leaf.key))
    const actualKind = field.props['data-kind']
    seenKinds[actualKind] = (seenKinds[actualKind] || 0) + 1
    const labels = findAll(field, (n) => n.tag === 'label' && hasClass(n, 'olu-field-label'))
    const hints = findAll(field, (n) => n.tag === 'p' && hasClass(n, 'olu-field-hint'))
    assert.equal(labels.length, 1, 'label for ' + leaf.key)
    assert.equal(hints.length, 1, 'hint for ' + leaf.key)
    assert.equal(labels[0].props.htmlFor, control.props.id, 'label htmlFor linked to control id: ' + leaf.key)
    const labelText = textOf(labels[0]).trim()
    const hintText = textOf(hints[0]).trim()
    assert.ok(labelText.length >= 3, 'human label present: ' + leaf.key)
    assert.match(labelText + ' ' + hintText, /[А-Яа-яЁё]/, 'Russian label/hint: ' + leaf.key)
    assert.ok(hintText.length >= 12, 'hint explains the field: ' + leaf.key)
    const describedBy = String(control.props['aria-describedby'] || '')
    assert.ok(describedBy.includes(hints[0].props.id), 'control aria-describedby includes hint: ' + leaf.key)
    const fixed = FIXED_KEYS.includes(leaf.key)
    assert.equal(field.props['data-fixed'] === 'true', fixed, leaf.key + ' fixed flag')
    if (control.props.disabled === true) disabledCount += 1

    if (typeof leaf.value === 'boolean') {
      assert.equal(actualKind, 'boolean', leaf.key)
      assert.equal(control.tag, 'input', leaf.key)
      assert.equal(control.props.type, 'checkbox', leaf.key)
      assert.equal(control.props.role, 'switch', leaf.key)
      assert.equal(control.props.checked, leaf.value, leaf.key + ' reflects snapshot value')
      assert.equal(control.props.disabled, fixed, leaf.key + ' disabled only when fixed (writable snapshot)')
      if (fixed) {
        assert.equal(field.props['data-disabled'], 'true')
        assert.ok(hintText.includes('Ожидание субагента') && hintText.includes('единый'), leaf.key + ' hint names master wait + unified adapter')
        assert.ok(findAll(field, (n) => hasClass(n, 'olu-fixed-badge') && textOf(n) === FIXED_BADGES[leaf.key]).length === 1, leaf.key + ' fixed badge')
        assert.ok(!('onChange' in control.props) || typeof control.props.onChange === 'function')
      }
    } else if (typeof leaf.value === 'number') {
      assert.equal(control.tag, 'input', leaf.key)
      assert.equal(control.props.type, 'number', leaf.key)
      assert.equal(control.props.value, String(leaf.value), leaf.key + ' starts from schema default')
      assert.equal(control.props.disabled, false)
      if (Object.hasOwn(INTEGER_RULES, leaf.key)) {
        assert.equal(actualKind, 'integer', leaf.key)
        assert.equal(control.props.step, 1, leaf.key + ' integer step')
        assert.equal(control.props.min, INTEGER_RULES[leaf.key][0], leaf.key + ' min')
        assert.equal(control.props.max, INTEGER_RULES[leaf.key][1], leaf.key + ' max')
      } else {
        assert.ok(NUMBER_KEYS.includes(leaf.key), 'new numeric leaf must be classified in test: ' + leaf.key)
        assert.equal(actualKind, 'number', leaf.key)
        assert.equal(control.props.step, 'any', leaf.key + ' decimal step')
        assert.equal(control.props.min, 0, leaf.key + ' min from config.js')
        assert.equal(control.props.max, undefined, leaf.key + ' no max in schema')
      }
    } else if (typeof leaf.value === 'string') {
      if (Object.hasOwn(ENUM_RULES, leaf.key)) {
        assert.equal(actualKind, 'enum', leaf.key)
        assert.equal(control.tag, 'select', leaf.key)
        assert.equal(control.props.value, leaf.value, leaf.key + ' default option')
        const optionNodes = findAll(control, (n) => n.tag === 'option')
        assert.deepEqual(optionNodes.map((o) => o.props.value), ENUM_RULES[leaf.key], leaf.key + ' allowed options')
        assert.ok(optionNodes.every((o) => /[А-Яа-яЁё]/.test(textOf(o))), leaf.key + ' options have Russian labels')
      } else if (fixed) {
        assert.equal(leaf.key, 'taskAgents.toolName')
        assert.equal(actualKind, 'string', leaf.key)
        assert.equal(control.tag, 'input', leaf.key)
        assert.equal(control.props.type, 'text', leaf.key)
        assert.equal(control.props.value, 'task', leaf.key + ' always displays canonical task')
        assert.equal(control.props.disabled, true, leaf.key + ' disabled')
        assert.equal(control.props.readOnly, true, leaf.key + ' readOnly')
        assert.equal(field.props['data-disabled'], 'true')
        assert.equal(hintText, 'Фиксировано: task — inline-карточки привязаны к имени инструмента; выбор имени недоступен.')
        assert.ok(hintText.includes('Фиксировано: task') && hintText.includes('inline-карточки') && hintText.includes('недоступен'))
        assert.equal(findAll(field, (n) => hasClass(n, 'olu-fixed-badge') && textOf(n) === 'Фиксировано').length, 1, leaf.key + ' fixed badge')
        assert.ok(findAll(field, (n) => hasClass(n, 'olu-dirty-mark')).length === 0)
      } else {
        assert.equal(actualKind, 'string', leaf.key)
        assert.equal(control.tag, 'input', leaf.key)
        assert.equal(control.props.type, 'text', leaf.key)
        assert.equal(control.props.value, leaf.value, leaf.key + ' initial raw value')
        assert.equal(control.props.disabled, false)
        assert.equal(control.props.readOnly, undefined)
        assert.equal(findAll(field, (n) => hasClass(n, 'olu-fixed-badge')).length, 0)
        if (leaf.key === 'agentDelegate.toolName') {
          assert.equal(leaf.value, 'delegate_agent')
          assert.equal(actualKind, 'string', 'agentDelegate.toolName must remain an ordinary editable text input')
        }
      }
    } else if (Array.isArray(leaf.value)) {
      assert.equal(actualKind, 'string-list', leaf.key)
      assert.equal(control.tag, 'textarea', leaf.key)
      assert.equal(control.props.value, leaf.value.join('\n'), leaf.key + ' one item per line')
      assert.equal(control.props.disabled, false)
      if (leaf.key === 'taskAgents.agentsDirs') assert.equal(control.props.rows, 3)
      if (leaf.key === 'waitForSubagent.tools') assert.equal(control.props.rows, 4)
    } else {
      assert.fail('unexpected leaf type in config.js: ' + leaf.key)
    }
  }
  assert.deepEqual(seenKinds, { boolean: 41, enum: 2, string: 8, integer: 13, number: 12, 'string-list': 2 })
  assert.equal(disabledCount, 3, 'exactly three fixed disabled fine controls: wait, waitSubagent, taskAgents.toolName')
  assert.equal(FIXED_KEYS.length, 3)
  assert.equal(LEAVES.length - disabledCount, 75, 'editable fine fields: 78 leaves minus 3 fixed')
})

test('taskAgents.toolName зафиксирован как task: disabled/read-only, всегда task, не попадает в черновик; agentDelegate.toolName редактируем', () => {
  // Даже если в сохранённом снимке осталось иное (старое/ручное) значение, форма
  // показывает каноническое task и не даёт его изменить.
  const snapshot = makeSnapshot()
  snapshot.value.options.taskAgents.toolName = 'legacy_task_name'
  snapshot.value.options.agentDelegate.toolName = 'my_delegate'
  const h = applyPlugin(snapshot)
  const tree = renderEntry(h.entry, { form: { state: snapshot, mutate: async () => true } })
  const fields = findAll(tree, (n) => n.tag === 'div' && hasClass(n, 'olu-field'))
  assert.equal(fields.length, 78)
  const fixedFields = fields.filter((f) => f.props['data-fixed'] === 'true')
  assert.deepEqual(fixedFields.map((f) => findAll(f, (n) => ['input', 'select', 'textarea', 'code'].includes(n.tag) && typeof n.props.id === 'string' && n.props.id.startsWith('olu-fine-'))[0].props.id), [
    'olu-fine-taskAgents-toolName', 'olu-fine-taskAgents-wait', 'olu-fine-taskAgents-waitSubagent',
  ])
  assert.equal(fields.filter((f) => f.props['data-disabled'] === 'true').length, 3)

  const toolField = fixedFields[0]
  const toolInput = findAll(toolField, (n) => n.tag === 'input')[0]
  assert.equal(toolInput.props.value, 'task', 'canonical task shown instead of stale snapshot value')
  assert.equal(toolInput.props.disabled, true)
  assert.equal(toolInput.props.readOnly, true)
  assert.equal(toolInput.props['aria-invalid'], undefined)
  assert.equal(findAll(toolField, (n) => hasClass(n, 'olu-fixed-badge') && textOf(n) === 'Фиксировано').length, 1)
  const toolHint = textOf(findAll(toolField, (n) => hasClass(n, 'olu-field-hint'))[0])
  assert.equal(toolHint, 'Фиксировано: task — inline-карточки привязаны к имени инструмента; выбор имени недоступен.')
  assert.ok(!textOf(tree).includes('legacy_task_name'), 'stale snapshot value is not shown as editable or in summaries')
  const taskGroup = findAll(tree, (n) => n.tag === 'details' && n.props['data-group'] === 'taskAgents')[0]
  assert.ok(textOf(taskGroup.children[0]).includes('инструмент task'))
  assert.ok(textOf(taskGroup.children[0]).includes('5 параметров'))

  const delegateField = fields.find((f) => findAll(f, (n) => n.props.id === 'olu-fine-agentDelegate-toolName').length === 1)
  const delegateInput = findAll(delegateField, (n) => n.tag === 'input')[0]
  assert.equal(delegateField.props['data-fixed'], undefined)
  assert.equal(delegateField.props['data-disabled'], 'false')
  assert.equal(delegateInput.props.value, 'my_delegate', 'agentDelegate.toolName reflects snapshot and stays editable')
  assert.equal(delegateInput.props.disabled, false)
  assert.equal(delegateInput.props.readOnly, undefined)
  assert.equal(findAll(delegateField, (n) => hasClass(n, 'olu-fixed-badge')).length, 0)

  // Защита от случайно оставшейся правки фиксированного поля: в изменения она не попадает.
  assert.match(SOURCE, /if \(field\.fixed === true\) continue/)
  assert.match(SOURCE, /if \(!canWrite \|\| fineSavingRef\.current \|\| field\.fixed === true\) return/)
})

test('8 мастер-тумблеров: порядок config.MASTER_KEYS, все ON, role=switch, доступные подписи', () => {
  const snapshot = makeSnapshot()
  const tree = renderEntry(applyPlugin(snapshot).entry, { form: { state: snapshot, mutate: async () => true } })
  const masters = findAll(tree, (n) => n.tag === 'label' && hasClass(n, 'olu-master'))
  assert.equal(masters.length, 8)
  assert.deepEqual(masters.map((m) => m.props['data-master']), [...config.MASTER_KEYS])
  assert.deepEqual(masters.map((m) => m.props['data-checked']), new Array(8).fill('true'))
  assert.deepEqual(Object.values(config.MASTER_DEFAULTS), new Array(8).fill(true))
  for (let index = 0; index < masters.length; index += 1) {
    const key = config.MASTER_KEYS[index]
    const master = masters[index]
    assert.equal(master.props.htmlFor, 'olu-master-' + key)
    const input = findAll(master, (n) => n.tag === 'input')[0]
    assert.equal(input.props.id, 'olu-master-' + key)
    assert.equal(input.props.type, 'checkbox')
    assert.equal(input.props.role, 'switch')
    assert.equal(input.props.checked, true)
    assert.equal(input.props['aria-checked'], 'true')
    assert.equal(input.props.disabled, false)
    assert.equal(typeof input.props.onChange, 'function')
    const title = findAll(master, (n) => hasClass(n, 'olu-master-title'))[0]
    const desc = findAll(master, (n) => hasClass(n, 'olu-master-desc'))[0]
    assert.ok(textOf(title).trim().length >= 5 && /[А-Яа-яЁё]/.test(textOf(title)), key + ' Russian title')
    assert.ok(textOf(desc).trim().length >= 20 && /[А-Яа-яЁё]/.test(textOf(desc)), key + ' Russian description')
  }
  const rootText = textOf(tree)
  assert.ok(rootText.includes('OpenCode Old UI'))
  assert.ok(rootText.includes('Ядро всегда включено'))
  assert.ok(rootText.includes('классический сайдбар и тема'))
})

test('структура: 4 свёрнутые группы, вложенные подгруппы уведомлений, счётчики и подвал', () => {
  const snapshot = makeSnapshot()
  const tree = renderEntry(applyPlugin(snapshot).entry, { form: { state: snapshot, mutate: async () => true } })
  const groups = findAll(tree, (n) => n.tag === 'details' && hasClass(n, 'olu-group'))
  assert.equal(groups.length, 4)
  assert.deepEqual(groups.map((g) => g.props['data-group']), ['taskAgents', 'notifications', 'waitForSubagent', 'agentDelegate'])
  assert.ok(groups.every((g) => g.props.open === undefined), 'top groups collapsed by default (no open attr)')
  assert.deepEqual(groups.map((g) => textOf(g.children[0]).match(/\d+ параметр(?:а|ов)?/)[0]), ['5 параметров', '68 параметров', '4 параметра', '1 параметр'])
  assert.ok(groups.every((g) => g.children[0].tag === 'summary'), 'native keyboard-accessible summary')
  const subgroups = findAll(groups[1], (n) => n.tag === 'details' && hasClass(n, 'olu-subgroup'))
  assert.equal(subgroups.length, 4)
  assert.ok(subgroups.every((g) => g.props.open === undefined), 'notification subgroups collapsed by default')
  assert.deepEqual(subgroups.map((g) => [g.props['data-group'], textOf(g.children[0]).match(/\d+ параметр(?:а|ов)?/)[0]]), [
    ['notifications.general', '2 параметра'], ['notifications.tray', '15 параметров'], ['notifications.notify', '26 параметров'], ['notifications.desktop', '25 параметров'],
  ])
  assert.deepEqual(subgroups.map((g) => g.props['data-engine']), [undefined, undefined, 'dsh-notify', 'dsh-desktop-notifications'])
  assert.ok(textOf(subgroups[0].children[0]).includes('Общие'))
  assert.ok(textOf(subgroups[1].children[0]).includes('Мигание трея'))
  assert.ok(textOf(subgroups[2].children[0]).includes('Тосты dsh-notify'))
  assert.ok(textOf(subgroups[3].children[0]).includes('Тосты desktop-notifications'))
  assert.match(textOf(subgroups[0].children[0]), /dsh-notify/)
  const footer = findAll(tree, (n) => n.tag === 'div' && hasClass(n, 'olu-footer'))[0]
  assert.ok(textOf(footer).includes('Нет несохранённых изменений'))
  const buttons = findAll(tree, (n) => n.tag === 'button')
  assert.equal(buttons.length, 2)
  assert.deepEqual(buttons.map((b) => b.props.type), ['button', 'button'])
  assert.deepEqual(buttons.map((b) => textOf(b)), ['Сбросить', 'Сохранить'])
  assert.equal(buttons[0].props.disabled, true)
  assert.equal(buttons[1].props.disabled, true)
  assert.equal(findAll(tree, (n) => n.tag === 'form').length, 0, 'no nested form elements')
})

test('views: summary компактен и считает включённые мастера; loading/unavailable безопасны', () => {
  const full = makeSnapshot()
  const hReady = applyPlugin(full)
  const summary = renderNode(hReady.entry.component({ view: 'summary', form: { state: full, mutate: async () => true }, ...hReady.entry.options.inject() }))
  assert.equal(summary.tag, 'span')
  assert.ok(hasClass(summary, 'olu-summary'))
  assert.equal(summary.props['data-dsh-old-ui-settings'], 'summary')
  assert.equal(textOf(summary), 'OpenCode Old UI · включено 8 из 8 функций')
  assert.equal(findAll(summary, (n) => ['input', 'details', 'button', 'select'].includes(n.tag)).length, 0, 'summary has no controls')

  const partial = makeSnapshot({ masters: { taskAgents: false, compactButton: false, messageRewind: false } })
  const hPartial = applyPlugin(partial)
  const summaryPartial = renderNode(hPartial.entry.component({ view: 'summary', form: { state: partial, mutate: async () => true }, ...hPartial.entry.options.inject() }))
  assert.equal(textOf(summaryPartial), 'OpenCode Old UI · включено 5 из 8 функций')

  const loading = makeSnapshot({ status: 'loading', value: undefined, writable: false })
  loading.status = 'loading'; loading.value = undefined
  const hLoading = applyPlugin(loading)
  const loadingTree = renderNode(hLoading.entry.component({ view: 'page', form: { state: loading, mutate: async () => true }, ...hLoading.entry.options.inject() }))
  assert.equal(loadingTree.props['data-dsh-old-ui-settings'], 'loading')
  assert.equal(findAll(loadingTree, (n) => hasClass(n, 'olu-skeleton')).length >= 6, true)
  const status = findAll(loadingTree, (n) => n.props.role === 'status')[0]
  assert.ok(status)
  assert.ok(textOf(findAll(loadingTree, (n) => hasClass(n, 'olu-sr'))[0]).includes('Загружаем настройки'))
  assert.equal(findAll(loadingTree, (n) => ['input', 'select', 'textarea', 'button'].includes(n.tag)).length, 0)
  const loadingSummary = renderNode(hLoading.entry.component({ view: 'summary', form: { state: loading, mutate: async () => true }, ...hLoading.entry.options.inject() }))
  assert.equal(textOf(loadingSummary), 'OpenCode Old UI · настройки плагина')

  const unavailable = { status: 'unavailable', value: undefined, base: undefined, user: undefined, revision: undefined, writable: false }
  const hUnavailable = applyPlugin(unavailable)
  const unavailableTree = renderNode(hUnavailable.entry.component({ view: 'page', form: { state: unavailable, mutate: async () => true }, ...hUnavailable.entry.options.inject() }))
  assert.equal(unavailableTree.props['data-dsh-old-ui-settings'], 'unavailable')
  assert.ok(textOf(unavailableTree).includes('Настройки недоступны'))
  assert.ok(textOf(unavailableTree).includes('opencode-old-ui'))
  assert.equal(findAll(unavailableTree, (n) => ['input', 'select', 'textarea', 'button'].includes(n.tag)).length, 0)
})

test('fallback на props.form без configForms handle; writable=false — только чтение', () => {
  const snapshot = makeSnapshot()
  const h = applyPlugin(undefined, { handleMissing: true })
  assert.equal(h.entry.options.inject().formBridge.getHandle(), null)
  const tree = renderEntry(h.entry, { form: { state: snapshot, mutate: async () => true } })
  assert.equal(tree.props['data-dsh-old-ui-settings'], 'page')
  assert.equal(findAll(tree, (n) => n.tag === 'label' && hasClass(n, 'olu-master')).length, 8)
  assert.equal(findAll(tree, (n) => n.tag === 'div' && hasClass(n, 'olu-field')).length, 78)
  assert.equal(findAll(tree, (n) => hasClass(n, 'olu-notice') && n.props['data-kind'] === 'warning').length, 0)

  const readonly = makeSnapshot({ writable: false })
  const hRo = applyPlugin(readonly)
  const roTree = renderEntry(hRo.entry, { form: { state: readonly, mutate: async () => true } })
  const warning = findAll(roTree, (n) => hasClass(n, 'olu-notice') && n.props['data-kind'] === 'warning')
  assert.equal(warning.length, 1)
  assert.ok(textOf(warning[0]).includes('Только чтение'))
  const masterInputs = findAll(roTree, (n) => n.tag === 'input' && typeof n.props.id === 'string' && n.props.id.startsWith('olu-master-'))
  assert.equal(masterInputs.length, 8)
  assert.ok(masterInputs.every((i) => i.props.disabled === true))
  const fineControls = findAll(roTree, (n) => ['input', 'select', 'textarea'].includes(n.tag) && typeof n.props.id === 'string' && n.props.id.startsWith('olu-fine-'))
  assert.equal(fineControls.length, 78)
  assert.ok(fineControls.every((i) => i.props.disabled === true))
  const buttons = findAll(roTree, (n) => n.tag === 'button')
  assert.ok(buttons.every((b) => b.props.disabled === true))
})

test('отсутствующий options не роняет страницу: мастера доступны, тонкие настройки — понятное предупреждение', () => {
  const value = makeValue({ rightbarPin: false })
  delete value.options
  const snapshot = makeSnapshot({ value })
  const h = applyPlugin(snapshot)
  const tree = renderEntry(h.entry, { form: { state: snapshot, mutate: async () => true } })
  assert.equal(tree.props['data-dsh-old-ui-settings'], 'page')
  const masters = findAll(tree, (n) => n.tag === 'label' && hasClass(n, 'olu-master'))
  assert.equal(masters.length, 8)
  assert.equal(masters.find((m) => m.props['data-master'] === 'rightbarPin').props['data-checked'], 'false')
  assert.equal(findAll(tree, (n) => n.tag === 'div' && hasClass(n, 'olu-field')).length, 0)
  const warning = findAll(tree, (n) => hasClass(n, 'olu-notice') && n.props['data-kind'] === 'warning')
  assert.equal(warning.length, 1)
  assert.ok(textOf(warning[0]).includes('Тонкие настройки отсутствуют'))
  assert.equal(findAll(tree, (n) => n.tag === 'button').length, 0)
})
