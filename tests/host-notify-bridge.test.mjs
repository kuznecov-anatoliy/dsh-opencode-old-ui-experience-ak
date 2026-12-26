import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  CHANNEL,
  LINK_CHANNEL,
  LOCALE_DIR,
  MARKER_NAME,
  createNotifyBridge,
  startBridgeHeartbeat,
  isLoopbackAddress,
  isLoopbackRequest,
  name as bridgeName,
  inject as bridgeInject,
} from '../lib/host/notify-bridge/index.js'

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-old-ui-bridge-test-'))
after(() => fs.rmSync(tempRoot, { recursive: true, force: true }))
let counter = 0
const ORIGIN = 'http://127.0.0.1:53610'
const NOW = 1700000000000
const PID = 4242

class FakeRequest extends EventEmitter {
  constructor({ method = 'GET', url = '/', remoteAddress = '127.0.0.1', headers = {} } = {}) {
    super()
    this.method = method
    this.url = url
    this.socket = { remoteAddress }
    this.headers = { host: '127.0.0.1:53610', ...headers }
    this.destroyed = false
  }
  destroy() {
    this.destroyed = true
  }
}

class FakeResponse extends EventEmitter {
  constructor() {
    super()
    this.status = null
    this.headers = null
    this.chunks = []
    this.ended = false
  }
  writeHead(status, headers) {
    this.status = status
    this.headers = headers
    return this
  }
  write(chunk) {
    if (this.ended) throw new Error('write after end')
    this.chunks.push(String(chunk))
    return true
  }
  end(chunk) {
    if (chunk !== undefined) this.chunks.push(String(chunk))
    this.ended = true
    return this
  }
  get body() { return this.chunks.join('') }
  get json() { return JSON.parse(this.body) }
}

function send(bridge, { method = 'GET', url = '/', body } = {}) {
  const req = new FakeRequest({ method, url, ...(send.overrides ?? {}) })
  const res = new FakeResponse()
  const promise = bridge.handler(req, res)
  if (body !== undefined) {
    queueMicrotask(() => {
      req.emit('data', Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)))
      req.emit('end')
    })
  }
  return { req, res, promise }
}

function makeBridge(overrides = {}) {
  const id = ++counter
  return createNotifyBridge({
    origin: ORIGIN,
    markerPath: path.join(tempRoot, 'marker-' + id + '.json'),
    now: () => NOW,
    pid: PID,
    ...overrides,
  })
}

function makeQuery(entries) {
  const byId = new Map(entries.map((entry) => [entry.id, entry.title]))
  return {
    async listSessions() {
      return entries.map((entry) => ({ header: { id: entry.id } }))
    },
    async readTitleSnapshots(ids) {
      return ids.map((id) => byId.has(id)
        ? { sessionId: id, status: 'fulfilled', value: { title: { title: byId.get(id) } } }
        : { sessionId: id, status: 'rejected' })
    },
  }
}

test('bridge module exports and bundled locale directory', () => {
  assert.equal(bridgeName, 'opencode-old-ui-notify-bridge')
  assert.deepEqual(bridgeInject, ['webServer'])
  assert.equal(CHANNEL, '/__dsh-notify')
  assert.equal(LINK_CHANNEL, '/__dsh-notify-link')
  assert.equal(MARKER_NAME, 'dsh-notify-link.json')
  assert.ok(path.normalize(LOCALE_DIR).endsWith(path.join('notify', 'locale')))
  for (const file of ['notify.ru.json', 'notify.en.json', 'ru.json', 'en.json']) {
    assert.equal(fs.existsSync(path.join(LOCALE_DIR, file)), true, file)
  }
  const ru = JSON.parse(fs.readFileSync(path.join(LOCALE_DIR, 'notify.ru.json'), 'utf8'))
  assert.equal(typeof ru['notify.approval'], 'string')
})

