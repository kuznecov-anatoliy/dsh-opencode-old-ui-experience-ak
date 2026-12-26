#!/usr/bin/env node
/**
 * Behavioral checks for the task-agents delegate_agent patch in the built bundle.
 * Exercises the actual Card component logic (VM + fake React), not just string matching.
 *
 * Run:
 *   node --test --test-concurrency=1 tests/client-task-agents.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(HERE, '..')
const BUNDLE_PATH = process.env.CLIENT_BUNDLE
  ? path.resolve(process.cwd(), process.env.CLIENT_BUNDLE)
  : path.join(REPO_ROOT, 'lib', 'client.js')
const PACKAGE_ID = 'dsh-opencode-old-ui-experience-ak'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitFor(predicate, label, { timeout = 2500, settle = 10 } = {}) {
  const started = Date.now()
  while (true) {
    let ok = false
    try { ok = Boolean(predicate()) } catch { ok = false }
    if (ok) {
      if (settle > 0) await sleep(settle)
      if (predicate()) return
    }
    if (Date.now() - started > timeout) throw new Error('timeout waiting for: ' + label)
    await sleep(5)
  }
}

function makeReact() {
  let hooks = []
  let cursor = 0
  let pendingEffects = []
  const React = {
    createElement(type, props, ...children) {
      const flat = []
      const push = (v) => {
        if (Array.isArray(v)) { for (const x of v) push(x); return }
        if (v === null || v === undefined || v === false || v === true) return
        flat.push(v)
      }
      push(children)
      return { type, props: props || {}, children: flat }
    },
    Fragment: 'Fragment',
    useState(initial) {
      const i = cursor++
      if (!(i in hooks)) hooks[i] = { v: typeof initial === 'function' ? initial() : initial }
      const set = (next) => { hooks[i].v = typeof next === 'function' ? next(hooks[i].v) : next }
      return [hooks[i].v, set]
    },
    useRef(initial) {
      const i = cursor++
      if (!(i in hooks)) hooks[i] = { v: { current: initial } }
      return hooks[i].v
    },
    useEffect(fn) {
      const i = cursor++
      if (!(i in hooks)) { hooks[i] = { mounted: true }; pendingEffects.push(fn) }
    },
    useMemo(fn) { const i = cursor++; if (!(i in hooks)) hooks[i] = { v: fn() }; return hooks[i].v },
    useCallback(fn) { const i = cursor++; if (!(i in hooks)) hooks[i] = { v: fn }; return hooks[i].v },
    useSyncExternalStore(subscribe, getSnapshot) {
      const i = cursor++
      if (!hooks[i]) {
        hooks[i] = { sub: subscribe, snap: getSnapshot() }
        try { subscribe(() => { hooks[i].snap = getSnapshot() }) } catch {}
      }
      hooks[i].snap = getSnapshot()
      return hooks[i].snap
    },
  }
  function render(fn) {
    cursor = 0
    pendingEffects = []
    const tree = fn()
    for (const ef of pendingEffects) { try { ef() } catch {} }
    return tree
  }
  return { React, render }
}

async function loadBundle() {
  const code = await readFile(BUNDLE_PATH, 'utf8')
  const registrations = []
  const windowObject = { __ModuleLoader__: { load(registration) { registrations.push(registration) } } }
  const styleEls = []
  const document = {
    documentElement: { lang: 'en' },
    head: { append(el) { styleEls.push(el) }, removeChild() {} },
    createElement(tag) { return { tagName: tag, dataset: {}, textContent: '', remove() {} } },
  }
  const sandbox = {
    window: windowObject,
    document,
    console: { log() {}, warn() {}, error() {} },
    fetch: async () => ({ ok: true, status: 200, async json() { return {} } }),
    setTimeout, clearTimeout, setInterval, clearInterval,
  }
  vm.createContext(sandbox)
  new vm.Script(code, { filename: 'lib-client-under-test.js' }).runInContext(sandbox)
  const reg = registrations.find(r => r?.id === PACKAGE_ID)
  assert.ok(reg, 'root registration present')
  return { code, reg }
}

async function collectToolViews(rootPlugin, React, sessionsSnapshot) {
  const toolviews = []
  const refs = {}
  for (const key of ['taskAgents','rightbarPin','compactButton','notifications','waitForSubagent','agentDelegate','fileDrag','messageRewind']) {
    let v = key === 'taskAgents' // only taskAgents ON to keep test focused
    const listeners = new Set()
    refs[key] = { get: () => v, getSnapshot: () => v, subscribe: (l) => { listeners.add(l); return () => listeners.delete(l) } }
  }
  // options ref
  const optVal = {}
  const optListeners = new Set()
  refs.options = { get: () => optVal, getSnapshot: () => optVal, subscribe: (l) => { optListeners.add(l); return () => optListeners.delete(l) } }

  const sessions = {
    list: {
      getSnapshot: () => sessionsSnapshot,
      subscribe: () => () => {},
    },
  }

  const nestedCtxBase = () => ({
    slots: {
      register(def, component) {
        // task-agents calls register({name, key, priority, locale}, Card)
        const d = def && typeof def === 'object' ? { ...def } : {}
        if (component) d.component = component
        // slot may be on def.name or implied
        if (d.name === 'tool.call.toolview' || d.slot === 'tool.call.toolview') toolviews.push(d)
        return () => {}
      },
      inject(_slot, factory) {
        try {
          const def = factory()
          // factory may have already registered via ctx.slots.register; ignore return
          if (def && def.key && !toolviews.find(t => t.key === def.key && t.component === def.component)) {
            // some inject styles return def
          }
        } catch {}
        return () => {}
      },
    },
    locale: {
      register() { return () => {} },
      bind(_ns) { return (k) => k },
    },
    i18n: { provide() { return { t: (k) => k } } },
    sessions,
    uiWorkspace: { openSession() {} },
    effect(fn) { try { const c = fn(); return () => { if (typeof c === 'function') c() } } catch { return () => {} } },
    plugin() { return { dispose() {} } },
  })

  const ctx = {
    slots: { register() {} },
    i18n: { provide() { return { t: (k) => k } } },
    sessions,
    uiWorkspace: { openSession() {} },
    config: () => refs,
    plugin(pluginObj, _config) {
      // Mount the child plugin so we can observe its slot registrations.
      const nestedCtx = nestedCtxBase()
      try {
        if (pluginObj && typeof pluginObj.apply === 'function') {
          pluginObj.apply(nestedCtx, _config || {})
        }
      } catch {
        // ignore: some plugins may need services we don't provide
      }
      return { dispose() { return Promise.resolve() } }
    },
    effect(fn) {
      try { const cleanup = fn(); return () => { if (typeof cleanup === 'function') cleanup() } } catch { return () => {} }
    },
  }

  rootPlugin.apply(ctx, refs)
  await waitFor(() => toolviews.length > 0, 'task-agents toolviews mounted')
  return toolviews
}

function walk(node, fn) {
  if (node === null || node === undefined || typeof node === 'boolean') return
  if (typeof node === 'string' || typeof node === 'number') { fn(node, null); return }
  if (Array.isArray(node)) { for (const n of node) walk(n, fn); return }
  if (typeof node === 'object') {
    fn(node, node)
    for (const c of (node.children || [])) walk(c, fn)
  }
}

function allTexts(node) {
  const out = []
  walk(node, (n) => { if (typeof n === 'string' || typeof n === 'number') out.push(String(n)) })
  return out
}

function findByClass(node, cls) {
  let found = null
  walk(node, (n, obj) => {
    if (found || !obj || typeof obj !== 'object') return
    const cn = obj.props?.className
    if (typeof cn === 'string' && cn.split(/\s+/).includes(cls)) found = obj
  })
  return found
}

function hasClass(node, cls) {
  return Boolean(findByClass(node, cls))
}

function rootClass(node) {
  return (node && node.props && node.props.className) || ''
}

function getCard(toolviews, key) {
  const tv = toolviews.find(t => t.key === key)
  assert.ok(tv, 'toolview registered for ' + key)
  assert.equal(typeof tv.component, 'function')
  return tv
}

function renderCard(tv, ReactEnv, props) {
  return ReactEnv.render(() => tv.component(props))
}

function baseSessions() {
  return { projectionsBySession: {}, byId: {} }
}

const NOW = 1_700_000_000_000

function makeArgs(obj) {
  return {
    ...obj,
    text(key) { const v = obj[key]; return typeof v === 'string' ? v : undefined },
  }
}


async function setup(sessionsSnapshot = baseSessions()) {
  const { reg } = await loadBundle()
  const env = makeReact()
  const rootPlugin = reg.factory((name) => { if (name === 'react') return env.React; throw new Error('unexpected require ' + name) })
  const toolviews = await collectToolViews(rootPlugin, env.React, sessionsSnapshot)
  return { env, toolviews, rootPlugin }
}

test('built bundle registers delegate_agent toolview and keeps existing keys', async () => {
  const { toolviews } = await setup()
  const keys = toolviews.map(t => t.key)
  for (const k of ['task','subagent','subagent_fork','send_message','delegate_agent']) {
    assert.ok(keys.includes(k), 'missing key ' + k + '; got ' + JSON.stringify(keys))
  }
  const task = getCard(toolviews, 'task')
  const del = getCard(toolviews, 'delegate_agent')
  assert.equal(task.component, del.component, 'delegate_agent should reuse the same Card component')
})

test('delegate_agent reads args.agent as preset (not General)', async () => {
  const { toolviews } = await setup()
  const tv = getCard(toolviews, 'delegate_agent')
  const env = makeReact()
  const tree = renderCard(tv, env, {
    toolName: 'delegate_agent',
    sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 500, content: 'ok', args: makeArgs({ agent: 'metabrain-2', description: 'Do thing', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }),
    t: (k) => k,
    useTheme: () => (_sel) => 'dark',
  })
  const agentLabel = findByClass(tree, 'dsc-name')
  assert.ok(agentLabel, 'agent label rendered')
  const texts = allTexts(agentLabel)
  assert.ok(texts.includes('metabrain-2'), 'agent type should be metabrain-2, got: ' + JSON.stringify(texts))
  assert.ok(!texts.includes('General'), 'should not fall back to General')
})

test('delegate_agent falls back to meta.agent when args.agent missing', async () => {
  const { toolviews } = await setup()
  const tv = getCard(toolviews, 'delegate_agent')
  const env = makeReact()
  const tree = renderCard(tv, env, {
    toolName: 'delegate_agent',
    sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 500, content: 'ok', meta: { agent: 'skeptic' }, args: makeArgs({ description: 'Do thing', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }),
    t: (k) => k,
    useTheme: () => (_sel) => 'dark',
  })
  const texts = allTexts(findByClass(tree, 'dsc-name'))
  assert.ok(texts.includes('skeptic'), 'agent type should come from meta.agent, got: ' + JSON.stringify(texts))
})

test('send_message keeps using args.agent as target (not preset label)', async () => {
  const { toolviews } = await setup()
  const tv = getCard(toolviews, 'send_message')
  const env = makeReact()
  const tree = renderCard(tv, env, {
    toolName: 'send_message',
    sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 100, content: 'ok', args: makeArgs({ agent: 'child-1', message: 'ping' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }),
    t: (k) => k,
    useTheme: () => (_sel) => 'dark',
  })
  const texts = allTexts(findByClass(tree, 'dsc-name'))
  assert.ok(texts.includes('child-1'), 'send_message should show target agent, got: ' + JSON.stringify(texts))
  assert.ok(!texts.includes('General'), 'should not fall back to General for a named ping target')
})

test('running delegate_agent shows running and then done when child stops', async () => {
  const sessions = baseSessions()
  sessions.projectionsBySession['s1'] = { values: { subagentCatalog: [{ name: 'worker-1', id: 'child-s', createdAt: NOW - 1000 }] } }
  sessions.byId['child-s'] = { id: 'child-s', running: true, projectionValues: { subagentTiming: { active: { since: NOW - 500 }, settledMs: 0, lastTurnCompleted: null } } }
  const { toolviews } = await setup(sessions)
  const tv = getCard(toolviews, 'delegate_agent')

  const env1 = makeReact()
  const tree1 = renderCard(tv, env1, {
    toolName: 'delegate_agent', sessionId: 's1',
    block: { kind: 'tool-call', time: NOW - 100, args: makeArgs({ agent: 'general', name: 'worker-1', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
  })
  assert.ok(rootClass(tree1).includes('dsc-running'), 'should be running, got class: ' + rootClass(tree1))
  assert.ok(hasClass(tree1, 'dsc-spin'), 'running should show spinner')
  assert.ok(!rootClass(tree1).includes('dsc-failed'))

  // child finished
  sessions.byId['child-s'] = { id: 'child-s', running: false, projectionValues: { subagentTiming: { active: undefined, settledMs: 1200, lastTurnCompleted: true } } }
  const env2 = makeReact()
  const tree2 = renderCard(tv, env2, {
    toolName: 'delegate_agent', sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 100, content: 'ok', args: makeArgs({ agent: 'general', name: 'worker-1', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
  })
  assert.ok(rootClass(tree2).includes('dsc-done'), 'should be done, got class: ' + rootClass(tree2))
  assert.ok(!rootClass(tree2).includes('dsc-failed'))
  assert.ok(!rootClass(tree2).includes('dsc-running'))
})

test('real launch error without observed child is failed', async () => {
  const { toolviews } = await setup()
  const tv = getCard(toolviews, 'delegate_agent')
  const env = makeReact()
  const tree = renderCard(tv, env, {
    toolName: 'delegate_agent', sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 50, isError: true, error: { message: 'Agent not found' }, content: 'Agent not found', args: makeArgs({ agent: 'nope', description: 'x', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
  })
  assert.ok(rootClass(tree).includes('dsc-failed'), 'launch error should be failed, got: ' + rootClass(tree))
  assert.ok(hasClass(tree, 'dsc-mark-failed'))
})

test('parent aborted (isError) but child is alive => NOT failed (running)', async () => {
  const sessions = baseSessions()
  sessions.projectionsBySession['s1'] = { values: { subagentCatalog: [{ name: 'worker-1', id: 'child-s', createdAt: NOW - 1000 }] } }
  sessions.byId['child-s'] = { id: 'child-s', running: true, projectionValues: { subagentTiming: { active: { since: NOW - 500 }, settledMs: 0, lastTurnCompleted: null } } }
  const { toolviews } = await setup(sessions)
  const tv = getCard(toolviews, 'delegate_agent')
  const env = makeReact()
  const tree = renderCard(tv, env, {
    toolName: 'delegate_agent', sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 100, isError: true, error: { message: 'aborted' }, content: 'aborted', args: makeArgs({ agent: 'general', name: 'worker-1', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
  })
  assert.ok(!rootClass(tree).includes('dsc-failed'), 'should NOT be failed when child is alive: ' + rootClass(tree))
  assert.ok(rootClass(tree).includes('dsc-running') || hasClass(tree, 'dsc-spin'), 'should still show running: ' + rootClass(tree))
})

test('after child ends following parent abort, not stuck running and not false failed', async () => {
  const sessions = baseSessions()
  sessions.projectionsBySession['s1'] = { values: { subagentCatalog: [{ name: 'worker-1', id: 'child-s', createdAt: NOW - 1000 }] } }
  sessions.byId['child-s'] = { id: 'child-s', running: false, projectionValues: { subagentTiming: { active: undefined, settledMs: 2000, lastTurnCompleted: true } } }
  const { toolviews } = await setup(sessions)
  const tv = getCard(toolviews, 'delegate_agent')
  const env = makeReact()
  const tree = renderCard(tv, env, {
    toolName: 'delegate_agent', sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 100, isError: true, error: { message: 'aborted' }, content: 'aborted', args: makeArgs({ agent: 'general', name: 'worker-1', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
  })
  assert.ok(!rootClass(tree).includes('dsc-failed'), 'parent abort must not mark observed finished child as failed: ' + rootClass(tree))
  assert.ok(!rootClass(tree).includes('dsc-running'), 'should not be stuck running: ' + rootClass(tree))
  assert.ok(rootClass(tree).includes('dsc-done') || rootClass(tree).includes('dsc-stopped'), 'should show terminal lifecycle state: ' + rootClass(tree))
})

test('task/subagent still render running (regression)', async () => {
  const sessions = baseSessions()
  sessions.projectionsBySession['s1'] = { values: { subagentCatalog: [{ name: 'worker-2', id: 'child-2', createdAt: NOW - 1000 }] } }
  sessions.byId['child-2'] = { id: 'child-2', running: true, projectionValues: { subagentTiming: { active: { since: NOW - 500 }, settledMs: 0, lastTurnCompleted: null } } }
  const { toolviews } = await setup(sessions)

  for (const key of ['task', 'subagent', 'subagent_fork']) {
    const tv = getCard(toolviews, key)
    const env = makeReact()
    const tree = renderCard(tv, env, {
      toolName: key, sessionId: 's1',
      block: { kind: 'tool-call', time: NOW - 100, args: makeArgs({ subagent_type: 'general', name: 'worker-2', description: 'd', prompt: 'p' }) },
      useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
    })
    assert.ok(rootClass(tree).includes('dsc-running') || hasClass(tree, 'dsc-spin'), key + ' should render running: ' + rootClass(tree))
  }
})


test('stale name reuse + launch error => failed (not done)', async () => {
  const sessions = baseSessions()
  // Old catalog entry with same name, created long before this call.
  sessions.projectionsBySession['s1'] = { values: { subagentCatalog: [{ name: 'worker-1', id: 'old-child', createdAt: NOW - 60000 }] } }
  sessions.byId['old-child'] = { id: 'old-child', running: false, projectionValues: { subagentTiming: { active: undefined, settledMs: 5000, lastTurnCompleted: true } } }
  const { toolviews } = await setup(sessions)
  const tv = getCard(toolviews, 'delegate_agent')
  const env = makeReact()
  const tree = renderCard(tv, env, {
    toolName: 'delegate_agent', sessionId: 's1',
    // isError launch error, no activation meta; args.name matches stale entry.
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 50, isError: true, error: { message: 'Agent not found' }, content: 'Agent not found', args: makeArgs({ agent: 'skeptic', name: 'worker-1', description: 'x', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
  })
  assert.ok(rootClass(tree).includes('dsc-failed'), 'stale reused name must not mask launch error: ' + rootClass(tree))
  assert.ok(!rootClass(tree).includes('dsc-done'), 'must not look done: ' + rootClass(tree))
})

test('stale label fallback + error => failed', async () => {
  const sessions = baseSessions()
  // Old catalog entry with no name, matched only by label/description; stale.
  sessions.projectionsBySession['s1'] = { values: { subagentCatalog: [{ id: 'old-child', label: 'Do thing', createdAt: NOW - 60000 }] } }
  sessions.byId['old-child'] = { id: 'old-child', running: false, projectionValues: { subagentTiming: { active: undefined, settledMs: 5000, lastTurnCompleted: true } } }
  const { toolviews } = await setup(sessions)
  const tv = getCard(toolviews, 'delegate_agent')
  const env = makeReact()
  const tree = renderCard(tv, env, {
    toolName: 'delegate_agent', sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 50, isError: true, error: { message: 'boom' }, content: 'boom', args: makeArgs({ agent: 'skeptic', description: 'Do thing', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
  })
  assert.ok(rootClass(tree).includes('dsc-failed'), 'stale label fallback must not mask error: ' + rootClass(tree))
  assert.ok(!rootClass(tree).includes('dsc-done'), 'must not look done: ' + rootClass(tree))
})

test('absence of association (no matching catalog entry) with isError => failed', async () => {
  const { toolviews } = await setup() // empty catalog
  const tv = getCard(toolviews, 'delegate_agent')
  const env = makeReact()
  const tree = renderCard(tv, env, {
    toolName: 'delegate_agent', sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 50, isError: true, error: { message: 'launch failed' }, content: 'launch failed', args: makeArgs({ agent: 'skeptic', name: 'worker-1', description: 'x', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
  })
  assert.ok(rootClass(tree).includes('dsc-failed'), 'no association + isError must be failed: ' + rootClass(tree))
})

test('abort + live child of THIS call (fresh createdAt, no activation meta) => running then not failed', async () => {
  const sessions = baseSessions()
  // Fresh entry created after call started (belongs to this call), no meta.name on block.
  sessions.projectionsBySession['s1'] = { values: { subagentCatalog: [{ name: 'worker-1', id: 'child-fresh', createdAt: NOW - 80 }] } }
  sessions.byId['child-fresh'] = { id: 'child-fresh', running: true, projectionValues: { subagentTiming: { active: { since: NOW - 60 }, settledMs: 0, lastTurnCompleted: null } } }
  const { toolviews } = await setup(sessions)
  const tv = getCard(toolviews, 'delegate_agent')

  const env1 = makeReact()
  const tree1 = renderCard(tv, env1, {
    toolName: 'delegate_agent', sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 100, isError: true, error: { message: 'aborted' }, content: 'aborted', args: makeArgs({ agent: 'general', name: 'worker-1', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
  })
  assert.ok(!rootClass(tree1).includes('dsc-failed'), 'fresh live child must not be failed: ' + rootClass(tree1))
  assert.ok(rootClass(tree1).includes('dsc-running') || hasClass(tree1, 'dsc-spin'), 'should be running: ' + rootClass(tree1))

  // child finishes after abort
  sessions.byId['child-fresh'] = { id: 'child-fresh', running: false, projectionValues: { subagentTiming: { active: undefined, settledMs: 1500, lastTurnCompleted: true } } }
  const env2 = makeReact()
  const tree2 = renderCard(tv, env2, {
    toolName: 'delegate_agent', sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 100, isError: true, error: { message: 'aborted' }, content: 'aborted', args: makeArgs({ agent: 'general', name: 'worker-1', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
  })
  assert.ok(!rootClass(tree2).includes('dsc-failed'), 'must not become failed after child ends: ' + rootClass(tree2))
  assert.ok(!rootClass(tree2).includes('dsc-running'), 'must not be stuck running: ' + rootClass(tree2))
  assert.ok(rootClass(tree2).includes('dsc-done') || rootClass(tree2).includes('dsc-stopped'), 'terminal lifecycle state: ' + rootClass(tree2))
})

test('stale name reuse is ignored even when activation meta is absent but old entry is near in name only', async () => {
  const sessions = baseSessions()
  // Two entries same name: stale old one and no fresh one. Call has no meta.
  sessions.projectionsBySession['s1'] = { values: { subagentCatalog: [
    { name: 'worker-1', id: 'old1', createdAt: NOW - 120000 },
  ] } }
  sessions.byId['old1'] = { id: 'old1', running: false, projectionValues: { subagentTiming: { active: undefined, settledMs: 100, lastTurnCompleted: false } } }
  const { toolviews } = await setup(sessions)
  const tv = getCard(toolviews, 'delegate_agent')
  const env = makeReact()
  const tree = renderCard(tv, env, {
    toolName: 'delegate_agent', sessionId: 's1',
    block: { kind: 'tool-result', time: NOW, callTime: NOW - 20, isError: true, content: 'launch failed', args: makeArgs({ agent: 'general', name: 'worker-1', prompt: 'p' }) },
    useDisclosure: () => ({ expanded: false, toggle() {} }), t: (k) => k, useTheme: () => (_sel) => 'dark',
  })
  assert.ok(rootClass(tree).includes('dsc-failed'), 'old same-name entry must not be trusted: ' + rootClass(tree))
})
