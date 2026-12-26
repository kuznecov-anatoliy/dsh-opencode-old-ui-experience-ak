/**
 * dsh-notify — notification delivery.
 *
 * Owns the "a human is needed" side of the bundle: it listens to the DSH
 * events that wait for a person, composes one line pair and runs
 * `lib/toast.ps1`, which paints the DSH-styled banner and files the same
 * notification in the Windows Action Center.
 *
 * Every notification leads with the conversation title, so two sessions never
 * look alike:
 *
 *   <название сессии>                     <- first line, semibold
 *   Требуется подтверждение · bash · …    <- second line: what is happening
 *
 * Wired events:
 *   approval/request                     -> "Требуется подтверждение"
 *   user-questions/request               -> "Ожидает вашего ответа"
 *   agent/status (idle after running)    -> "Задача завершена"
 *   agent/error                          -> "Ошибка"
 *   deepseek-account/*                   -> "Требуется вход"
 *   subagent/end, workflow/end           -> optional, off by default
 *
 * This module is the reason the bundle no longer patches
 * `dsh-desktop-notifications`: the events, the text, the PowerShell helper and
 * the banner all live here, so a package update cannot take them away.
 */

import { spawn } from 'node:child_process'
import { appendFileSync, mkdirSync, readFileSync, renameSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** The PowerShell lane that ships beside this module. */
export const SCRIPT_PATH = fileURLToPath(new URL('./toast.ps1', import.meta.url))

/** How long one session's root/child verdict stays cached (its header never changes). */
const LINEAGE_TTL_MS = 30_000

/** `require` seam for the optional schemastery peer. */
const requireFromHere = createRequire(import.meta.url)

/**
 * Load the optional `@deepseek-ai/schemastery` peer.
 *
 * A `link:`-installed plugin cannot resolve the profile's dependencies by
 * walking up from its own directory, so besides the plain import this also
 * probes the profile directories a DSH install keeps beside the plugin. An
 * `undefined` result only means "no settings form is offered"; the plugin
 * itself keeps working from the config object alone.
 *
 * @returns the schemastery namespace, or undefined when it cannot be loaded.
 */
async function loadSchemastery() {
  try {
    const loaded = await import('@deepseek-ai/schemastery')
    const z = loaded?.default ?? loaded
    if (z !== undefined && typeof z.object === 'function') return z
  } catch {
    /* not resolvable from here: fall through to the profile-anchored probes */
  }
  const envHome = process.env.DSH_HOME
  const home = typeof envHome === 'string' && envHome.trim() !== '' ? envHome.trim() : join(homedir(), '.dsh')
  const bases = [
    process.cwd(),
    join(home, 'profiles', 'desktop'),
    join(home, 'profiles', 'web'),
    join(home, 'profiles', 'default'),
  ]
  for (const base of bases) {
    try {
      const request = createRequire(join(base, 'package.json'))
      const loaded = request('@deepseek-ai/schemastery')
      const z = loaded?.default ?? loaded
      if (z !== undefined && typeof z.object === 'function') return z
    } catch {
      /* try the next base */
    }
  }
  return undefined
}

/** Default configuration; every field can be overridden from the profile patch. */
export const DEFAULTS = {
  /** Master switch. */
  enabled: true,
  /** AppUserModelID the Action Center entry is attributed to (DSH's own id). */
  appId: 'com.deepseek.dsh',
  /** Play the notification sound. */
  sound: true,
  /** PowerShell executable; empty means auto-detect powershell.exe -> pwsh.exe. */
  powershellPath: '',
  /** Paint the DSH-styled banner; false keeps the native Windows banner. */
  popup: true,
  /** Banner palette: auto follows the DSH theme, or force dark / light. */
  theme: 'auto',
  /** Notify while an approval request waits for a human. */
  notifyApproval: true,
  /** Notify while a user question waits for a choice. */
  notifyQuestion: true,
  /** Notify when a session finishes its turn and goes idle. */
  notifyComplete: false,
  /** Notify on agent errors. */
  notifyError: true,
  /** Notify when the account needs a sign-in. */
  notifyAccount: true,
  /** Notify when a delegated child agent settles (off: usually noisy). */
  notifySubagent: false,
  /** Notify when a workflow run settles (off: usually noisy). */
  notifyWorkflow: false,
  /** Fire a notification when the plugin mounts, which doubles as an install check. */
  notifyOnMount: false,
  /** Completion/child notifications only for root sessions, not subagents. */
  onlyRootSessions: true,
  /** Title = the conversation title; false uses the fixed fallback title. */
  useSessionTitle: true,
  /** Strip markdown markers out of the title/body before showing it. */
  stripMarkdown: true,
  /** A resolved conversation title is truncated to this many characters. */
  titleMaxChars: 54,
  /** Body text is truncated to this many characters. */
  bodyMaxChars: 110,
  /** How long a folded conversation title stays cached. */
  titleCacheTtlMs: 30000,
  /** Delay before announcing an approval. 0 = immediately (the default). */
  approvalDelayMs: 0,
  /** Delay before announcing a question. 0 = immediately (the default). */
  questionDelayMs: 0,
  /** Idle must hold this long before it counts as "done" (goal rounds re-enter fast). */
  idleGraceMs: 4000,
  /** Drop a repeated identical notification inside this window. */
  dedupeWindowMs: 1500,
  /** Append one line per notification to an audit log (useful when diagnosing). */
  logEnabled: true,
  /** Audit log path; empty means `<DSH home>/dsh-notify.log`. */
  logPath: '',
  /** Rotate the audit log once it grows past this size. */
  logMaxBytes: 262144,
}

/**
 * The row's Config schema.
 *
 * DSH serves this as the row's settings document, so the Plugins page grows an
 * editable form for every field below; saving it re-enters `apply()` through
 * `loader/volatile-update`, with no restart.
 *
 * @param z - the schemastery namespace.
 * @returns the Config schema for this plugin.
 */
function buildConfigSchema(z) {
  const toggle = (description, value) => z.boolean().default(value).description(description)
  const count = (description, value) => z.number().default(value).description(description)
  const text = (description, value) => z.string().default(value).description(description)
  return z
    .object({
      enabled: toggle('Общий выключатель', true),
      appId: text('AppUserModelID уведомления (по умолчанию — собственный AUMID DSH)', 'com.deepseek.dsh'),
      sound: toggle('Проигрывать звук', true),
      powershellPath: text('Путь к PowerShell; пусто — автопоиск powershell.exe → pwsh.exe', ''),
      popup: toggle('Свой тёмный баннер вместо системного уведомления', true),
      theme: z
        .union([z.const('auto'), z.const('dark'), z.const('light')])
        .default('auto')
        .description('Тема баннера: auto — как в DSH, либо принудительно dark / light'),
      notifyApproval: toggle('Уведомлять о запросе подтверждения', true),
      notifyQuestion: toggle('Уведомлять о вопросе, ожидающем ответа', true),
      notifyComplete: toggle('Уведомлять о завершении задачи', false),
      notifyError: toggle('Уведомлять об ошибке выполнения', true),
      notifyAccount: toggle('Уведомлять о необходимости входа', true),
      notifySubagent: toggle('Уведомлять и о завершении суб-агентов', false),
      notifyWorkflow: toggle('Уведомлять и о завершении workflow', false),
      notifyOnMount: toggle('Проверочное уведомление при каждой загрузке плагина', false),
      onlyRootSessions: toggle('Уведомления о завершении — только для корневых сессий', true),
      useSessionTitle: toggle('Имя сессии первой строкой', true),
      stripMarkdown: toggle('Убирать markdown-разметку', true),
      titleMaxChars: count('Максимальная длина первой строки', 54),
      bodyMaxChars: count('Максимальная длина второй строки', 110),
      titleCacheTtlMs: count('Кеш имени сессии (мс)', 30000),
      approvalDelayMs: count('Задержка уведомления о подтверждении (мс, 0 = сразу)', 0),
      questionDelayMs: count('Задержка уведомления о вопросе (мс, 0 = сразу)', 0),
      idleGraceMs: count('Простой, после которого считать завершением (мс)', 4000),
      dedupeWindowMs: count('Окно дедупликации (мс)', 1500),
      logEnabled: toggle('Вести журнал уведомлений', true),
      logPath: text('Путь журнала; пусто — ~/.dsh/dsh-notify.log', ''),
      logMaxBytes: count('Размер ротации журнала (байт)', 262144),
    })
    .description('Настройки уведомлений Windows (dsh-notify)')
}

/** The schemastery namespace, or undefined when the peer cannot be loaded. */
const schemastery = await loadSchemastery()

/** Settings document DSH serves for the `dsh-notify` row. */
export const Config = schemastery === undefined ? undefined : buildConfigSchema(schemastery)

/**
 * Merge the row config over the defaults, dropping values of the wrong type so a
 * malformed patch entry degrades to a working default instead of throwing.
 * @param config - the raw config object the loader passed to apply().
 * @returns a fully populated, type-checked configuration.
 */
export function resolveConfig(config) {
  const source = config !== null && typeof config === 'object' ? config : {}
  const resolved = { ...DEFAULTS }
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const value = source[key]
    if (value === undefined || value === null) continue
    if (typeof fallback === 'boolean') {
      if (typeof value === 'boolean') resolved[key] = value
      continue
    }
    if (typeof fallback === 'number') {
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) resolved[key] = value
      continue
    }
    if (typeof value === 'string' && value.trim() !== '') resolved[key] = value.trim()
  }
  if (resolved.theme !== 'auto' && resolved.theme !== 'dark' && resolved.theme !== 'light') resolved.theme = 'auto'
  return resolved
}

