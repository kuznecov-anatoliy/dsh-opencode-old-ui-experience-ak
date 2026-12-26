/**
 * OpenCode Old UI — loopback compatibility bridge for the alternative toast engine.
 *
 * The locally modified dsh-desktop-notifications paints its own WPF banner and
 * expects a separate dsh-notify-link host: its popup reads %TEMP%/dsh-notify-link.json
 * for the GUI origin and POSTs { sessionId, title } to /__dsh-notify-link/open.
 * The unified package does not mount dsh-notify-link. This bridge fills that gap
 * only while the desktop engine is the selected toast engine:
 *
 *   - publishes dsh-notify-link.json with origin, pid, time, UI language/theme
 *     and the locale directory shipped at lib/host/notify/locale;
 *   - accepts POST /__dsh-notify-link/open (banner click) and the original
 *     POST /__dsh-notify/open;
 *   - speaks the same SSE/polling protocol as the dsh-notify host on
 *     /__dsh-notify/events, /pending, /locale and /beacon, so the vendored
 *     notify Client half can call uiWorkspace.openSession(sessionId).
 *
 * Session resolution follows dsh-notify: explicit id first, else a title
 * matched exactly or by a unique prefix (long titles are truncated by banners),
 * newest sessions first. The route is loopback-only: TCP peer 127.0.0.0/8 or ::1,
 * loopback Host header, no forwarding headers, no cross-site fetch and a
 * same-origin Origin when present. It never raises notifications itself.
 */
import { existsSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Cordis plugin name of the bridge child. */
export const name = 'opencode-old-ui-notify-bridge'

/** The only Host service required to publish routes and the origin marker. */
export const inject = ['webServer']

/** Channel consumed by the vendored dsh-notify Client transport. */
export const CHANNEL = '/__dsh-notify'
/** Channel posted to by the desktop WPF popup on click. */
export const LINK_CHANNEL = '/__dsh-notify-link'
/** Marker read by toast.ps1 (locale/theme) and popup.ps1 (origin). */
export const MARKER_NAME = 'dsh-notify-link.json'
/** Locale dictionaries of the vendored dsh-notify host, shared with the desktop PS scripts. */
export const LOCALE_DIR = fileURLToPath(new URL('../notify/locale/', import.meta.url)).replace(/[\\/]+$/, '')

const MAX_BODY_BYTES = 16 * 1024
const TITLE_SCAN_LIMIT = 40
const HEARTBEAT_MS = 20_000
const LOG_PREFIX = '[opencode-old-ui:notify-bridge]'

/** Loopback address test: 127.0.0.0/8 and ::1 (including IPv4-mapped form). */
export function isLoopbackAddress(address) {
  if (typeof address !== 'string') return false
  const normalized = address.startsWith('::ffff:') ? address.slice('::ffff:'.length) : address
  if (normalized === '::1') return true
  return /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(normalized)
}

/** Whether a request came from this machine and from a same-origin caller. */
export function isLoopbackRequest(request) {
  if (!isLoopbackAddress(request?.socket?.remoteAddress)) return false
  const headers = request?.headers
  if (headers === undefined || headers === null) return false
  for (const header of ['x-forwarded-for', 'x-forwarded-host', 'x-real-ip', 'forwarded']) {
    if (headers[header] !== undefined) return false
  }
  const host = headers.host
  if (typeof host !== 'string' || host.length === 0) return false
  let hostUrl
  try {
    hostUrl = new URL('http://' + host)
  } catch {
    return false
  }
  const hostname = hostUrl.hostname
  if (!(hostname === 'localhost' || isLoopbackAddress(hostname) || hostname === '[::1]')) return false
  if (headers['sec-fetch-site'] === 'cross-site') return false
  const origin = headers.origin
  if (origin === undefined) return true
  try {
    return new URL(origin).host === hostUrl.host
  } catch {
    return false
  }
}

function sendJson(response, status, body) {
  const text = JSON.stringify(body) + '\n'
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': 'same-origin',
  })
  response.end(text)
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    request.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error('body too large'))
        request.destroy?.()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim()
      if (text === '') {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(text))
      } catch (error) {
        reject(error)
      }
    })
    request.on('error', reject)
  })
}

