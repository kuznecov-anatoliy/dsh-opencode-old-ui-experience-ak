import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const SOURCE = readFileSync(new URL('../vendor/client/file-drag/client.js', import.meta.url), 'utf8')
const MIME = 'application/x-dsh-file-path'
const ROOT = 'C:/workspace'
const ABSOLUTE_PATH = ROOT + '/NOTES.md'
const RELATIVE_PATH = 'NOTES.md'
const SESSION_ID = 'session-file-drag-test'
const STYLE_ID = 'dsh-file-drag-style'

class FakeFile {
  constructor(parts, name, options) {
    this.parts = parts
    this.name = name
    this.type = options?.type ?? ''
  }
}

class FakeDataTransfer {
  constructor() {
    this.store = new Map()
    const files = []
    this.files = files
    this.items = { add: (file) => files.push(file) }
  }
  get types() { return [...this.store.keys()] }
  setData(type, value) { this.store.set(type, String(value)) }
  getData(type) { return this.store.get(type) ?? '' }
}

class FakeDragEvent {
  constructor(type, init) {
    this.type = type
    Object.assign(this, init)
  }
}

/**
 * Loads the shipped vendor snapshot (the same bytes checked by the client build)
 * with just enough browser surface to exercise drag, attachment and diagnose.
 */
function loadFileDrag({ readBytes }) {
  const registrations = []
  const calls = []
  const effects = []
  const listeners = new Map()
  const styles = new Map()
  const deliveries = []
  const rootHolder = { getAttribute: (name) => name === 'data-files-root' ? ROOT : null }
  const composerCard = {
    __reactFiber$releaseTest: { memoizedProps: { sessionId: SESSION_ID, inputActions: {} } },
    dispatchEvent(event) { deliveries.push(event); return true },
  }
  const document = {
    querySelector(selector) {
      if (selector === '[data-files-root]') return rootHolder
      if (selector === "[data-composer-card='true']") return composerCard
      return null
    },
    getElementById(id) { return styles.get(id) ?? null },
    createElement(tag) {
      return { tagName: tag.toUpperCase(), id: '', textContent: '', remove() { styles.delete(this.id) } }
    },
    head: { appendChild(node) { if (node.id !== '') styles.set(node.id, node) } },
    documentElement: { setAttribute() {}, removeAttribute() {} },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, [])
      listeners.get(type).push(fn)
    },
    removeEventListener(type, fn) {
      listeners.set(type, (listeners.get(type) ?? []).filter((candidate) => candidate !== fn))
    },
  }
  const windowObject = {
    __ModuleLoader__: { load(registration) { registrations.push(registration) } },
    addEventListener() {},
    removeEventListener() {},
  }
  const sandbox = {
    window: windowObject,
    document,
    console,
    localStorage: { getItem: () => 'attachment', setItem() {} },
    File: FakeFile,
    DataTransfer: FakeDataTransfer,
    DragEvent: FakeDragEvent,
  }
  vm.createContext(sandbox)
  new vm.Script(SOURCE, { filename: 'vendor-file-drag-client.js' }).runInContext(sandbox)
  assert.equal(registrations.length, 1)
  assert.equal(registrations[0].id, 'dsh-file-drag')
  const bytes = vm.runInContext('new Uint8Array([78, 79, 84, 69, 83])', sandbox)
  const plugin = registrations[0].factory((name) => {
    throw new Error('unexpected require: ' + name)
  })
  const ctx = {
    remote: {
      workspaceFiles: {
        readBytes(sessionId, locationOrPath, options) {
          calls.push({ sessionId, locationOrPath, options })
          return readBytes(sessionId, locationOrPath, options, bytes)
        },
      },
    },
    effect(fn) {
      const cleanup = fn()
      effects.push(cleanup)
      return cleanup
    },
  }
  plugin.apply(ctx)
  assert.ok(sandbox.__dshFileDrag, 'file-drag debug API is installed')
  return {
    api: sandbox.__dshFileDrag,
    bytes,
    calls,
    deliveries,
    fire(type, event) {
      for (const fn of [...(listeners.get(type) ?? [])]) fn(event)
    },
    dispose() {
      for (const cleanup of effects) if (typeof cleanup === 'function') cleanup()
      assert.equal(styles.has(STYLE_ID), false, 'cleanup removes active styles')
    },
  }
}