test('loopback fence rejects remote, forwarded, cross-site and foreign-host calls', async () => {
  const bridge = makeBridge()
  assert.equal(isLoopbackAddress('127.0.0.1'), true)
  assert.equal(isLoopbackAddress('127.8.9.10'), true)
  assert.equal(isLoopbackAddress('::1'), true)
  assert.equal(isLoopbackAddress('::ffff:127.0.0.1'), true)
  assert.equal(isLoopbackAddress('192.168.1.2'), false)
  assert.equal(isLoopbackAddress('127.0.0.1.evil'), false)
  assert.equal(isLoopbackAddress('[::1]'), false)

  const request = (overrides) => ({ socket: { remoteAddress: '127.0.0.1' }, headers: { host: '127.0.0.1:53610' }, ...overrides })
  assert.equal(isLoopbackRequest(request({})), true)
  assert.equal(isLoopbackRequest(request({ headers: { host: 'localhost:53610', origin: 'http://localhost:53610' } })), true)
  assert.equal(isLoopbackRequest(request({ headers: { host: '[::1]:53610', origin: 'http://[::1]:53610' } })), true)
  assert.equal(isLoopbackRequest(request({ socket: { remoteAddress: '10.0.0.8' } })), false)
  assert.equal(isLoopbackRequest(request({ headers: { host: '127.0.0.1:53610', 'x-forwarded-for': '127.0.0.1' } })), false)
  assert.equal(isLoopbackRequest(request({ headers: { host: '127.0.0.1:53610', forwarded: 'for=127.0.0.1' } })), false)
  assert.equal(isLoopbackRequest(request({ headers: { host: 'evil.example:53610' } })), false)
  assert.equal(isLoopbackRequest(request({ headers: {} })), false)
  assert.equal(isLoopbackRequest(request({ headers: { host: '127.0.0.1:53610', 'sec-fetch-site': 'cross-site' } })), false)
  assert.equal(isLoopbackRequest(request({ headers: { host: '127.0.0.1:53610', origin: 'http://evil.example' } })), false)
  assert.equal(isLoopbackRequest(request({ headers: { host: '127.0.0.1:53610', origin: 'null' } })), false)

  const rejected = [
    { remoteAddress: '10.0.0.8' },
    { headers: { 'x-forwarded-for': '127.0.0.1' } },
    { headers: { 'x-real-ip': '127.0.0.1' } },
    { headers: { host: 'evil.example:53610' } },
    { headers: { host: '127.0.0.1:53610', origin: 'http://evil.example' } },
    { headers: { host: '127.0.0.1:53610', 'sec-fetch-site': 'cross-site' } },
  ]
  for (const override of rejected) {
    send.overrides = override
    const call = send(bridge, { method: 'POST', url: LINK_CHANNEL + '/open', body: { sessionId: 'session-evil' } })
    await call.promise
    assert.equal(call.res.status, 403, JSON.stringify(override))
    assert.equal(call.res.json.ok, false)
  }
  send.overrides = undefined
  const state = bridge.getState()
  assert.equal(state.counters.opens, 0, 'rejected requests must not open or queue anything')
  assert.equal(state.queued, 0)
  assert.equal(state.streams, 0)
  // Allowed same-origin diagnostic, wrong methods and unknown route.
  let call = send(bridge, { method: 'GET', url: CHANNEL + '/state' })
  await call.promise
  assert.equal(call.res.status, 200)
  assert.equal(call.res.json.bridge, bridgeName)
  assert.equal(call.res.json.origin, ORIGIN)
  call = send(bridge, { method: 'GET', url: LINK_CHANNEL + '/open' })
  await call.promise
  assert.equal(call.res.status, 405)
  call = send(bridge, { method: 'POST', url: LINK_CHANNEL + '/open', body: {} })
  await call.promise
  assert.equal(call.res.status, 400)
  call = send(bridge, { method: 'POST', url: LINK_CHANNEL + '/open', body: '{not json' })
  await call.promise
  assert.equal(call.res.status, 400)
  call = send(bridge, { method: 'POST', url: CHANNEL + '/reload', body: {} })
  await call.promise
  assert.equal(call.res.status, 404, 'bridge has no harmful reload/self-test endpoint')
  call = send(bridge, { method: 'GET', url: CHANNEL + '/nope' })
  await call.promise
  assert.equal(call.res.status, 404)
  bridge.dispose()
})

