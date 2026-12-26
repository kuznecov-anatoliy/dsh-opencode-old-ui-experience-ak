#!/usr/bin/env node
/**
 * Реальные контрактные/поведенческие проверки клиентского dsh-message-rewind.
 *
 * Запуск:
 *   node --test tests/client-message-rewind.test.mjs
 *
 * Тест не требует DSH runtime/браузера/внешних пакетов: загружает
 * сгенерированный lib/client.js в vm (как tests/client-contract.test.mjs),
 * достаёт плагин dsh-message-rewind и рендерит его компоненты минимальным
 * stateful React-fake.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import test from 'node:test';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');
const BUNDLE_PATH = path.join(REPO_ROOT, 'lib', 'client.js');
const VENDOR_SOURCE = path.join(REPO_ROOT, 'vendor/client/message-rewind/client.js');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return payload; },
    clone() { return jsonResponse(payload, status); },
    async text() { return JSON.stringify(payload); },
  };
}

function createDocumentStub() {
  const listeners = new Map();
  const makeNode = (tag = 'div') => {
    const node = {
      tagName: String(tag).toUpperCase(),
      style: {},
      dataset: {},
      children: [],
      className: '',
      value: '',
      textContent: '',
      isConnected: true,
      appendChild(child) { this.children.push(child); child.parentNode = this; return child; },
      remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter((c) => c !== this); this.isConnected = false; },
      setAttribute() {},
      getAttribute() { return null; },
      addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
      removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      contains(target) { return target === node; },
      focus() {},
      select() {},
      getBoundingClientRect() { return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; },
    };
    return node;
  };
  const head = makeNode('head');
  const body = makeNode('body');
  const documentElement = makeNode('html');
  documentElement.clientWidth = 1024;
  documentElement.clientHeight = 768;
  return {
    activeElement: body,
    documentElement,
    head,
    body,
    listeners,
    createElement: (tag) => makeNode(tag),
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    execCommand() { return false; },
  };
}

function createWindowStub(document) {
  const listeners = new Map();
  return {
    innerWidth: 1024,
    innerHeight: 768,
    setTimeout,
    clearTimeout,
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    requestAnimationFrame: undefined,
    cancelAnimationFrame: undefined,
    document,
  };
}

function walkTree(node, visit, parent = null) {
  if (node === null || node === undefined || typeof node === 'boolean') return;
  if (Array.isArray(node)) {
    for (const item of node) walkTree(item, visit, parent);
    return;
  }
  if (typeof node === 'string' || typeof node === 'number') {
    visit({ type: 'text', props: { value: String(node) }, children: [] }, parent);
    return;
  }
  if (typeof node !== 'object') return;
  visit(node, parent);
  const children = node.children ?? [];
  for (const child of children) walkTree(child, visit, node);
}

function collectNodes(root) {
  const out = [];
  walkTree(root, (node) => out.push(node));
  return out;
}

function collectText(root) {
  const texts = [];
  walkTree(root, (node) => {
    if (node.type === 'text') texts.push(node.props.value);
    if (typeof node === 'object' && node !== null && typeof node.props?.children === 'string') texts.push(node.props.children);
  });
  // also gather string children from normalized elements
  walkTree(root, (node) => {
    if (node && typeof node === 'object' && node.type !== 'text') {
      for (const c of (node.children ?? [])) {
        if (typeof c === 'string' || typeof c === 'number') texts.push(String(c));
      }
    }
  });
  return texts.join(' ');
}

function findButtonByText(root, text) {
  return collectNodes(root).find((n) => n && typeof n === 'object' && n.type === 'button' && collectText(n).includes(text));
}

function findButtonByLabel(root, label) {
  return collectNodes(root).find((n) => n && typeof n === 'object' && n.type === 'button' && n.props?.['aria-label'] === label);
}

function findTextarea(root) {
  return collectNodes(root).find((n) => n && typeof n === 'object' && n.type === 'textarea');
}

function hasCheckbox(root) {
  return collectNodes(root).some((n) => n && typeof n === 'object' && (n.type === 'input' && (n.props?.type === 'checkbox' || n.props?.type === undefined && n.props?.role === 'checkbox')));
}

function textIncludes(root, needle) {
  return collectText(root).toLowerCase().includes(needle.toLowerCase());
}

function depsSame(a, b) {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
  return true;
}

/**
 * Minimal stateful React fake + synchronous renderer.
 * Supports the hooks used by dsh-message-rewind: useState, useRef, useMemo,
 * useCallback, useEffect/useLayoutEffect (no-op), useSyncExternalStore, useId.
 */