/** The DSH home directory. */
function dshHome() {
  const envHome = process.env.DSH_HOME
  return typeof envHome === 'string' && envHome.trim() !== '' ? envHome.trim() : join(homedir(), '.dsh')
}

/** The profile directory this host runs for, when the environment names one. */
export function profileDirectory() {
  const envDir = process.env.DSH_PROFILE_DIR
  if (typeof envDir === 'string' && envDir.trim() !== '') return envDir.trim()
  const envProfile = process.env.DSH_PROFILE
  if (typeof envProfile === 'string' && envProfile.trim() !== '') {
    return join(dshHome(), 'profiles', envProfile.trim())
  }
  return ''
}

/**
 * Read the DSH theme preference out of the profile patch.
 *
 * The banner follows the application, not the operating system: a dark DSH on a
 * light Windows must still raise a dark card. `ui-theme` is the profile row that
 * owns that preference, so its `preference:` line is the source of truth.
 *
 * @returns `dark`, `light`, or '' when the profile does not say.
 */
function readProfileTheme() {
  const directory = profileDirectory()
  if (directory === '') return ''
  for (const file of ['cordis.patch.yml', 'cordis.yml']) {
    let text
    try {
      text = readFileSync(join(directory, file), 'utf8')
    } catch {
      continue
    }
    let inTheme = false
    for (const line of text.split(/\r?\n/)) {
      if (/^\s*-\s*id:\s*ui-theme\s*$/.test(line)) {
        inTheme = true
        continue
      }
      if (!inTheme) continue
      if (/^\s*-\s*id:/.test(line)) break
      const match = /^\s*preference:\s*['"]?([A-Za-z-]+)/.exec(line)
      if (match !== null) {
        const value = match[1].toLowerCase()
        if (value === 'dark' || value === 'light') return value
        if (value === 'system') return ''
      }
    }
  }
  return ''
}

/**
 * Resolve the banner palette: an explicit setting wins, then the colour scheme
 * the Client half reported for the live DSH theme, then the profile preference,
 * and finally `system`, which the helper resolves through Windows.
 *
 * @param config - a resolved configuration.
 * @param uiTheme - `dark` / `light` reported by the Client half, or ''.
 * @returns `dark`, `light`, or `system`.
 */
export function resolveThemeMode(config, uiTheme = '') {
  if (config.theme === 'dark' || config.theme === 'light') return config.theme
  if (uiTheme === 'dark' || uiTheme === 'light') return uiTheme
  const preference = readProfileTheme()
  if (preference !== '') return preference
  return 'system'
}

/** Resolve the audit log path; an empty `logPath` means `<DSH home>/dsh-notify.log`. */
function logPathOf(config) {
  if (typeof config.logPath === 'string' && config.logPath.trim() !== '') return config.logPath
  return join(dshHome(), 'dsh-notify.log')
}

/**
 * Append one audit line so `why did no notification appear?` has an answer
 * outside the host process. Never throws: a broken log must not break a turn.
 */
export function appendLog(config, line) {
  if (!config.logEnabled) return
  try {
    const path = logPathOf(config)
    mkdirSync(dirname(path), { recursive: true })
    try {
      if (statSync(path).size > config.logMaxBytes) renameSync(path, `${path}.1`)
    } catch {
      /* the log does not exist yet */
    }
    appendFileSync(path, `${new Date().toISOString()} ${line}\n`, 'utf8')
  } catch {
    /* logging must never break a turn */
  }
}

/**
 * Strip inline markdown so a banner never shows `**`, backticks or `~~`.
 *
 * The text is authored by the model (tool reasons, question text, session
 * titles), so emphasis markers and code spans would otherwise leak verbatim.
 * Underscores are deliberately left alone: they are far more common inside file
 * names and identifiers than as emphasis.
 */
export function stripMarkdown(value) {
  return String(value ?? '')
    .replace(/`{1,3}([^`]*?)`{1,3}/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*\*|\*\*|~~|\*)(?=\S)([\s\S]*?\S)\1/g, '$2')
    .replace(/(^|\n)\s*#{1,6}\s+/g, '$1')
    .replace(/(^|\n)\s*>\s?/g, '$1')
    .replace(/[*~`]/g, '')
}

