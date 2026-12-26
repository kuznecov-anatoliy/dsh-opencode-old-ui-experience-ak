/**
 * dsh-notify — Host half.
 *
 * Owns both halves of the desktop notification experience:
 *
 *   1. Delivery. `lib/notify.js` listens to the DSH events that wait for a
 *      human, composes "<session title>" + "<what happened>" and runs
 *      `lib/toast.ps1`, which paints the DSH-styled banner. This is why the
 *      bundle no longer patches `dsh-desktop-notifications`.
 *   2. Click-through. The banner is a separate process, so it cannot call a
 *      Client service. It posts `{ sessionId }` (or `{ title }`) to
 *      `POST /__dsh-notify/open`; the Client half keeps one
 *      Server-Sent-Events connection to `GET /__dsh-notify/events` and
 *      calls `uiWorkspace.openSession(...)` for every id it receives.
 *
 * SSE is used instead of polling because Chromium throttles page timers while
 * the window is covered or minimized — exactly the moment a notification click
 * arrives. Network events are not throttled that way.
 *
 * A title is used when a notifying half is too old to send a session id: titles
 * are folded through `sessionQuery` and matched newest-first, with a prefix
 * match because the banner truncates long titles with an ellipsis.
 *
 * The route is fenced like the shipped diagnostic routes: loopback TCP peer, a
 * loopback `Host` header, no forwarding headers, no cross-site fetch, and a
 * same-origin `Origin` when one is present.
 */

import { existsSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * The delivery half is a normal single-instance import. The bundle removes the
 * original cache-busting query so repeated mounts never accumulate modules.
 */
import * as notify from './lib/notify.js'

/** Settings document DSH serves for this row. */
export const Config = notify.Config

/** Most recent row configuration, so the exported self-test uses real settings. */
let liveConfig = {}

/** Notification counters of the live mount, surfaced by `GET /state`. */
let liveState = { spawns: 0 }

/** Reports the live UI colour scheme, so the exported self-test gets the theme right. */
let liveUiTheme = () => ''

/** Route prefix owned by this plugin. */
export const CHANNEL = '/__dsh-notify'

/** Client module id of the unified bundle that hosts the vendored notify transport. */
export const CLIENT_ID = 'dsh-opencode-old-ui-experience-ak'

/** Where the origin is published for the external banner process. */
export const MARKER_PATH = join(tmpdir(), 'dsh-notify.json')

/** Dictionaries the banner reads for its own label words. */
export const LOCALE_DIR = fileURLToPath(new URL('./locale/', import.meta.url)).replace(/[\\/]+$/, '')

/** Largest accepted request body; a request is a title and an id. */
const MAX_BODY_BYTES = 16 * 1024

/** Sessions examined when a title has to be resolved; newest first. */
const TITLE_SCAN_LIMIT = 40

/** Comment line that keeps an idle SSE connection alive. */
const HEARTBEAT_MS = 20_000

export const inject = ['webServer']

/**
 * Loopback address test.
 *
 * @param address - `socket.remoteAddress`.
 * @returns true for 127.0.0.0/8 and ::1.
 */
function isLoopbackAddress(address) {
  if (typeof address !== 'string') return false
  const normalized = address.startsWith('::ffff:') ? address.slice('::ffff:'.length) : address
  if (normalized === '::1') return true
  return /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(normalized)
}

/**
 * Whether the request came from this machine and from a same-origin caller.
 *
 * @param request - incoming Host request.
 * @returns true when the request may drive the plugin.
 */
function isLoopbackRequest(request) {
  if (!isLoopbackAddress(request?.socket?.remoteAddress)) return false
  const headers = request?.headers
  if (headers === undefined || headers === null) return false
  for (const name of ['x-forwarded-for', 'x-forwarded-host', 'x-real-ip', 'forwarded']) {
    if (headers[name] !== undefined) return false
  }
  const host = headers.host
  if (typeof host !== 'string' || host.length === 0) return false
  let hostUrl
  try {
    hostUrl = new URL(`http://${host}`)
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

/**
 * Write a JSON response.
 *
 * @param response - outgoing response.
 * @param status - HTTP status.
 * @param body - JSON-serializable body.
 */
function sendJson(response, status, body) {
  const text = `${JSON.stringify(body)}\n`
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': 'same-origin',
  })
  response.end(text)
}

/**
 * Read a bounded JSON request body.
 *
 * @param request - incoming request.
 * @returns parsed body, or `{}` for an empty body.
 */
function readJson(request) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    request.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error('body too large'))
        request.destroy()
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