function createReactEnv() {
  let current = null;
  const roots = new Set();

  function scheduleRender() {
    for (const root of roots) {
      if (root.rendering || root.scheduled) continue;
      root.scheduled = true;
      queueMicrotask(() => {
        if (!root.scheduled) return;
        root.scheduled = false;
        root.render();
      });
    }
  }

  function makeHooks(instance) {
    return {
      useState(initial) {
        const i = instance.cursor++;
        if (!(i in instance.hooks)) {
          instance.hooks[i] = typeof initial === 'function' ? initial() : initial;
        }
        const setState = (next) => {
          const prev = instance.hooks[i];
          const value = typeof next === 'function' ? next(prev) : next;
          if (Object.is(value, prev)) return;
          instance.hooks[i] = value;
          scheduleRender();
        };
        return [instance.hooks[i], setState];
      },
      useRef(initial) {
        const i = instance.cursor++;
        if (!(i in instance.hooks)) instance.hooks[i] = { current: initial };
        return instance.hooks[i];
      },
      useMemo(fn, deps) {
        const i = instance.cursor++;
        const prev = instance.hooks[i];
        if (prev && depsSame(prev.deps, deps)) return prev.val;
        const val = fn();
        instance.hooks[i] = { val, deps };
        return val;
      },
      useCallback(fn, deps) {
        return this.useMemo(() => fn, deps);
      },
      useEffect() { /* no-op: Popover focus/position not needed in tests */ },
      useLayoutEffect() { /* no-op */ },
      useId() {
        const i = instance.cursor++;
        if (!(i in instance.hooks)) instance.hooks[i] = `:r${instance.id}-${i}:`;
        return instance.hooks[i];
      },
      useSyncExternalStore(subscribe, getSnapshot) {
        const i = instance.cursor++;
        let rec = instance.hooks[i];
        if (!rec) {
          rec = { subscribe, snap: getSnapshot(), unsubscribe: null };
          rec.unsubscribe = subscribe(() => {
            const next = getSnapshot();
            if (!Object.is(rec.snap, next)) {
              rec.snap = next;
              scheduleRender();
            }
          });
          instance.hooks[i] = rec;
        } else {
          // refresh snapshot; resubscribe if subscribe identity changed
          rec.snap = getSnapshot();
          if (rec.subscribe !== subscribe) {
            rec.unsubscribe?.();
            rec.subscribe = subscribe;
            rec.unsubscribe = subscribe(() => {
              const next = getSnapshot();
              if (!Object.is(rec.snap, next)) {
                rec.snap = next;
                scheduleRender();
              }
            });
          }
        }
        return rec.snap;
      },
    };
  }

  let instanceSeq = 0;
  function getInstance(map, key) {
    let inst = map.get(key);
    if (!inst) {
      inst = { id: ++instanceSeq, hooks: {}, cursor: 0, map: new Map() };
      map.set(key, inst);
    }
    inst.cursor = 0;
    return inst;
  }

  function normalizeChildren(raw) {
    const out = [];
    const push = (v) => {
      if (v === null || v === undefined || typeof v === 'boolean') return;
      if (Array.isArray(v)) { for (const x of v) push(x); return; }
      out.push(v);
    };
    for (const c of raw) push(c);
    return out;
  }

  function renderNode(node, instanceMap) {
    if (node === null || node === undefined || typeof node === 'boolean') return null;
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map((n) => renderNode(n, instanceMap)).filter((n) => n !== null);
    if (typeof node !== 'object') return String(node);

    const type = node.type;
    const props = node.props || {};
    const rawChildren = node.children ?? [];
    // React.createElement normalizes children in props.children too; our fake stores in .children
    const children = normalizeChildren(rawChildren.length > 0 ? rawChildren : (props.children !== undefined ? [].concat(props.children) : []));

    if (type === 'Fragment' || type === Symbol.for('react.fragment')) {
      return { type: 'Fragment', props, children: children.map((c) => renderNode(c, instanceMap)).filter((n) => n !== null) };
    }

    if (typeof type === 'function') {
      const key = props.key ?? null;
      const compKey = `${type.name || 'anon'}:${key ?? ''}`;
      const inst = getInstance(instanceMap, compKey);
      // prune stale child component instances on each render
      // (we keep the map but nested renders will refresh used ones)
      const prev = current;
      current = inst;
      let rendered;
      try {
        rendered = type({ ...props, children: children.length === 1 ? children[0] : children });
      } finally {
        current = prev;
      }
      return renderNode(rendered, inst.map);
    }

    // host element
    const renderedChildren = children.map((c) => renderNode(c, instanceMap)).filter((n) => n !== null);
    return { type, props, children: renderedChildren };
  }

  const React = {
    Fragment: 'Fragment',
    createElement(type, props, ...children) {
      const p = props || {};
      return { type, props: p, children };
    },
    useState(initial) { return makeHooks(current).useState(initial); },
    useRef(initial) { return makeHooks(current).useRef(initial); },
    useMemo(fn, deps) { return makeHooks(current).useMemo(fn, deps); },
    useCallback(fn, deps) { return makeHooks(current).useCallback(fn, deps); },
    useEffect(fn, deps) { return makeHooks(current).useEffect(fn, deps); },
    useLayoutEffect(fn, deps) { return makeHooks(current).useLayoutEffect(fn, deps); },
    useId() { return makeHooks(current).useId(); },
    useSyncExternalStore(sub, get, getServer) { return makeHooks(current).useSyncExternalStore(sub, get, getServer); },
  };

  function createRoot(renderFn) {
    const r = {
      rendering: false,
      scheduled: false,
      tree: null,
      map: new Map(),
      render() {
        if (r.rendering) return r.tree;
        r.rendering = true;
        r.scheduled = false;
        try {
          r.tree = renderNode(renderFn(), r.map);
        } finally {
          r.rendering = false;
        }
        return r.tree;
      },
      unmount() {
        // unsubscribe stores
        const walk = (map) => {
          for (const inst of map.values()) {
            for (const h of Object.values(inst.hooks)) {
              if (h && typeof h.unsubscribe === 'function') h.unsubscribe();
            }
            walk(inst.map);
          }
        };
        walk(r.map);
        r.map.clear();
        r.tree = null;
        roots.delete(r);
      },
    };
    roots.add(r);
    r.render();
    return r;
  }

  async function flush() {
    // let microtasks (scheduled rerenders) run
    await Promise.resolve();
    await Promise.resolve();
    for (const root of roots) {
      if (root.scheduled) {
        root.scheduled = false;
        root.render();
      }
    }
  }

  return { React, createRoot, flush, rerenderAll: () => { for (const r of roots) r.render(); } };
}