/** Collapse whitespace and cut the text to `max` characters with an ellipsis. */
export function truncate(value, max) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  if (text.length <= max) return text
  return `${text.slice(0, Math.max(0, max - 1))}…`
}

/** Human-readable elapsed time such as `3 мин 05 с`. */
function formatDuration(ms) {
  const total = Math.max(0, Math.round(ms / 1000))
  if (total < 60) return `${total} с`
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  if (minutes < 60) return `${minutes} мин ${String(seconds).padStart(2, '0')} с`
  const hours = Math.floor(minutes / 60)
  return `${hours} ч ${String(minutes % 60).padStart(2, '0')} мин`
}

/** Best-effort human message out of an unknown thrown value. */
function errorMessage(error) {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  if (error !== null && typeof error === 'object') {
    const message = error.message
    if (typeof message === 'string') return message
    const reason = error.reason
    if (typeof reason === 'string') return reason
    const code = error.code
    if (typeof code === 'string') return code
    try {
      return JSON.stringify(error)
    } catch {
      return String(error)
    }
  }
  return String(error ?? '')
}

/** Pick the localised approval reason when the harness supplied one. */
function approvalReason(req) {
  const display = req?.displayReason
  if (display !== null && typeof display === 'object') {
    for (const key of ['ru', 'en']) {
      const value = display[key]
      if (typeof value === 'string' && value.trim() !== '') return value
    }
  }
  const reason = req?.reason
  return typeof reason === 'string' ? reason : ''
}