function normalizeTitle(value) {
  if (typeof value !== 'string') return ''
  return value.replace(/\s+/g, ' ').trim().toLowerCase()
}

/**
 * Create the bridge state machine. Network listening is owned by Cordis; tests
 * can drive handler(request, response) with in-memory request/response doubles
 * and a throwaway markerPath.
 */
export function createNotifyBridge({
  origin = '',
  getSessionQuery = () => undefined,
  localeDir = LOCALE_DIR,
  markerPath = join(tmpdir(), MARKER_NAME),
  now = () => Date.now(),
  pid = process.pid,
} = {}) {
  let disposed = false
  let lang = ''
  let uiTheme = ''
  const queue = []
  const streams = new Set()
  const counters = {
    opens: 0,
    beacons: 0,
    resolved: 0,
    unresolved: 0,
    streamed: 0,
    lastTitle: '',
    lastSessionId: '',
    lastHref: '',
    lastEvent: '',
    lastError: '',
    locales: '',
  }

  const writeMarker = () => {
    if (disposed) return false
    try {
      // Same shape the desktop snapshot expects from dsh-notify-link; origin,
      // lang, theme and localeDir are all consumed by its PS scripts.
      writeFileSync(markerPath, JSON.stringify({ origin, pid, at: now(), lang, theme: uiTheme, localeDir }), 'utf8')
      return true
    } catch {
      return false
    }
  }

  const removeMarker = () => {
    try {
      rmSync(markerPath, { force: true })
    } catch {
      /* best effort */
    }
  }

  const writeStream = (response, chunk) => {
    try {
      response.write(chunk)
    } catch {
      /* peer gone; close handler removes it */
    }
  }

  /** Keep SSE connections alive; a failed write is ignored (the close handler removes dead streams). */
  const pingStreams = () => {
    for (const response of streams) writeStream(response, ': ping\n\n')
  }

  const broadcast = (payload) => {
    if (streams.size === 0) return false
    const data = 'data: ' + JSON.stringify(payload) + '\n\n'
    for (const response of streams) writeStream(response, data)
    counters.streamed += streams.size
    return true
  }

  /** Title fallback copied from dsh-notify: exact folded title, or unique prefix of >= 8 chars. */
  const resolveTitle = async (title) => {
    let query
    try {
      query = getSessionQuery()
    } catch {
      query = undefined
    }
    if (query === undefined || query === null || typeof query.listSessions !== 'function') return undefined
    const wanted = normalizeTitle(title)
    if (wanted === '' || wanted === 'dsh') return undefined
    let records
    try {
      records = await query.listSessions()
    } catch (error) {
      counters.lastError = 'listSessions: ' + String(error)
      return undefined
    }
    if (!Array.isArray(records) || records.length === 0) return undefined
    const ids = records
      .slice(0, TITLE_SCAN_LIMIT)
      .map((record) => record?.header?.id)
      .filter((id) => typeof id === 'string' && id !== '')
    if (ids.length === 0) return undefined
    let observations
    try {
      observations = await query.readTitleSnapshots(ids)
    } catch (error) {
      counters.lastError = 'readTitleSnapshots: ' + String(error)
      return undefined
    }
    if (!Array.isArray(observations)) return undefined
    const entries = []
    for (const observation of observations) {
      if (observation?.status !== 'fulfilled') continue
      const candidate = observation?.value?.title?.title
      if (typeof candidate !== 'string' || candidate === '') continue
      entries.push({ sessionId: observation.sessionId, normalized: normalizeTitle(candidate) })
    }
    const exact = entries.find((entry) => entry.normalized === wanted)
    if (exact !== undefined) return exact.sessionId
    const prefix = wanted.replace(/…$/, '').trim()
    if (prefix.length >= 8) {
      const partial = entries.filter((entry) => entry.normalized.startsWith(prefix))
      if (partial.length === 1) return partial[0].sessionId
    }
    return undefined
  }

  const materialize = async (item) => {
    if (typeof item?.sessionId === 'string' && item.sessionId !== '') {
      counters.resolved += 1
      return { sessionId: item.sessionId }
    }
    const sessionId = await resolveTitle(item?.title)
    if (sessionId === undefined) {
      counters.unresolved += 1
      return {}
    }
    counters.resolved += 1
    return { sessionId }
  }

  const flushQueue = async (response) => {
    while (queue.length > 0) {
      if (disposed) return
      const value = await materialize(queue.shift())
      if (typeof value.sessionId !== 'string') continue
      writeStream(response, 'data: ' + JSON.stringify(value) + '\n\n')
      counters.streamed += 1
    }
  }

  const handle = async (request, response) => {
    if (!isLoopbackRequest(request)) {
      sendJson(response, 403, { ok: false, error: 'loopback same-origin requests only' })
      return
    }
    let pathname = ''
    try {
      pathname = new URL(request.url ?? '/', 'http://localhost').pathname
    } catch {
      sendJson(response, 400, { ok: false, error: 'bad url' })
      return
    }
    try {
      if (pathname === LINK_CHANNEL + '/open' || pathname === CHANNEL + '/open') {
        if (request.method !== 'POST') {
          sendJson(response, 405, { ok: false, error: 'POST required' })
          return
        }
        const body = await readJson(request)
        const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : ''
        const title = typeof body?.title === 'string' ? body.title.trim() : ''
        if (sessionId === '' && title === '') {
          sendJson(response, 400, { ok: false, error: 'sessionId or title required' })
          return
        }
        const item = sessionId === '' ? { title } : { sessionId }
        counters.opens += 1
        counters.lastTitle = title
        counters.lastSessionId = sessionId
        sendJson(response, 200, { ok: true, queued: streams.size === 0 })
        if (streams.size === 0) {
          queue.push(item)
        } else {
          const value = await materialize(item)
          if (typeof value.sessionId === 'string') {
            if (streams.size === 0) queue.push({ sessionId: value.sessionId })
            else broadcast(value)
          }
        }
        return
      }

      if (pathname === CHANNEL + '/events') {
        if (request.method !== 'GET') {
          sendJson(response, 405, { ok: false, error: 'GET required' })
          return
        }
        response.writeHead(200, {
          'content-type': 'text/event-stream; charset=utf-8',
          'cache-control': 'no-store, no-transform',
          connection: 'keep-alive',
          'x-accel-buffering': 'no',
        })
        response.write(': connected\n\n')
        streams.add(response)
        const cleanup = () => {
          streams.delete(response)
        }
        request.on?.('close', cleanup)
        response.on?.('close', cleanup)
        await flushQueue(response)
        return
      }

      if (pathname === CHANNEL + '/pending') {
        if (request.method !== 'POST' && request.method !== 'GET') {
          sendJson(response, 405, { ok: false, error: 'POST or GET required' })
          return
        }
        if (queue.length === 0) {
          sendJson(response, 200, {})
          return
        }
        const value = await materialize(queue.shift())
        sendJson(response, 200, value)
        return
      }

      if (pathname === CHANNEL + '/beacon') {
        if (request.method !== 'POST') {
          sendJson(response, 405, { ok: false, error: 'POST required' })
          return
        }
        const body = await readJson(request)
        counters.beacons += 1
        if (typeof body?.href === 'string') counters.lastHref = body.href.slice(0, 300)
        if (typeof body?.event === 'string') {
          const detail = typeof body?.detail === 'string' ? body.detail : ''
          counters.lastEvent = (body.event + (detail === '' ? '' : ' ' + detail)).slice(0, 400)
          if (body.event === 'open-failed' || body.event === 'no-workspace') counters.lastError = detail.slice(0, 400)
        }
        sendJson(response, 200, { ok: true })
        return
      }

      if (pathname === CHANNEL + '/locale') {
        if (request.method !== 'POST') {
          sendJson(response, 405, { ok: false, error: 'POST required' })
          return
        }
        const body = await readJson(request)
        const active = typeof body?.active === 'string' ? body.active.trim().slice(0, 32) : ''
        const theme = typeof body?.theme === 'string' ? body.theme.trim().toLowerCase() : ''
        const locales = Array.isArray(body?.locales)
          ? body.locales.filter((id) => typeof id === 'string' && id !== '').slice(0, 40)
          : []
        let changed = false
        if (active !== '') {
          lang = active
          counters.locales = locales.join(',')
          changed = true
        }
        if (theme === 'dark' || theme === 'light') {
          uiTheme = theme
          changed = true
        }
        if (changed && !disposed) writeMarker()
        sendJson(response, 200, { ok: true, lang, theme: uiTheme })
        return
      }

      if (pathname === CHANNEL + '/state') {
        sendJson(response, 200, {
          ok: true,
          bridge: name,
          origin,
          disposed,
          queued: queue.length,
          streams: streams.size,
          lang,
          uiTheme,
          localeDir,
          markerPath,
          counters: { ...counters },
        })
        return
      }

      sendJson(response, 404, { ok: false, error: 'not found' })
    } catch (error) {
      counters.lastError = String(error)
      sendJson(response, 400, { ok: false, error: String(error) })
    }
  }

  const handler = (request, response) => handle(request, response)
  const dispose = () => {
    if (disposed) return
    disposed = true
    queue.length = 0
    for (const response of streams) {
      try {
        response.end()
      } catch {
        /* ignore */
      }
    }
    streams.clear()
    removeMarker()
  }
  return {
    handler,
    writeMarker,
    removeMarker,
    pingStreams,
    dispose,
    getState: () => ({ disposed, queued: queue.length, streams: streams.size, lang, uiTheme, localeDir, markerPath, counters: { ...counters } }),
  }
}