async function loadRewindPlugin(React, { fetchBox }) {
  const code = await readFile(BUNDLE_PATH, 'utf8');
  const registrations = [];
  const document = createDocumentStub();
  const window = createWindowStub(document);
  // Sandbox for bundle evaluation. The bundle registers one root plugin.
  const sandbox = {
    window: Object.assign(window, {
      __ModuleLoader__: { load(registration) { registrations.push(registration); } },
    }),
    document,
    navigator: { clipboard: undefined },
    console,
    fetch: (...args) => fetchBox.current(...args),
    setTimeout,
    clearTimeout,
    AbortController,
    AbortSignal,
    Intl,
    Promise,
    Date,
    JSON,
    Error,
    String,
    Map,
    Set,
    Array,
    Object,
    Math,
    Number,
    Boolean,
    Symbol,
    URL,
    ResizeObserver: undefined,
    queueMicrotask,
    structuredClone: typeof structuredClone === 'function' ? structuredClone : (v) => JSON.parse(JSON.stringify(v)),
  };
  vm.createContext(sandbox);
  new vm.Script(code, { filename: 'lib-client-under-test.js' }).runInContext(sandbox);

  assert.equal(registrations.length, 1, 'expected one root loader registration');
  const rootReg = registrations[0];
  assert.equal(typeof rootReg.factory, 'function');
  const rootPlugin = rootReg.factory((name) => {
    if (name === 'react') return React;
    throw new Error('unexpected require: ' + name);
  });

  // Apply root plugin to a capture ctx so it materializes and mounts vendors,
  // then grab the dsh-message-rewind child plugin.
  const childCalls = [];
  const makeRef = (initial) => {
    let value = initial;
    const listeners = new Set();
    return {
      get() { return value; },
      getSnapshot() { return value; },
      subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
      set(next) { value = next; for (const l of [...listeners]) l(); },
    };
  };
  const options = makeRef({ notifications: { showToasts: true, toastEngine: 'dsh-notify' } });
  const refs = {
    taskAgents: makeRef(true),
    rightbarPin: makeRef(true),
    compactButton: makeRef(true),
    notifications: makeRef(true),
    waitForSubagent: makeRef(true),
    agentDelegate: makeRef(true),
    fileDrag: makeRef(true),
    messageRewind: makeRef(true),
    options,
  };
  const captureCtx = {
    effect(fn) { const cleanup = fn(); return () => { try { cleanup?.(); } catch {} }; },
    plugin(childPlugin, config) {
      const record = { plugin: childPlugin, config, disposed: false };
      childCalls.push(record);
      return { dispose() { record.disposed = true; return Promise.resolve(); } };
    },
  };
  rootPlugin.apply(captureCtx, refs);

  // The root schedules reconcile async via microtasks; wait for it.
  for (let i = 0; i < 20; i++) await Promise.resolve();
  await sleep(10);

  const rewindRecord = childCalls.find((c) => c.plugin?.name === 'dsh-message-rewind');
  assert.ok(rewindRecord, `dsh-message-rewind child plugin not mounted; mounted: ${childCalls.map((c) => c.plugin?.name).join(', ')}`);
  return { plugin: rewindRecord.plugin, code, registrations, childCalls, rootPlugin, sandbox };
}