/** First id-looking value among the candidates, so payloads can vary safely. */
function pickSessionId(...candidates) {
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate !== '') return candidate
    if (candidate !== null && typeof candidate === 'object') {
      const id = candidate.id
      if (typeof id === 'string' && id !== '') return id
    }
  }
  return ''
}

/**
 * Run `lib/toast.ps1` in a PowerShell child process. Every lifecycle event is
 * traced, because a helper process that dies early is otherwise invisible.
 *
 * NOTE: this must NOT pass `detached: true`. On Windows a detached spawn makes
 * powershell.exe exit immediately (measured: 130 ms, exit code 0) without ever
 * executing the script; the same command line runs correctly when the child
 * stays attached.
 *
 * @returns a promise that settles when the helper exits (or every candidate failed).
 */
function deliverViaPowerShell(config, title, body, trace, kind, sessionId, theme, state) {
  const executables = config.powershellPath !== '' ? [config.powershellPath] : ['powershell.exe', 'pwsh.exe']
  const env = {
    ...process.env,
    DSH_NOTIFY_TITLE: title,
    DSH_NOTIFY_BODY: body,
    DSH_NOTIFY_APPID: config.appId,
    DSH_NOTIFY_SOUND: config.sound ? 'true' : 'false',
    DSH_NOTIFY_KIND: kind,
    DSH_NOTIFY_SESSION: sessionId,
    DSH_NOTIFY_THEME: theme,
    DSH_NOTIFY_POPUP: config.popup ? 'true' : 'false',
  }
  const args = [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-WindowStyle',
    'Hidden',
    '-File',
    SCRIPT_PATH,
  ]
  const attempt = (index) =>
    new Promise((resolve) => {
      if (index >= executables.length) {
        trace('powershell lane: no usable executable')
        state.lastError = 'no usable powershell executable'
        resolve()
        return
      }
      const executable = executables[index]
      let child
      try {
        child = spawn(executable, args, { env, windowsHide: true, stdio: 'ignore' })
      } catch (error) {
        trace(`powershell lane: spawn threw for ${executable}: ${errorMessage(error)}`)
        resolve(attempt(index + 1))
        return
      }
      let settled = false
      child.on('error', (error) => {
        trace(`powershell lane: ${executable} error: ${errorMessage(error)}`)
        state.lastError = `${executable}: ${errorMessage(error)}`.slice(0, 300)
        if (settled) return
        settled = true
        resolve(attempt(index + 1))
      })
      child.on('spawn', () => {
        state.spawns += 1
        state.lastPid = child.pid
        trace(`powershell lane: ${executable} spawned (pid ${child.pid})`)
      })
      child.on('exit', (code, signal) => {
        trace(`powershell lane: ${executable} exited code=${code} signal=${signal}`)
        if (code !== 0 && code !== null) state.lastError = `${executable} exited code=${code}`
        if (settled) return
        settled = true
        resolve()
      })
    })
  return attempt(0)
}