test('popup click queues {sessionId}; /pending drains it exactly once', async () => {
  const bridge = makeBridge()
  let call = send(bridge, { method: 'POST', url: LINK_CHANNEL + '/open', body: { sessionId: '  session-abc  ', title: 'ignored because id wins' } })
  await call.promise
  assert.equal(call.res.status, 200)
  assert.equal(call.res.headers['content-type'], 'application/json; charset=utf-8')
  assert.equal(call.res.headers['cache-control'], 'no-store')
  assert.deepEqual(call.res.json, { ok: true, queued: true })
  let state = bridge.getState()
  assert.equal(state.queued, 1)
  assert.equal(state.counters.opens, 1)
  assert.equal(state.counters.lastSessionId, 'session-abc')
  // Original dsh-notify channel accepts the same open payload.
  call = send(bridge, { method: 'POST', url: CHANNEL + '/open', body: { sessionId: 'session-def' } })
  await call.promise
  assert.equal(call.res.status, 200)
  assert.equal(bridge.getState().queued, 2)
  call = send(bridge, { method: 'POST', url: CHANNEL + '/pending', body: {} })
  await call.promise
  assert.equal(call.res.status, 200)
  assert.deepEqual(call.res.json, { sessionId: 'session-abc' })
  assert.equal(bridge.getState().queued, 1)
  call = send(bridge, { method: 'GET', url: CHANNEL + '/pending' })
  await call.promise
  assert.deepEqual(call.res.json, { sessionId: 'session-def' })
  call = send(bridge, { method: 'POST', url: CHANNEL + '/pending', body: {} })
  await call.promise
  assert.deepEqual(call.res.json, {})
  state = bridge.getState()
  assert.equal(state.queued, 0)
  assert.equal(state.counters.resolved, 2)
  bridge.dispose()
})

test('SSE transport receives broadcast open events while pending remains the fallback', async () => {
  const bridge = makeBridge()
  let sse = send(bridge, { method: 'GET', url: CHANNEL + '/events?v=6' })
  await sse.promise
  assert.equal(sse.res.status, 200)
  assert.equal(sse.res.headers['content-type'], 'text/event-stream; charset=utf-8')
  assert.equal(sse.res.headers['cache-control'], 'no-store, no-transform')
  assert.equal(sse.res.headers.connection, 'keep-alive')
  assert.equal(sse.res.ended, false)
  assert.ok(sse.res.body.startsWith(': connected'))
  assert.equal(bridge.getState().streams, 1)
  let call = send(bridge, { method: 'POST', url: LINK_CHANNEL + '/open', body: { sessionId: 'session-stream' } })
  await call.promise
  assert.deepEqual(call.res.json, { ok: true, queued: false })
  assert.ok(sse.res.body.includes('data: ' + JSON.stringify({ sessionId: 'session-stream' }) + '\n\n'))
  assert.equal(bridge.getState().queued, 0)
  assert.equal(bridge.getState().counters.streamed, 1)
  // A second listener is also notified.
  const second = send(bridge, { method: 'GET', url: CHANNEL + '/events' })
  await second.promise
  call = send(bridge, { method: 'POST', url: LINK_CHANNEL + '/open', body: { sessionId: 'session-both' } })
  await call.promise
  assert.ok(sse.res.body.includes('session-both'))
  assert.ok(second.res.body.includes('session-both'))
  assert.equal(bridge.getState().streams, 2)
  // Client disconnect removes the stream; the next open is queued for /pending.
  sse.req.emit('close')
  second.req.emit('close')
  assert.equal(bridge.getState().streams, 0)
  call = send(bridge, { method: 'POST', url: CHANNEL + '/open', body: { sessionId: 'session-later' } })
  await call.promise
  assert.deepEqual(call.res.json, { ok: true, queued: true })
  call = send(bridge, { method: 'POST', url: CHANNEL + '/pending', body: {} })
  await call.promise
  assert.deepEqual(call.res.json, { sessionId: 'session-later' })
  bridge.dispose()
})