function createHarness({ React, createRoot, flush }) {
  const fetchCalls = [];
  let fetchImpl = async () => { throw new Error('fetch not stubbed'); };
  const setFetch = (fn) => { fetchImpl = fn; };
  const sessionById = {};
  const fetchSpy = async (url, init) => {
    const entry = { url: String(url), init: init ?? {}, body: undefined };
    if (init?.body) {
      try { entry.body = JSON.parse(init.body); } catch { entry.body = init.body; }
    }
    fetchCalls.push(entry);
    const response = await fetchImpl(url, init, entry);
    // Auto-make created sessions visible to openCreated() polling.
    try {
      if (String(url).endsWith('/api/message-rewind/execute')) {
        const payload = await response.clone?.().json?.();
        const sid = payload?.value?.sessionId;
        if (sid) sessionById[sid] = { id: sid };
      }
    } catch {}
    return response;
  };

  const openedSessions = [];
  const draftInits = [];
  const sessionRefreshes = [];
  const effects = [];

  const ctx = {
    effect(fn, label) {
      const cleanup = fn();
      effects.push({ label, cleanup });
      return () => { try { cleanup?.(); } catch {} };
    },
    locale: {
      register() { return () => {}; },
      bind(_ns) {
        // return identity-like translator: look up in en dict via closure? easier: return key.
        // but plugin expects t(key, params) to return translated string.
        // We'll build a translator from the plugin's own en dict by intercepting? not possible.
        // Instead, return a function that uses the en map we know.
        return (key, params) => {
          const dict = HARNESS_EN;
          let value = Object.hasOwn(dict, key) ? dict[key] : key;
          if (params) {
            for (const [k, v] of Object.entries(params)) value = value.replaceAll(`{${k}}`, String(v));
          }
          return value;
        };
      },
    },
    slots: {
      injected: [],
      registrations: [],
      inject(name, fn) {
        this.injected.push(name);
        // fn is a disposer-returning callback; call it to capture registrations
        const dispose = fn();
        // store dispose
        effects.push({ label: `inject:${name}`, cleanup: typeof dispose === 'function' ? dispose : undefined });
      },
      register(def, component) {
        this.registrations.push({ def, component });
        return () => {};
      },
    },
    uiWorkspace: {
      openSession(id) { openedSessions.push(id); },
    },
    sessions: {
      refresh: async () => { sessionRefreshes.push(Date.now()); },
      list: { getSnapshot: () => ({ byId: sessionById }) },
      binding(sessionId) { return { sessionId }; },
    },
    get(name) {
      if (name === 'conversation') {
        return {
          input: {
            requestDraftInitialization(binding, payload) {
              draftInits.push({ binding, payload });
            },
          },
        };
      }
      return undefined;
    },
  };

  return {
    ctx,
    fetchCalls,
    setFetch,
    fetchSpy,
    openedSessions,
    draftInits,
    sessionRefreshes,
    effects,
    sessionById,
  };
}

// Minimal EN dict mirror used by the plugin (kept in sync with source contract).
// The test asserts behavior/structure; texts are used for locating controls.
const HARNESS_EN = {
  edit: 'Edit and resend', remove: 'Roll back this message and every following turn', copy: 'Copy', copied: 'Copied',
  'clock.md': '{m}/{d}', 'clock.ymd': '{y}-{m}-{d}',
  cancel: 'Cancel', loading: 'Checking message status…', save: 'Save and resend', deleteConfirm: 'Roll back', body: 'Message text',
  editTitle: 'Edit message', deleteTitle: 'Roll back this message?',
  editNote: 'Cuts off later turns, then resends. Files on disk and external effects are left as they are.',
  deleteNote: 'Removes this message and following turns from the conversation, for good. Files on disk and external effects are left as they are.',
  running: 'A turn is still running — stop it first',
  queued: 'Queued prompts are discarded too.',
  attachments: 'Messages with attachments can only be rolled back, not edited',
  failed: 'Operation failed. Please try again.',
  'error.invalid-message': 'Invalid message position.',
  'error.stale-message': 'This message is no longer in the conversation. Refresh and try again.',
  'error.not-user-message': 'Only messages you sent can be edited or rolled back.',
  'error.bad-action': 'Invalid operation.',
  'error.open-turn': 'Stop the running turn before editing or rolling back messages.',
  'error.attachments': 'Messages with attachments can only be rolled back.',
  'error.empty-message': 'The message cannot be empty.',
  'error.invalid-session': 'Invalid session id.',
  'error.missing-session': 'This conversation no longer exists.',
  'error.unknown-endpoint': 'Unknown endpoint.',
  'error.request-too-large': 'The request body is too large.',
  'error.bad-request': 'Invalid request.',
  'error.command-not-editable': 'A built-in command message can only be rolled back, never edited and resent.',
  'error.queue-clear-failed': 'The branch inherited queued messages that could not be cleared, so the operation was cancelled.',
  'error.unknown': 'Operation failed. Please try again.',
  commandInput: 'Command input',
};