/** Raise one notification through the PowerShell lane. */
export async function deliver(
  config,
  title,
  body,
  trace,
  kind = 'info',
  sessionId = '',
  state = { spawns: 0 },
  uiTheme = '',
) {
  const theme = resolveThemeMode(config, uiTheme)
  state.lastTheme = theme
  state.lastKind = kind
  if (process.platform !== 'win32') {
    trace('delivery skipped: not win32')
    return false
  }
  await deliverViaPowerShell(config, title, body, trace, kind, sessionId, theme, state)
  return true
}

/**
 * Send one notification outside the plugin lifecycle, used by the
 * `POST /notify-test` route and by `node -e` smoke tests.
 *
 * @param config - the row's configuration.
 * @param options - optional title, body, kind and sessionId.
 * @returns the text that was handed to the helper.
 */
export async function notifyTest(config, options = {}, state = { spawns: 0 }, uiTheme = '') {
  const resolved = resolveConfig(config)
  const clean = resolved.stripMarkdown ? stripMarkdown : (value) => value
  const title = truncate(clean(options.title ?? 'Проверка уведомлений DSH'), resolved.titleMaxChars)
  const body = truncate(
    clean(options.body ?? 'Требуется подтверждение · канал уведомлений Windows работает.'),
    resolved.bodyMaxChars,
  )
  const kind = typeof options.kind === 'string' && options.kind !== '' ? options.kind : 'info'
  const sessionId = typeof options.sessionId === 'string' ? options.sessionId : ''
  const theme = resolveThemeMode(resolved, uiTheme)
  appendLog(resolved, `manual test :: ${title} :: ${body} :: kind=${kind} theme=${theme}`)
  await deliver(resolved, title, body, (line) => appendLog(resolved, `  ${line}`), kind, sessionId, state, uiTheme)
  return { title, body, kind, sessionId, theme }
}

/**
 * Host body for the notification half.
 *
 * @param ctx - host root context.
 * @param config - the row's resolved configuration.
 * @param state - counters exposed by `GET /state`, mutated in place.
 * @returns a disposer; the plugin fiber already disposes the listeners.
 */