test('file-drag diagnose reads through DSH 0.4 WorkspaceLocation without a legacy call', async () => {
  const host = loadFileDrag({
    readBytes(_sessionId, locationOrPath) {
      if (typeof locationOrPath === 'string') {
        return { ok: false, error: { code: 'gateway/bad-request' } }
      }
      return { ok: true, value: { data: host.bytes } }
    },
  })
  try {
    const result = await host.api.diagnose(RELATIVE_PATH)
    assert.equal(result.ok, true)
    assert.equal(result.byteLength, 5)
    assert.equal(result.sessionId, SESSION_ID)
    assert.equal(host.calls.length, 1)
    assert.equal(host.calls[0].sessionId, SESSION_ID)
    assert.equal(typeof host.calls[0].locationOrPath, 'object')
    assert.equal(host.calls[0].locationOrPath.path, ABSOLUTE_PATH)
    assert.deepEqual({ ...host.calls[0].options }, {})
  } finally {
    host.dispose()
  }
})

test('file-drag falls back to the DSH 0.3 relative-path read when the new call throws or returns an error', async () => {
  for (const rejection of ['throw', 'structured-error']) {
    const host = loadFileDrag({
      readBytes(_sessionId, locationOrPath) {
        if (typeof locationOrPath !== 'string') {
          if (rejection === 'throw') throw new TypeError('legacy readBytes expects a relative path')
          return { ok: false, error: { code: 'gateway/bad-request' } }
        }
        return { ok: true, value: { data: host.bytes } }
      },
    })
    try {
      const result = await host.api.diagnose(RELATIVE_PATH)
      assert.equal(result.ok, true, rejection)
      assert.equal(result.byteLength, 5)
      assert.equal(host.calls.length, 2, rejection)
      assert.equal(host.calls[0].locationOrPath.path, ABSOLUTE_PATH)
      assert.equal(host.calls[1].locationOrPath, RELATIVE_PATH)
      assert.equal(host.calls[1].sessionId, SESSION_ID)
      assert.deepEqual({ ...host.calls[1].options }, {})
    } finally {
      host.dispose()
    }
  }
})

test('file-drag attachment drag carries the captured absolute path and reads the row bytes through DSH 0.4', async () => {
  const host = loadFileDrag({
    readBytes(_sessionId, locationOrPath) {
      if (typeof locationOrPath === 'string') {
        return { ok: false, error: { code: 'gateway/bad-request' } }
      }
      return { ok: true, value: { data: host.bytes } }
    },
  })
  try {
    const row = {
      attrs: { 'data-files-entry': 'file', 'data-files-path': ABSOLUTE_PATH },
      getAttribute(name) { return this.attrs[name] ?? null },
      closest(selector) { return selector === '[data-files-entry][data-files-path]' ? this : null },
      setAttribute(name, value) { this.attrs[name] = String(value) },
    }
    const transfer = new FakeDataTransfer()
    host.fire('dragstart', { target: row, dataTransfer: transfer })
    assert.deepEqual(JSON.parse(transfer.getData(MIME)), {
      path: RELATIVE_PATH,
      absolutePath: ABSOLUTE_PATH,
      type: 'file',
    })
    assert.equal(transfer.getData('text/plain'), '@' + RELATIVE_PATH)
    host.fire('drop', {
      target: row,
      dataTransfer: transfer,
      altKey: false,
      preventDefault() {},
      stopPropagation() {},
    })
    for (let tick = 0; tick < 50 && host.deliveries.length === 0; tick += 1) {
      await new Promise((resolve) => setImmediate(resolve))
    }
    assert.equal(host.calls.length, 1)
    assert.equal(host.calls[0].sessionId, SESSION_ID)
    assert.equal(host.calls[0].locationOrPath.path, ABSOLUTE_PATH)
    assert.equal(host.deliveries.length, 1)
    assert.equal(host.deliveries[0].type, 'drop')
    assert.equal(host.deliveries[0].dataTransfer.files[0].name, RELATIVE_PATH)
    assert.equal(host.deliveries[0].dataTransfer.files[0].parts[0], host.bytes)
  } finally {
    host.dispose()
  }
})