/**
 * One shared heartbeat for the bridge, exported so tests can inject a short interval.
 * Every tick pings active SSE streams (like the original dsh-notify host) and restores
 * the temp marker if a cleaner or crash removed it. Returns the stop function.
 */
export function startBridgeHeartbeat(bridge, intervalMs = HEARTBEAT_MS) {
  const heartbeat = setInterval(() => {
    bridge.pingStreams()
    try {
      if (!existsSync(bridge.getState().markerPath)) bridge.writeMarker()
    } catch {
      /* marker restoration is best effort */
    }
  }, intervalMs)
  heartbeat.unref?.()
  return () => clearInterval(heartbeat)
}

/** Host body: publish routes and the marker/heartbeat for as long as this fiber lives. */
export function apply(ctx) {
  let origin = ''
  try {
    origin = String(ctx.webServer?.getOrigin?.() ?? '')
  } catch {
    origin = ''
  }
  const bridge = createNotifyBridge({
    origin,
    getSessionQuery: () => ctx.get('sessionQuery'),
  })
  ctx.effect(() => {
    bridge.writeMarker()
    const stopHeartbeat = startBridgeHeartbeat(bridge)
    return () => {
      stopHeartbeat()
      bridge.dispose()
    }
  }, 'opencode-old-ui: notify bridge marker and SSE ping')
  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: CHANNEL, handler: bridge.handler, auth: 'anonymous' }),
    'opencode-old-ui: notify bridge transport',
  )
  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: LINK_CHANNEL, handler: bridge.handler, auth: 'anonymous' }),
    'opencode-old-ui: notify bridge popup click',
  )
  try {
    ctx.logger?.info?.(LOG_PREFIX + ' mounted (desktop toast click bridge)')
  } catch {
    /* logging is optional */
  }
}