async function settle(flush, ms = 30) {
  await flush();
  await sleep(ms);
  await flush();
  await sleep(0);
  await flush();
}

function getSlotComponent(ctx, slotName, key) {
  const rec = ctx.slots.registrations.find((r) => r.def?.name === slotName && (key === undefined ? true : r.def?.key === key));
  assert.ok(rec, `slot registration not found: ${slotName}${key ? ` key=${key}` : ''}`);
  return rec.component;
}

function getOverlayComponent(ctx, id) {
  const rec = ctx.slots.registrations.find((r) => r.def?.name === 'shell.overlay' && r.def?.id === id);
  assert.ok(rec, `overlay registration not found: ${id}`);
  return rec.component;
}

function fakeEvent(value) {
  return {
    currentTarget: {
      isConnected: true,
      contains: () => false,
      getBoundingClientRect: () => ({ top: 100, bottom: 120, left: 200, right: 220, width: 20, height: 20 }),
    },
    target: { value },
    preventDefault() {},
  };
}

async function setup() {
  const env = createReactEnv();
  const fetchBox = { current: async () => { throw new Error('fetch not stubbed'); } };
  const harness = createHarness(env);
  // wire sandbox fetch -> harness spy -> configurable impl
  fetchBox.current = harness.fetchSpy;
  const loaded = await loadRewindPlugin(env.React, { fetchBox });
  // apply plugin
  loaded.plugin.apply(harness.ctx);
  // capture components
  const UserActions = getSlotComponent(harness.ctx, 'conversation.chat.node', 'user');
  const CommandInputActions = getSlotComponent(harness.ctx, 'conversation.chat.node', 'command-input');
  const RewindDialog = getOverlayComponent(harness.ctx, 'message-rewind.dialog');
  return { ...env, ...harness, ...loaded, UserActions, CommandInputActions, RewindDialog };
}

function renderPair(t, env, { UserActions, RewindDialog, node, sessionId = 's1', useSession }) {
  const renderFactorySlot = (_name, props) => env.React.createElement('div', { className: 'fake-user-content' }, props.content?.text ?? '');
  const loadImage = async () => null;
  const actionsRoot = env.createRoot(() => env.React.createElement(UserActions, {
    node,
    sessionId,
    renderFactorySlot,
    loadImage,
    useSession,
  }));
  const dialogRoot = env.createRoot(() => env.React.createElement(RewindDialog, {}));
  t.after(() => { actionsRoot.unmount(); dialogRoot.unmount(); });
  return { actionsRoot, dialogRoot };
}

test('plugin loads and registers rewind slots from built bundle', async (t) => {
  const env = await setup();
  t.after(() => { for (const e of env.effects) { try { e.cleanup?.(); } catch {} } });
  assert.equal(env.plugin.name, 'dsh-message-rewind');
  assert.deepEqual([...env.plugin.inject], ['slots', 'uiWorkspace', 'locale', 'connection', 'sessions']);
  assert.equal(typeof env.plugin.apply, 'function');
  const userReg = env.ctx.slots.registrations.find((r) => r.def?.name === 'conversation.chat.node' && r.def?.key === 'user');
  const cmdReg = env.ctx.slots.registrations.find((r) => r.def?.name === 'conversation.chat.node' && r.def?.key === 'command-input');
  const overlayReg = env.ctx.slots.registrations.find((r) => r.def?.name === 'shell.overlay' && r.def?.id === 'message-rewind.dialog');
  assert.ok(userReg);
  assert.ok(cmdReg);
  assert.ok(overlayReg);
});