test('title fallback: exact folded match, unique >=8-char prefix, ambiguity and short prefixes rejected', async () => {
  const entries = [
    { id: 'session-new', title: 'Deployment Checklist for Windows' },
    { id: 'session-old', title: 'Other Chat' },
    { id: 'session-linux', title: 'Deployment Checklist for Linux' },
    { id: 'session-unique', title: 'Unique short title' },
    { id: 'session-ru', title: 'Отчёт по миграции' },
    { id: 'session-dsh', title: 'DSH' },
  ]
  const bridge = makeBridge({ getSessionQuery: () => makeQuery(entries) })
  const openTitle = async (title) => {
    let call = send(bridge, { method: 'POST', url: LINK_CHANNEL + '/open', body: { title } })
    await call.promise
    assert.equal(call.res.status, 200)
    call = send(bridge, { method: 'POST', url: CHANNEL + '/pending', body: {} })
    await call.promise
    return call.res.json
  }
  assert.deepEqual(await openTitle('Other Chat'), { sessionId: 'session-old' })
  assert.deepEqual(await openTitle('  oTHer   cHAT  '), { sessionId: 'session-old' })
  assert.deepEqual(await openTitle('Deployment Checklist for W…'), { sessionId: 'session-new' })
  assert.deepEqual(await openTitle('Отчёт по миграции'), { sessionId: 'session-ru' })
  assert.deepEqual(await openTitle('Deployment Checklist…'), {}, 'ambiguous prefix must not guess')
  assert.deepEqual(await openTitle('Uniq…'), {}, 'prefix shorter than 8 chars is not matched')
  assert.deepEqual(await openTitle('DSH'), {}, 'app fallback title is never resolved to a session')
  assert.deepEqual(await openTitle('No such conversation'), {})
  const state = bridge.getState()
  assert.equal(state.counters.resolved, 4)
  assert.equal(state.counters.unresolved, 4)
  // With a connected stream the resolved id is pushed immediately.
  const sse = send(bridge, { method: 'GET', url: CHANNEL + '/events?v=6' })
  await sse.promise
  const call = send(bridge, { method: 'POST', url: CHANNEL + '/open', body: { title: 'Other Chat' } })
  await call.promise
  assert.deepEqual(call.res.json, { ok: true, queued: false })
  assert.ok(sse.res.body.includes('data: ' + JSON.stringify({ sessionId: 'session-old' }) + '\n\n'))
  bridge.dispose()
})

test('marker and /locale: origin, localeDir, live language and theme for desktop PS scripts', async () => {
  const bridge = makeBridge()
  const marker = bridge.getState().markerPath
  assert.equal(fs.existsSync(marker), false)
  assert.equal(bridge.writeMarker(), true)
  let data = JSON.parse(fs.readFileSync(marker, 'utf8'))
  assert.deepEqual(data, { origin: ORIGIN, pid: PID, at: NOW, lang: '', theme: '', localeDir: LOCALE_DIR })
  let call = send(bridge, { method: 'POST', url: CHANNEL + '/locale', body: { active: 'ru', locales: ['ru', 'en'], theme: 'dark' } })
  await call.promise
  assert.equal(call.res.status, 200)
  assert.deepEqual(call.res.json, { ok: true, lang: 'ru', theme: 'dark' })
  data = JSON.parse(fs.readFileSync(marker, 'utf8'))
  assert.equal(data.lang, 'ru')
  assert.equal(data.theme, 'dark')
  assert.equal(data.origin, ORIGIN)
  assert.equal(data.localeDir, LOCALE_DIR)
  assert.equal(bridge.getState().lang, 'ru')
  assert.equal(bridge.getState().uiTheme, 'dark')
  // Invalid theme or empty language must not overwrite the known values.
  call = send(bridge, { method: 'POST', url: CHANNEL + '/locale', body: { active: '', locales: [], theme: 'blue' } })
  await call.promise
  assert.deepEqual(call.res.json, { ok: true, lang: 'ru', theme: 'dark' })
  call = send(bridge, { method: 'POST', url: CHANNEL + '/locale', body: { active: 'en', locales: ['en'], theme: 'light' } })
  await call.promise
  assert.deepEqual(call.res.json, { ok: true, lang: 'en', theme: 'light' })
  data = JSON.parse(fs.readFileSync(marker, 'utf8'))
  assert.equal(data.lang, 'en')
  assert.equal(data.theme, 'light')
  // Beacon diagnostics are accepted and the state never looks for a separate dsh-notify clientPath.
  call = send(bridge, { method: 'POST', url: CHANNEL + '/beacon', body: { href: 'http://127.0.0.1:53610/', event: 'open-failed', detail: 'boom' } })
  await call.promise
  assert.deepEqual(call.res.json, { ok: true })
  const state = bridge.getState()
  assert.equal(state.counters.beacons, 1)
  assert.equal(state.counters.lastHref, 'http://127.0.0.1:53610/')
  assert.equal(state.counters.lastEvent, 'open-failed boom')
  assert.equal(state.counters.lastError, 'boom')
  bridge.dispose()
})