export function installHostNotifications(ctx, config, state, getUiTheme) {
  const observed = state !== null && typeof state === 'object' ? state : {}
  observed.spawns ??= 0
  observed.fired ??= 0
  observed.lastKind ??= ''
  observed.lastTitle ??= ''
  observed.lastBody ??= ''
  observed.lastSessionId ??= ''
  observed.lastTheme ??= ''
  observed.lastError ??= ''
  observed.mounted = false

  let disposed = false
  let lastTitle = ''
  let lastBody = ''
  let lastAt = 0
  /** sessionId -> epoch ms when its current turn started running. */
  const turnStarted = new Map()
  /** sessionId -> pending idle timer. */
  const idleTimers = new Map()
  /** sessionId -> the agent has been observed running at least once. */
  const everRan = new Set()
  /** sessionId -> { title, at } folded from the session log. */
  const titleCache = new Map()
  /** sessionId -> { child, at } read from the session header. */
  const lineageCache = new Map()
  /** The conversation the user touched (or ran) most recently. */
  let lastActiveSessionId = ''

  /** The colour scheme the Client half reported, when it has one. */
  const uiThemeOf = () => {
    try {
      const value = typeof getUiTheme === 'function' ? getUiTheme() : ''
      return value === 'dark' || value === 'light' ? value : ''
    } catch {
      return ''
    }
  }

  const log = (message) => {
    try {
      ctx.logger?.debug?.(`[dsh-notify] ${message}`)
    } catch {
      /* logging must never break a turn */
    }
  }

  /** Remember a conversation id so session-less events still lead with a name. */
  const rememberSession = (...candidates) => {
    const id = pickSessionId(...candidates)
    if (id !== '') lastActiveSessionId = id
    return id
  }

  /** Raise one notification, honouring the master switch and the duplicate window. */
  const fire = (title, body, kind = 'info', sessionId = '') => {
    if (disposed) return false
    const cfg = resolveConfig(config)
    if (!cfg.enabled) return false
    const clean = cfg.stripMarkdown ? stripMarkdown : (value) => value
    const text = truncate(clean(body), cfg.bodyMaxChars)
    const heading = truncate(clean(title), cfg.titleMaxChars)
    const now = Date.now()
    if (heading === lastTitle && text === lastBody && now - lastAt < cfg.dedupeWindowMs) return false
    lastTitle = heading
    lastBody = text
    lastAt = now
    observed.fired += 1
    observed.lastTitle = heading
    observed.lastBody = text
    observed.lastSessionId = sessionId
    observed.lastAt = now
    appendLog(cfg, `toast :: ${heading} :: ${text}`)
    // Fire and forget: a notification must never block an agent turn.
    void deliver(
      cfg,
      heading,
      text,
      (line) => appendLog(cfg, `  ${line}`),
      kind,
      sessionId,
      observed,
      uiThemeOf(),
    ).catch(() => {})
    return true
  }

  /**
   * Fold one session's latest title out of its log. Cheap, cached for a short
   * TTL, and every failure degrades to "no title" rather than to a lost toast.
   * @returns the title, or '' when the log has none / cannot be read.
   */
  const sessionTitle = async (sessionId) => {
    if (typeof sessionId !== 'string' || sessionId === '') return ''
    const cfg = resolveConfig(config)
    if (!cfg.useSessionTitle) return ''
    const cached = titleCache.get(sessionId)
    if (cached !== undefined && Date.now() - cached.at < cfg.titleCacheTtlMs) return cached.title
    let title = ''
    try {
      const query = ctx.get('sessionQuery')
      if (query !== undefined && typeof query.readTitle === 'function') {
        const snapshot = await query.readTitle(sessionId)
        if (typeof snapshot?.title === 'string') title = snapshot.title.trim()
      }
    } catch {
      title = ''
    }
    titleCache.set(sessionId, { title, at: Date.now() })
    return title
  }

  /**
   * The newest conversation in the corpus, used only when neither the event nor
   * the activity feed named one (a sign-in prompt, the mount check, ...).
   */
  const newestSessionId = async () => {
    try {
      const query = ctx.get('sessionQuery')
      if (query !== undefined && typeof query.listSessions === 'function') {
        const records = await query.listSessions()
        if (Array.isArray(records) && records.length > 0) {
          const id = records[0]?.header?.id
          if (typeof id === 'string' && id !== '') return id
        }
      }
    } catch {
      /* fall through to the app-name heading */
    }
    return ''
  }

  /**
   * Fire a notification whose FIRST LINE is always a conversation title: the
   * event's own session when it has one, otherwise the last conversation in use,
   * and finally the newest conversation in the corpus. Only when no title can be
   * folded at all does it fall back to the app name.
   */
  const fireFor = (sessionId, body, kind = 'info') => {
    void (async () => {
      let title = await sessionTitle(sessionId)
      if (title === '' && lastActiveSessionId !== '' && lastActiveSessionId !== sessionId) {
        title = await sessionTitle(lastActiveSessionId)
      }
      if (title === '') {
        const newest = await newestSessionId()
        if (newest !== '' && newest !== sessionId) title = await sessionTitle(newest)
      }
      fire(title === '' ? 'DeepSeek Harness' : title, body, kind, typeof sessionId === 'string' ? sessionId : '')
    })().catch(() => {
      /* a notification must never surface an error into the host */
    })
  }

  /**
   * Whether one session is a delegated child (a sub-agent, or a session forked
   * off another one), read from its own header rather than from the live agent
   * registry: `parentSession`, `origin: 'subagent'` and a positive
   * `delegationDepth` all mark a child. The answer is cached per id for a short
   * TTL, because the header never changes for a session and idle events repeat.
   *
   * An unknown or unreadable session counts as a root session: a missing
   * notification is worse than an extra one.
   *
   * @param sessionId - the session the completion belongs to.
   * @returns true when it is a child session.
   */
  const isChildSession = async (sessionId) => {
    if (typeof sessionId !== 'string' || sessionId === '') return false
    const cached = lineageCache.get(sessionId)
    if (cached !== undefined && Date.now() - cached.at < LINEAGE_TTL_MS) return cached.child
    let child = false
    try {
      const query = ctx.get('sessionQuery')
      let record
      if (query !== undefined && typeof query.filterSessions === 'function') {
        const found = await query.filterSessions([{ kind: 'id', values: [sessionId] }])
        if (Array.isArray(found)) record = found[0]
      }
      if (record === undefined && query !== undefined && typeof query.listSessions === 'function') {
        const records = await query.listSessions()
        if (Array.isArray(records)) record = records.find((item) => item?.header?.id === sessionId)
      }
      const header = record?.header
      if (header !== undefined && header !== null) {
        child =
          (typeof header.parentSession === 'string' && header.parentSession !== '') ||
          header.origin === 'subagent' ||
          (typeof header.delegationDepth === 'number' && header.delegationDepth > 0)
      }
    } catch {
      child = false
    }
    lineageCache.set(sessionId, { child, at: Date.now() })
    return child
  }

  const clearIdleTimer = (id) => {
    const timer = idleTimers.get(id)
    if (timer !== undefined) {
      clearTimeout(timer)
      idleTimers.delete(id)
    }
  }

  /**
   * Subscribe to a "a human must answer this" waterfall event.
   *
   * These are claimed by whichever listener answers first, so this listener is
   * PREPENDED: it must be reached before the composed answerer (the web client)
   * claims the request, otherwise no notification is ever raised. It always
   * delegates with `next()` and never lets its own failure break the request.
   */
  const onWaiting = (event, delayOf, topic, describe, kind) => {
    const listener = (payload, next) => {
      try {
        const cfg = resolveConfig(config)
        const enabled =
          (event === 'approval/request' && cfg.notifyApproval) ||
          (event === 'user-questions/request' && cfg.notifyQuestion)
        if (cfg.enabled && enabled) {
          const sessionId = rememberSession(payload?.agent, payload?.request?.agent)
          const body = `${topic} · ${describe(payload)}`
          const delay = delayOf(cfg)
          if (delay <= 0) {
            fireFor(sessionId, body, kind)
          } else {
            const timer = setTimeout(() => fireFor(sessionId, body, kind), delay)
            if (typeof timer.unref === 'function') timer.unref()
          }
        }
      } catch {
        /* never break the request */
      }
      return next()
    }
    try {
      ctx.on(event, listener, { prepend: true })
    } catch {
      try {
        ctx.on(event, listener, true)
      } catch {
        ctx.on(event, listener)
      }
    }
  }

  onWaiting(
    'approval/request',
    (cfg) => cfg.approvalDelayMs,
    'Требуется подтверждение',
    (req) => {
      const tool = typeof req?.toolName === 'string' && req.toolName !== '' ? req.toolName : 'неизвестный инструмент'
      const reason = approvalReason(req)
      return reason === '' ? tool : `${tool} · ${reason}`
    },
    'approval',
  )

  onWaiting(
    'user-questions/request',
    (cfg) => cfg.questionDelayMs,
    'Ожидает вашего ответа',
    (request) => {
      const questions = Array.isArray(request?.questions) ? request.questions : []
      const first = questions[0]
      const head = typeof first?.header === 'string' && first.header !== '' ? `${first.header}: ` : ''
      const text = typeof first?.question === 'string' ? first.question : 'Есть вопрос, ожидающий ответа'
      const more = questions.length > 1 ? ` (всего ${questions.length})` : ''
      return `${head}${text}${more}`
    },
    'question',
  )

  // Remember which conversation the user is working in, so events that carry no
  // session of their own still lead with a conversation name.
  ctx.on('api-session/activity', (sessionId) => {
    rememberSession(sessionId)
  })

  ctx.on('agent/status', (payload) => {
    const cfg = resolveConfig(config)
    if (!cfg.enabled || !cfg.notifyComplete) return
    const agent = payload?.agent
    const id = agent?.id
    if (typeof id !== 'string' || id === '') return
    const status = payload?.status

    if (status === 'running') {
      clearIdleTimer(id)
      everRan.add(id)
      turnStarted.set(id, Date.now())
      rememberSession(id)
      return
    }
    if (status !== 'idle') return
    rememberSession(id)
    if (!everRan.has(id)) return

    clearIdleTimer(id)
    const timer = setTimeout(() => {
      idleTimers.delete(id)
      const started = turnStarted.get(id)
      turnStarted.delete(id)
      void (async () => {
        // A delegated child completes its own turn constantly; announcing each
        // one would bury the completion the user actually waits for. The check
        // reads the session header, so it also covers a forked session.
        if (cfg.onlyRootSessions && (await isChildSession(id))) return
        const elapsed = typeof started === 'number' ? ` · длительность ${formatDuration(Date.now() - started)}` : ''
        fireFor(id, `Задача завершена${elapsed}. Можно вернуться к результату.`, 'complete')
      })().catch(() => {
        /* a notification must never surface an error into the host */
      })
    }, cfg.idleGraceMs)
    if (typeof timer.unref === 'function') timer.unref()
    idleTimers.set(id, timer)
  })

  ctx.on('agent/error', (payload) => {
    const cfg = resolveConfig(config)
    if (!cfg.notifyError) return
    const id = rememberSession(payload?.agent)
    const message = truncate(errorMessage(payload?.error), 120)
    fireFor(id, `Ошибка · ${message === '' ? 'Один из ходов завершился ошибкой — откройте сессию.' : message}`, 'error')
  })

  ctx.on('deepseek-account/model-sign-in-required', () => {
    const cfg = resolveConfig(config)
    if (!cfg.notifyAccount) return
    fireFor(lastActiveSessionId, 'Требуется вход · запрос модели требует аккаунта DeepSeek.', 'account')
  })

  ctx.on('deepseek-account/session-expired', () => {
    const cfg = resolveConfig(config)
    if (!cfg.notifyAccount) return
    fireFor(lastActiveSessionId, 'Сессия истекла · войдите в аккаунт DeepSeek заново.', 'account')
  })

  ctx.on('subagent/end', (info) => {
    const cfg = resolveConfig(config)
    if (!cfg.enabled || !cfg.notifySubagent) return
    const id = rememberSession(info?.parentSessionId, info?.sessionId, info?.childSessionId, info?.agent)
    const label = typeof info?.name === 'string' && info.name !== '' ? info.name : 'Подзадача'
    fireFor(id, `Подзадача ${label} завершена.`, 'complete')
  })

  ctx.on('workflow/end', (info, result) => {
    const cfg = resolveConfig(config)
    if (!cfg.enabled || !cfg.notifyWorkflow) return
    const id = rememberSession(info?.sessionId, info?.parentSessionId, info?.agent)
    const reason = typeof result?.stopReason === 'string' ? result.stopReason : ''
    fireFor(id, reason === '' ? 'Запуск workflow завершён.' : `Запуск workflow завершён (${reason}).`, 'complete')
  })

  ctx.on('loader/volatile-update', () => {
    log('configuration re-applied')
  })

  ctx.effect(() => {
    if (process.platform !== 'win32') {
      log('non-Windows platform: notifications stay disabled')
      return () => {}
    }
    observed.mounted = true
    observed.scriptPath = SCRIPT_PATH
    observed.profileDir = profileDirectory()
    const cfg = resolveConfig(config)
    observed.theme = resolveThemeMode(cfg, uiThemeOf())
    log(`mounted (script: ${SCRIPT_PATH})`)
    appendLog(
      cfg,
      `mounted :: pid=${process.pid} :: theme=${resolveThemeMode(cfg, uiThemeOf())} :: profile=${profileDirectory() || '-'} :: script=${SCRIPT_PATH}`,
    )
    if (cfg.notifyOnMount) {
      fireFor(lastActiveSessionId, 'Уведомления включены · при запросе подтверждения или завершении задачи появится уведомление.')
    }
    return () => {
      disposed = true
      for (const timer of idleTimers.values()) clearTimeout(timer)
      idleTimers.clear()
      turnStarted.clear()
      everRan.clear()
      titleCache.clear()
      lineageCache.clear()
    }
  }, 'dsh-notify: notifications')

  return () => {
    disposed = true
  }
}