test('edit dialog: no file-restore UI, sends messages-only payload, opens new session, does not restore draft for edit', async (t) => {
  const env = await setup();
  t.after(() => { for (const e of env.effects) { try { e.cleanup?.(); } catch {} } });

  env.setFetch(async (url) => {
    if (String(url).endsWith('/api/message-rewind/inspect')) {
      return jsonResponse({ ok: true, value: { unfinished: false, queued: 0 } });
    }
    if (String(url).endsWith('/api/message-rewind/execute')) {
      return jsonResponse({ ok: true, value: { sessionId: 's2', sourceSessionId: 's1' } });
    }
    if (String(url).endsWith('/api/message-rewind/purge')) {
      return jsonResponse({ ok: true, value: { removed: true } });
    }
    throw new Error('unexpected fetch: ' + url);
  });

  const node = { data: { seq: 5, content: [{ type: 'text', text: 'hello world' }], time: Date.now() } };
  const { actionsRoot, dialogRoot } = renderPair(t, env, {
    UserActions: env.UserActions,
    RewindDialog: env.RewindDialog,
    node,
    sessionId: 's1',
    useSession: () => false,
  });

  // Click Edit
  const editBtn = findButtonByLabel(actionsRoot.tree, HARNESS_EN.edit);
  assert.ok(editBtn, 'edit button should render');
  editBtn.props.onClick(fakeEvent());
  await settle(env.flush);

  // Inspect request should have been sent (messages-only target)
  const inspectCalls = env.fetchCalls.filter((c) => c.url.endsWith('/api/message-rewind/inspect'));
  assert.equal(inspectCalls.length, 1, 'edit open should trigger inspect');
  assert.equal(inspectCalls[0].body.sessionId, 's1');
  assert.equal(inspectCalls[0].body.seq, 5);
  assert.equal(inspectCalls[0].body.commandId, undefined); // omitted by JSON when undefined
  assert.deepEqual(Object.keys(inspectCalls[0].body).sort(), ['seq', 'sessionId']);

  // Dialog rendered
  const dialogTree = dialogRoot.tree;
  assert.ok(dialogTree, 'dialog should render');
  assert.ok(textIncludes(dialogTree, HARNESS_EN.editTitle), 'edit title present');
  assert.ok(textIncludes(dialogTree, 'Files on disk and external effects are left as they are'), 'edit note is honest about files/effects');

  // No file-restore UI
  assert.equal(hasCheckbox(dialogTree), false, 'no checkbox in edit dialog');
  assert.equal(textIncludes(dialogTree, 'Restore file changes'), false, 'no restore-files text');
  assert.equal(textIncludes(dialogTree, 'restore files'), false, 'no restore-files text (lowercase)');

  // Textarea present with original text
  const textarea = findTextarea(dialogTree);
  assert.ok(textarea, 'textarea should be present');
  assert.equal(textarea.props.value, 'hello world');

  // Type corrected text
  textarea.props.onChange(fakeEvent('hello world fixed'));
  await settle(env.flush);

  // Save
  const saveBtn = findButtonByText(dialogRoot.tree, HARNESS_EN.save);
  assert.ok(saveBtn, 'save button present');
  assert.equal(saveBtn.props.disabled, false, 'save enabled after inspect ok');
  saveBtn.props.onClick(fakeEvent());
  await settle(env.flush);

  // Execute request: messages-only payload, no rewindFiles/withFiles
  const executeCalls = env.fetchCalls.filter((c) => c.url.endsWith('/api/message-rewind/execute'));
  assert.equal(executeCalls.length, 1, 'save should call execute once');
  const payload = executeCalls[0].body;
  assert.equal(payload.sessionId, 's1');
  assert.equal(payload.seq, 5);
  assert.equal(payload.commandId, undefined);
  assert.equal(payload.action, 'edit');
  assert.equal(payload.text, 'hello world fixed');
  assert.equal(typeof payload.clientTimeZone, 'string');
  assert.ok(payload.clientTimeZone.length > 0, 'clientTimeZone should be present');
  assert.equal('rewindFiles' in payload, false, 'no rewindFiles in payload');
  assert.equal('withFiles' in payload, false, 'no withFiles in payload');
  // commandId is undefined and omitted by JSON serialization; the rest must be exact.
  assert.deepEqual(Object.keys(payload).sort(), ['action', 'clientTimeZone', 'seq', 'sessionId', 'text'].sort());

  // On success opens new session; does NOT restore draft for edit
  assert.deepEqual(env.openedSessions, ['s2']);
  assert.deepEqual(env.draftInits, [], 'edit must not restore draft into composer');

  // Purge scheduled (best-effort, after 200ms)
  await sleep(300);
  await settle(env.flush);
  const purgeCalls = env.fetchCalls.filter((c) => c.url.endsWith('/api/message-rewind/purge'));
  assert.equal(purgeCalls.length, 1, 'source session purge should be attempted');
  assert.deepEqual(purgeCalls[0].body, { sessionId: 's1' });
});