test('dispose ends SSE streams, drops queued opens, removes the marker and becomes idempotent', async () => {
  const bridge = makeBridge()
  bridge.writeMarker()
  const marker = bridge.getState().markerPath
  const sse = send(bridge, { method: 'GET', url: CHANNEL + '/events' })
  await sse.promise
  assert.equal(sse.res.ended, false)
  let call = send(bridge, { method: 'POST', url: LINK_CHANNEL + '/open', body: { sessionId: 'session-live' } })
  await call.promise
  assert.equal(fs.existsSync(marker), true)
  assert.equal(bridge.getState().streams, 1)
  bridge.dispose()
  assert.equal(sse.res.ended, true)
  let state = bridge.getState()
  assert.equal(state.disposed, true)
  assert.equal(state.streams, 0)
  assert.equal(state.queued, 0)
  assert.equal(fs.existsSync(marker), false)
  assert.equal(bridge.writeMarker(), false)
  assert.equal(fs.existsSync(marker), false)
  bridge.dispose()
  assert.equal(fs.existsSync(marker), false)

  const queued = makeBridge()
  queued.writeMarker()
  call = send(queued, { method: 'GET', url: CHANNEL + '/events' })
  await call.promise
  call.req.emit('close')
  call = send(queued, { method: 'POST', url: LINK_CHANNEL + '/open', body: { title: 'Queued title' } })
  await call.promise
  assert.equal(queued.getState().queued, 1)
  queued.dispose()
  state = queued.getState()
  assert.equal(state.queued, 0)
  assert.equal(state.disposed, true)
  assert.equal(fs.existsSync(queued.getState().markerPath), false)
})

test('heartbeat pings active SSE streams, restores the marker and stops cleanly on dispose', async () => {
  const bridge = makeBridge()
  const marker = bridge.getState().markerPath
  assert.equal(bridge.writeMarker(), true)
  const sse = send(bridge, { method: 'GET', url: CHANNEL + '/events?v=6' })
  await sse.promise
  assert.equal(sse.res.ended, false)
  assert.equal(bridge.getState().streams, 1)
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const countPings = () => sse.res.body.split(': ping\n\n').length - 1
  const until = async (predicate, timeout = 1500) => {
    const start = Date.now()
    while (!predicate()) {
      if (Date.now() - start > timeout) throw new Error('heartbeat condition timeout')
      await sleep(4)
    }
  }
  assert.equal(countPings(), 0, 'no ping before the first heartbeat tick')
  const stopHeartbeat = startBridgeHeartbeat(bridge, 10)
  assert.equal(typeof stopHeartbeat, 'function')
  await until(() => countPings() >= 2)
  assert.ok(sse.res.body.startsWith(': connected'))
  assert.equal(sse.res.ended, false)
  assert.equal(bridge.getState().streams, 1, 'ping keeps the stream registered')
  // The same tick restores a marker removed by a cleaner/crash.
  fs.rmSync(marker, { force: true })
  assert.equal(fs.existsSync(marker), false)
  await until(() => fs.existsSync(marker))
  const restored = JSON.parse(fs.readFileSync(marker, 'utf8'))
  assert.equal(restored.origin, ORIGIN)
  assert.equal(restored.localeDir, LOCALE_DIR)
  assert.equal(restored.lang, '')
  // Production cleanup order: stop the interval, then dispose the bridge.
  stopHeartbeat()
  bridge.dispose()
  const pingsAtDispose = countPings()
  await sleep(45)
  assert.equal(countPings(), pingsAtDispose, 'no pings are written after heartbeat stopped and bridge disposed')
  assert.equal(sse.res.ended, true)
  assert.equal(bridge.getState().streams, 0)
  assert.equal(fs.existsSync(marker), false)
  // A write to an already-ended response is swallowed by pingStreams (no throw).
  const broken = makeBridge()
  const dead = send(broken, { method: 'GET', url: CHANNEL + '/events' })
  await dead.promise
  dead.res.end()
  assert.doesNotThrow(() => broken.pingStreams())
  broken.dispose()
})