/**
 * Normalize one title for comparison.
 *
 * @param value - raw title.
 * @returns lower-case, whitespace-collapsed text.
 */
function normalizeTitle(value) {
  if (typeof value !== 'string') return ''
  return value.replace(/\s+/g, ' ').trim().toLowerCase()
}

/**
 * Host body.
 *
 * @param ctx - Host root context.
 */
export function apply(ctx, config) {
  liveConfig = config !== null && typeof config === 'object' ? config : {}
  liveState = {
    spawns: 0,
    fired: 0,
    lastKind: '',
    lastTitle: '',
    lastBody: '',
    lastSessionId: '',
    lastTheme: '',
    lastError: '',
    mounted: false,
  }
  /** Requests that arrived while no Client was connected. */
  const queue = []
  /** Open SSE responses. */
  const streams = new Set()
  /** Counters shown by `GET /state`. */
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
    lastStreamVersion: '',
    lastError: '',
    lang: '',
    locales: '',
  }
  let disposed = false
  /** UI locale reported by the Client half; empty until one connects. */
  let lang = ''
  /** Resolved UI colour scheme (`dark` / `light`) reported by the Client half. */
  let uiTheme = ''

  const origin = (() => {
    try {
      return ctx.webServer.getOrigin()
    } catch {
      return ''
    }
  })()

  /**
   * Publish what the banner process needs. Writing the UI locale here — not
   * into the environment of a process this plugin does not spawn — is what
   * lets the banner label itself before any page has connected.
   */
  const writeMarker = () => {
    try {
      const body = { origin, pid: process.pid, at: Date.now(), lang, theme: uiTheme, localeDir: LOCALE_DIR }
      writeFileSync(MARKER_PATH, JSON.stringify(body), 'utf8')
    } catch {
      /* the banner simply cannot reach us; the click falls back to focus */
    }
  }

  ctx.effect(() => {
    writeMarker()
    return () => {
      try {
        rmSync(MARKER_PATH, { force: true })
      } catch {
        /* ignore */
      }
    }
  }, 'dsh-notify: origin marker')

  /** Write one chunk to an SSE response without letting it throw. */
  const writeStream = (response, chunk) => {
    try {
      response.write(chunk)
    } catch {
      /* the peer is gone; 'close' removes it */
    }
  }

  /** Send one payload to every connected Client half. */
  const broadcast = (payload) => {
    if (streams.size === 0) return false
    const data = `data: ${JSON.stringify(payload)}\n\n`
    for (const response of streams) writeStream(response, data)
    counters.streamed += streams.size
    return true
  }

  /**
   * Resolve a notification title to a session id through the query service.
   *
   * @param title - banner title, possibly truncated with an ellipsis.
   * @returns the matching session id, or undefined.
   */
  const resolveTitle = async (title) => {
    const query = ctx.get('sessionQuery')
    if (query === undefined || typeof query.listSessions !== 'function') return undefined
    const wanted = normalizeTitle(title)
    if (wanted === '' || wanted === 'dsh') return undefined

    let records
    try {
      records = await query.listSessions()
    } catch (error) {
      counters.lastError = `listSessions: ${String(error)}`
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
      counters.lastError = `readTitleSnapshots: ${String(error)}`
      return undefined
    }

    const entries = []
    for (const observation of observations) {
      if (observation?.status !== 'fulfilled') continue
      const candidate = observation?.value?.title?.title
      if (typeof candidate !== 'string' || candidate === '') continue
      entries.push({ sessionId: observation.sessionId, normalized: normalizeTitle(candidate) })
    }

    const exact = entries.find((entry) => entry.normalized === wanted)
    if (exact !== undefined) return exact.sessionId

    // The banner truncates long titles; match the visible prefix instead, but
    // only when the prefix identifies exactly one session.
    const prefix = wanted.replace(/…$/, '').trim()
    if (prefix.length >= 8) {
      const partial = entries.filter((entry) => entry.normalized.startsWith(prefix))
      if (partial.length === 1) return partial[0].sessionId
    }
    return undefined
  }

  /**
   * Turn one queued request into a session id.
   *
   * @param item - `{ sessionId }` or `{ title }`.
   * @returns `{ sessionId }` or `{}`.
   */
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

  /** Flush queued requests to one freshly connected stream. */
  const flushQueue = async (response) => {
    while (queue.length > 0) {
      if (disposed) return
      const value = await materialize(queue.shift())
      if (typeof value.sessionId !== 'string') continue
      writeStream(response, `data: ${JSON.stringify(value)}\n\n`)
      counters.streamed += 1
    }
  }

  const handler = (request, response) => {
    void (async () => {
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
        if (pathname === `${CHANNEL}/open`) {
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
          if (streams.size === 0) queue.push(item)
          else {
            const value = await materialize(item)
            if (typeof value.sessionId === 'string') broadcast(value)
          }
          return
        }

        if (pathname === `${CHANNEL}/events`) {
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
          try {
            const streamUrl = new URL(request.url ?? '/', 'http://localhost')
            counters.lastStreamVersion = streamUrl.searchParams.get('v') ?? ''
          } catch {
            /* ignore */
          }
          response.write(': connected\n\n')
          streams.add(response)
          request.on('close', () => {
            streams.delete(response)
          })
          await flushQueue(response)
          return
        }

        // Diagnostic/manual drain; the Client half does not use it.
        if (pathname === `${CHANNEL}/pending`) {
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

        // Diagnostics: the Client half reports that it loaded and which page it
        // runs on. Also distinguishes "the page reloaded" from "it did not".
        if (pathname === `${CHANNEL}/beacon`) {
          if (request.method !== 'POST') {
            sendJson(response, 405, { ok: false, error: 'POST required' })
            return
          }
          const body = await readJson(request)
          counters.beacons += 1
          if (typeof body?.href === 'string') counters.lastHref = body.href.slice(0, 300)
          if (typeof body?.event === 'string') {
            const detail = typeof body?.detail === 'string' ? body.detail : ''
            counters.lastEvent = `${body.event}${detail === '' ? '' : ` ${detail}`}`.slice(0, 400)
            if (body.event === 'open-failed' || body.event === 'no-workspace') {
              counters.lastError = detail.slice(0, 400)
            }
          }
          sendJson(response, 200, { ok: true })
          return
        }

        // The Client half reports the active UI locale. The banner is painted
        // before the page may even be open, so the value is persisted in the
        // marker file instead of being passed through a process environment.
        if (pathname === `${CHANNEL}/locale`) {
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
            counters.lang = active
            counters.locales = locales.join(',')
            changed = true
          }
          if (theme === 'dark' || theme === 'light') {
            uiTheme = theme
            counters.theme = theme
            changed = true
          }
          if (changed) {
            try {
              liveState.theme = notify.resolveThemeMode(liveConfig, uiTheme)
            } catch {
              /* informational only */
            }
            writeMarker()
          }
          sendJson(response, 200, { ok: true, lang, theme: uiTheme })
          return
        }

        // Diagnostic listing of the newest sessions and their folded titles.
        if (pathname === `${CHANNEL}/sessions`) {
          const query = ctx.get('sessionQuery')
          let rows = []
          try {
            const records = await query.listSessions()
            const ids = records
              .slice(0, 40)
              .map((record) => record?.header?.id)
              .filter((id) => typeof id === 'string' && id !== '')
            const observations = await query.readTitleSnapshots(ids)
            rows = observations.map((observation) => ({
              id: observation?.sessionId ?? '',
              status: observation?.status ?? '',
              title: observation?.value?.title?.title ?? '',
            }))
          } catch (error) {
            rows = [{ error: String(error) }]
          }
          sendJson(response, 200, { ok: true, rows })
          return
        }

        // Force the Web client to pick up a changed bundle: touch the file,
        // then publish a new generation through the client-module service.
        if (pathname === `${CHANNEL}/reload`) {
          const modules = ctx.get('clientModules')
          let rev = ''
          try {
            // Vendored row: the client lives inside the unified bundle, not in a
            // separate dsh-notify client module. Touch only when the host graph
            // actually knows that unified module (diagnostic, best effort).
            const file = modules?.clientPath?.(CLIENT_ID)
            if (typeof file === 'string' && file !== '') {
              const now = new Date()
              utimesSync(file, now, now)
            }
            rev = String(modules?.rebuilt?.(CLIENT_ID) ?? '')
          } catch (error) {
            counters.lastError = `reload: ${String(error)}`
          }
          sendJson(response, 200, { ok: true, rev })
          return
        }

        // Manual self-test: raise one banner right now, outside any DSH event.
        // Useful after a reload, when no approval is pending and waiting for a
        // real event would mean waiting for the user.
        if (pathname === `${CHANNEL}/notify-test`) {
          if (request.method !== 'POST') {
            sendJson(response, 405, { ok: false, error: 'POST required' })
            return
          }
          const body = await readJson(request)
          const options = {}
          if (typeof body?.title === 'string') options.title = body.title
          if (typeof body?.body === 'string') options.body = body.body
          if (typeof body?.kind === 'string') options.kind = body.kind
          if (typeof body?.sessionId === 'string') options.sessionId = body.sessionId
          const result = await notify.notifyTest(liveConfig, options, liveState, uiTheme)
          sendJson(response, 200, { ok: true, ...result })
          return
        }

        if (pathname === `${CHANNEL}/state`) {
          const modules = ctx.get('clientModules')
          let clientIds = []
          let clientPath = ''
          let hasSelf = false
          try {
            const graph = modules?.graph?.()
            const list = Array.isArray(graph) ? graph : (graph?.modules ?? graph?.entries ?? [])
            clientIds = list.map((item) => item?.id ?? item?.name ?? String(item))
            hasSelf = clientIds.includes(CLIENT_ID)
          } catch (error) {
            clientIds = [`graph failed: ${String(error)}`]
          }
          try {
            clientPath = String(modules?.clientPath?.(CLIENT_ID) ?? '')
          } catch {
            /* ignore */
          }
          sendJson(response, 200, {
            ok: true,
            origin,
            disposed,
            queued: queue.length,
            streams: streams.size,
            lang,
            uiTheme,
            localeDir: LOCALE_DIR,
            clientPath,
            hasSelf,
            clientIds,
            delivery: liveState,
            counters,
          })
          return
        }

        sendJson(response, 404, { ok: false, error: 'not found' })
      } catch (error) {
        counters.lastError = String(error)
        sendJson(response, 400, { ok: false, error: String(error) })
      }
    })()
  }

  // DSH 0.2.2-rc.2+ makes WebServer routes `auth: 'required'` by default. The
  // banner is a separate process and posts `/open` without the page's cookie,
  // so the route must admit anonymous requests — the handler's own loopback,
  // Host and same-origin fence (isLoopbackRequest) is the access check here.
  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: CHANNEL, handler, auth: 'anonymous' }),
    'dsh-notify: route',
  )

  ctx.effect(() => {
    const heartbeat = setInterval(() => {
      for (const response of streams) writeStream(response, ': ping\n\n')
      // A cleaner, an update or a crash can take the marker away while this
      // plugin keeps running; putting it back keeps the banner's click and its
      // label language working without waiting for a restart.
      try {
        if (!existsSync(MARKER_PATH)) writeMarker()
      } catch {
        /* ignore */
      }
    }, HEARTBEAT_MS)
    return () => {
      disposed = true
      clearInterval(heartbeat)
      queue.length = 0
      for (const response of streams) {
        try {
          response.end()
        } catch {
          /* ignore */
        }
      }
      streams.clear()
    }
  }, 'dsh-notify: heartbeat')

  // Delivery lives in its own module so the click-through routes stay readable;
  // it registers the approval/question/error listeners and the toast helper.
  liveUiTheme = () => uiTheme
  notify.installHostNotifications(ctx, liveConfig, liveState, () => uiTheme)
}

/**
 * Send one notification outside the plugin lifecycle, using the live row
 * configuration. Exposed for `POST /__dsh-notify/notify-test` and for
 * `node -e` smoke tests.
 *
 * @param options - optional title, body, kind and sessionId.
 * @returns what was handed to the helper.
 */
export async function notifyTest(options = {}) {
  return notify.notifyTest(liveConfig, options, liveState, liveUiTheme())
}