test('running session disables edit/rollback actions (aria-disabled, data-unavailable, no onClick)', async (t) => {
  const env = await setup();
  t.after(() => { for (const e of env.effects) { try { e.cleanup?.(); } catch {} } });

  const node = { data: { seq: 9, content: [{ type: 'text', text: 'busy' }], time: Date.now() } };
  const { actionsRoot } = renderPair(t, env, {
    UserActions: env.UserActions,
    RewindDialog: env.RewindDialog,
    node,
    sessionId: 's1',
    useSession: () => true, // running
  });

  const editBtn = findButtonByLabel(actionsRoot.tree, HARNESS_EN.edit);
  const rollbackBtn = findButtonByLabel(actionsRoot.tree, HARNESS_EN.remove);
  assert.ok(editBtn, 'edit button renders');
  assert.ok(rollbackBtn, 'rollback button renders');

  // unavailable actions stay focusable: aria-disabled, not native disabled, no onClick
  assert.equal(editBtn.props['aria-disabled'], true);
  assert.equal(editBtn.props['data-unavailable'], true);
  assert.equal(editBtn.props.onClick, undefined);
  assert.equal(editBtn.props.disabled, undefined);

  assert.equal(rollbackBtn.props['aria-disabled'], true);
  assert.equal(rollbackBtn.props['data-unavailable'], true);
  assert.equal(rollbackBtn.props.onClick, undefined);
  assert.equal(rollbackBtn.props.disabled, undefined);

  // reason is exposed
  assert.equal(editBtn.props.title, HARNESS_EN.running);
  assert.equal(rollbackBtn.props.title, HARNESS_EN.running);
});

test('inspect warning/blocking: unfinished blocks primary; queued shows warning but does not block by itself', async (t) => {
  // Case A: unfinished=true => warning shown and primary disabled
  {
    const env = await setup();
    t.after(() => { for (const e of env.effects) { try { e.cleanup?.(); } catch {} } });
    env.setFetch(async (url) => {
      if (String(url).endsWith('/api/message-rewind/inspect')) {
        return jsonResponse({ ok: true, value: { unfinished: true, queued: 0 } });
      }
      throw new Error('unexpected fetch: ' + url);
    });

    const node = { data: { seq: 1, content: [{ type: 'text', text: 'x' }], time: Date.now() } };
    const { actionsRoot, dialogRoot } = renderPair(t, env, {
      UserActions: env.UserActions,
      RewindDialog: env.RewindDialog,
      node,
      sessionId: 's1',
      useSession: () => false,
    });

    findButtonByLabel(actionsRoot.tree, HARNESS_EN.remove).props.onClick(fakeEvent());
    await settle(env.flush);

    assert.ok(textIncludes(dialogRoot.tree, HARNESS_EN.running), 'unfinished shows running warning');
    const confirmBtn = findButtonByText(dialogRoot.tree, HARNESS_EN.deleteConfirm);
    assert.ok(confirmBtn);
    assert.equal(confirmBtn.props.disabled, true, 'unfinished blocks primary');
    // no execute call should be possible; but we also didn't click
    assert.equal(env.fetchCalls.filter((c) => c.url.endsWith('/api/message-rewind/execute')).length, 0);
  }

  // Case B: unfinished=false, queued=2 => queued warning shown, primary not blocked by queued
  {
    const env = await setup();
    t.after(() => { for (const e of env.effects) { try { e.cleanup?.(); } catch {} } });
    env.setFetch(async (url) => {
      if (String(url).endsWith('/api/message-rewind/inspect')) {
        return jsonResponse({ ok: true, value: { unfinished: false, queued: 2 } });
      }
      throw new Error('unexpected fetch: ' + url);
    });

    const node = { data: { seq: 2, content: [{ type: 'text', text: 'y' }], time: Date.now() } };
    const { actionsRoot, dialogRoot } = renderPair(t, env, {
      UserActions: env.UserActions,
      RewindDialog: env.RewindDialog,
      node,
      sessionId: 's1',
      useSession: () => false,
    });

    findButtonByLabel(actionsRoot.tree, HARNESS_EN.remove).props.onClick(fakeEvent());
    await settle(env.flush);

    assert.ok(textIncludes(dialogRoot.tree, HARNESS_EN.queued), 'queued warning shown');
    assert.equal(textIncludes(dialogRoot.tree, HARNESS_EN.running), false, 'no running warning when not unfinished');
    const confirmBtn = findButtonByText(dialogRoot.tree, HARNESS_EN.deleteConfirm);
    assert.ok(confirmBtn);
    assert.equal(confirmBtn.props.disabled, false, 'queued alone does not block primary');
  }
});

test('source and built bundle contain no file-restore UI lexicon (additive guard)', async () => {
  const source = await readFile(VENDOR_SOURCE, 'utf8');
  const bundle = await readFile(BUNDLE_PATH, 'utf8');
  const forbidden = [
    'Restore file changes',
    'rewindFiles',
    'withFiles',
    'restoreFiles',
    'rewind_files',
    'files on disk are restored', // hypothetical opposite
  ];
  for (const needle of forbidden) {
    assert.equal(source.includes(needle), false, `vendor source must not contain ${JSON.stringify(needle)}`);
    assert.equal(bundle.includes(needle), false, `built bundle must not contain ${JSON.stringify(needle)}`);
  }
});

test('rollback: inspect runs, confirm sends delete with no file flags, restores original text to composer, opens new session, purges source', async (t) => {
  const env = await setup();
  t.after(() => { for (const e of env.effects) { try { e.cleanup?.(); } catch {} } });

  env.setFetch(async (url) => {
    if (String(url).endsWith('/api/message-rewind/inspect')) {
      return jsonResponse({ ok: true, value: { unfinished: false, queued: 0 } });
    }
    if (String(url).endsWith('/api/message-rewind/execute')) {
      return jsonResponse({ ok: true, value: { sessionId: 's3', sourceSessionId: 's1' } });
    }
    if (String(url).endsWith('/api/message-rewind/purge')) {
      return jsonResponse({ ok: true, value: { removed: true } });
    }
    throw new Error('unexpected fetch: ' + url);
  });

  const node = { data: { seq: 7, content: [{ type: 'text', text: 'original prompt' }], time: Date.now() } };
  const { actionsRoot, dialogRoot } = renderPair(t, env, {
    UserActions: env.UserActions,
    RewindDialog: env.RewindDialog,
    node,
    sessionId: 's1',
    useSession: () => false,
  });

  // Click Rollback
  const rollbackBtn = findButtonByLabel(actionsRoot.tree, HARNESS_EN.remove);
  assert.ok(rollbackBtn, 'rollback button should render');
  rollbackBtn.props.onClick(fakeEvent());
  await settle(env.flush);

  // Inspect request sent
  const inspectCalls = env.fetchCalls.filter((c) => c.url.endsWith('/api/message-rewind/inspect'));
  assert.equal(inspectCalls.length, 1, 'rollback should trigger inspect');
  assert.equal(inspectCalls[0].body.sessionId, 's1');
  assert.equal(inspectCalls[0].body.seq, 7);
  assert.equal(inspectCalls[0].body.commandId, undefined); // omitted by JSON when undefined
  assert.deepEqual(Object.keys(inspectCalls[0].body).sort(), ['seq', 'sessionId']);

  // Dialog shows delete confirmation
  assert.ok(textIncludes(dialogRoot.tree, HARNESS_EN.deleteTitle), 'delete title present');
  assert.ok(textIncludes(dialogRoot.tree, 'Files on disk and external effects are left as they are'), 'delete note is honest about files/effects');
  assert.equal(hasCheckbox(dialogRoot.tree), false, 'no checkbox in rollback dialog');
  assert.equal(textIncludes(dialogRoot.tree, 'Restore file changes'), false, 'no restore-files text');

  // Confirm rollback
  const confirmBtn = findButtonByText(dialogRoot.tree, HARNESS_EN.deleteConfirm);
  assert.ok(confirmBtn, 'rollback confirm button present');
  assert.equal(confirmBtn.props.disabled, false, 'confirm enabled after inspect ok');
  confirmBtn.props.onClick(fakeEvent());
  await settle(env.flush);

  // Execute request: delete, empty text, no file flags
  const executeCalls = env.fetchCalls.filter((c) => c.url.endsWith('/api/message-rewind/execute'));
  assert.equal(executeCalls.length, 1, 'rollback should call execute once');
  const payload = executeCalls[0].body;
  assert.equal(payload.sessionId, 's1');
  assert.equal(payload.seq, 7);
  assert.equal(payload.commandId, undefined);
  assert.equal(payload.action, 'delete');
  assert.equal(payload.text, '');
  assert.equal(typeof payload.clientTimeZone, 'string');
  assert.equal('rewindFiles' in payload, false, 'no rewindFiles in payload');
  assert.equal('withFiles' in payload, false, 'no withFiles in payload');
  // commandId is undefined and omitted by JSON serialization; the rest must be exact.
  assert.deepEqual(Object.keys(payload).sort(), ['action', 'clientTimeZone', 'seq', 'sessionId', 'text'].sort());

  // Opened new session and restored original text into composer
  assert.deepEqual(env.openedSessions, ['s3']);
  assert.equal(env.draftInits.length, 1, 'rollback should restore draft');
  assert.equal(env.draftInits[0].binding?.sessionId, 's3');
  assert.equal(env.draftInits[0].payload?.prompt, 'original prompt');
  assert.equal(env.draftInits[0].payload?.whenDraftExists, 'replace');

  // Purge best-effort after delay
  await sleep(300);
  await settle(env.flush);
  const purgeCalls = env.fetchCalls.filter((c) => c.url.endsWith('/api/message-rewind/purge'));
  assert.equal(purgeCalls.length, 1, 'source session purge should be attempted');
  assert.deepEqual(purgeCalls[0].body, { sessionId: 's1' });
});
