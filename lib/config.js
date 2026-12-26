/**
 * OpenCode Old UI — canonical configuration schema.
 *
 * Eight master toggles are volatile top-level booleans. Every fine-grained
 * setting lives in the single volatile object `options`: the DSH loader then
 * hands the host one stable reference whose .get() returns a frozen plain
 * snapshot, and synchronises the same snapshot to the browser for mounting
 * the notification transport and rendering the settings form.
 *
 * This file is the single source of defaults: DEFAULTS/defaultOptions are
 * derived from the schema itself, they are not duplicated by hand.
 */
import z from '@deepseek-ai/schemastery'

/** Master toggles in display order. All are ON by default (D11). */
export const MASTER_KEYS = Object.freeze([
  'taskAgents',
  'rightbarPin',
  'compactButton',
  'notifications',
  'waitForSubagent',
  'agentDelegate',
  'fileDrag',
  'messageRewind',
])

/** Defaults of the master toggles. */
export const MASTER_DEFAULTS = Object.freeze(Object.fromEntries(MASTER_KEYS.map((key) => [key, true])))

/** Tools watched by the unified waiter even when the user shortens the list. */
export const BASE_WAIT_TOOLS = Object.freeze(['task', 'subagent', 'subagent_fork', 'delegate_agent'])

const toggle = (description, value = true) => z.boolean().default(value).description(description)
const number = (description, value) => z.number().min(0).default(value).description(description)
const integer = (description, value, min, max) => z.number().min(min).max(max).step(1).default(value).description(description)
const fixedToggle = (description) => z.boolean().default(false).disabled(true).description(description)

/** Tray/taskbar attention (vendored dsh-tray-flash), without its internal enabled flag. */
const traySchema = z.object({
  flashCaption: toggle('Мигать также заголовком окна, а не только кнопкой панели задач', true),
  onlyWhenUnfocused: toggle('Не мигать, когда окно DSH уже активно', true),
  flashUntilMouseMoves: toggle('Не прекращать мигание до движения указателя, если окно уже было в фокусе', true),
  maxFlashSeconds: integer('Предохранитель от вечного мигания, секунды (0 — без ограничения)', 1800, 0, 86400),
  ignoreInterrupted: toggle('Пропускать прерванные, отменённые и остановленные ходы', true),
  ignoreSubagent: toggle('Пропускать сессии субагентов и форков', true),
  flashTimeout: integer('Таймаут FlashWindowEx (dwTimeout), миллисекунды', 0, 0, 60000),
  flashCount: integer('Число вспышек FlashWindowEx (uCount); 0 — до перевода окна в фокус', 0, 0, 100000),
  pollIntervalMs: integer('Интервал опроса фокуса и живости окна, миллисекунды', 1000, 200, 5000),
  allowTestFlash: toggle('Регистрировать loopback-маршруты самопроверки мигания', true),
  trayBlink: toggle('Мигать иконкой в области уведомлений, как QQ', true),
  trayBlinkIntervalMs: integer('Полупериод мигания иконки трея, миллисекунды', 600, 100, 5000),
  stopWhenDotsClear: toggle('Мигать, пока горят точки внимания; снимать их может только исчезновение всех точек', true),
  virtualMainDot: toggle('Давать главной сессии виртуальную точку непрочитанного', true),
  dotsStaleSeconds: integer('Сколько секунд доверять отчёту клиента о точках, секунды', 60, 5, 3600),
}).description('Мигание иконки в трее и кнопки панели задач (dsh-tray-flash)')

/** Windows banners + Action Center via the primary dsh-notify engine, without enabled. */
const notifySchema = z.object({
  appId: z.string().default('com.deepseek.dsh').description('AppUserModelID уведомления; по умолчанию собственный AUMID DSH'),
  sound: toggle('Проигрывать звук уведомления', true),
  powershellPath: z.string().default('').description('Путь к PowerShell; пусто — автопоиск powershell.exe, затем pwsh.exe'),
  popup: toggle('Показывать собственный тёмный баннер DSH вместо системного', true),
  theme: z.union([z.const('auto'), z.const('dark'), z.const('light')]).default('auto').description('Тема баннера: auto — как в DSH, либо принудительно dark или light'),
  notifyApproval: toggle('Уведомлять о запросе подтверждения', true),
  notifyQuestion: toggle('Уведомлять о вопросе, ожидающем ответа', true),
  notifyComplete: toggle('Уведомлять о завершении задачи', false),
  notifyError: toggle('Уведомлять об ошибке выполнения', true),
  notifyAccount: toggle('Уведомлять о необходимости входа', true),
  notifySubagent: toggle('Уведомлять о завершении субагентов', false),
  notifyWorkflow: toggle('Уведомлять о завершении workflow', false),
  notifyOnMount: toggle('Проверочное уведомление при каждой загрузке плагина', false),
  onlyRootSessions: toggle('Уведомления о завершении — только для корневых сессий', true),
  useSessionTitle: toggle('Показывать имя сессии первой строкой', true),
  stripMarkdown: toggle('Убирать markdown-разметку из текста', true),
  titleMaxChars: integer('Максимальная длина первой строки, символы', 54, 1, 500),
  bodyMaxChars: integer('Максимальная длина второй строки, символы', 110, 1, 2000),
  titleCacheTtlMs: number('Кеш имени сессии, миллисекунды', 30000),
  approvalDelayMs: number('Задержка уведомления о подтверждении, миллисекунды (0 — сразу)', 0),
  questionDelayMs: number('Задержка уведомления о вопросе, миллисекунды (0 — сразу)', 0),
  idleGraceMs: number('Простой, после которого считать ход завершённым, миллисекунды', 4000),
  dedupeWindowMs: number('Окно подавления одинаковых уведомлений, миллисекунды', 1500),
  logEnabled: toggle('Вести журнал уведомлений', true),
  logPath: z.string().default('').description('Путь журнала; пусто — журнал dsh-notify в каталоге DSH_HOME'),
  logMaxBytes: number('Размер ротации журнала, байты', 262144),
}).description('Тосты движка dsh-notify: тёмный баннер DSH в правом нижнем углу и запись в Центр уведомлений Windows')

/** Alternative local desktop-notifications snapshot, without enabled; notifyComplete follows the user's profile (false). */
const desktopSchema = z.object({
  appId: z.string().default('com.deepseek.dsh').description('AppUserModelID уведомления; по умолчанию собственный AUMID DSH'),
  sound: toggle('Проигрывать звук уведомления', true),
  useElectron: toggle('Пробовать встроенное уведомление Electron, если хост работает в главном процессе Electron', true),
  powershellPath: z.string().default('').description('Путь к PowerShell; пусто — автопоиск powershell.exe, затем pwsh.exe'),
  notifyApproval: toggle('Уведомлять о запросе подтверждения', true),
  notifyQuestion: toggle('Уведомлять о вопросе, ожидающем ответа', true),
  notifyComplete: toggle('Уведомлять о завершении задачи', false),
  notifyError: toggle('Уведомлять об ошибке выполнения', true),
  notifyAccount: toggle('Уведомлять о необходимости входа', true),
  notifySubagent: toggle('Уведомлять о завершении субагентов', false),
  notifyWorkflow: toggle('Уведомлять о завершении workflow', false),
  notifyOnMount: toggle('Проверочное уведомление при каждой загрузке плагина', false),
  onlyRootSessions: toggle('Уведомления о завершении — только для корневых сессий', true),
  useSessionTitle: toggle('Показывать имя сессии первой строкой', true),
  stripMarkdown: toggle('Убирать markdown-разметку из текста', true),
  titleMaxChars: integer('Максимальная длина первой строки, символы', 60, 1, 500),
  bodyMaxChars: integer('Максимальная длина второй строки, символы', 180, 1, 2000),
  titleCacheTtlMs: number('Кеш имени сессии, миллисекунды', 30000),
  approvalDelayMs: number('Задержка уведомления о подтверждении, миллисекунды (0 — сразу)', 0),
  questionDelayMs: number('Задержка уведомления о вопросе, миллисекунды (0 — сразу)', 0),
  idleGraceMs: number('Простой, после которого считать ход завершённым, миллисекунды', 4000),
  dedupeWindowMs: number('Окно подавления одинаковых уведомлений, миллисекунды', 1500),
  logEnabled: toggle('Вести журнал уведомлений', true),
  logPath: z.string().default('').description('Путь журнала; пусто — журнал desktop-notifications в каталоге DSH_HOME'),
  logMaxBytes: number('Размер ротации журнала, байты', 262144),
}).description('Тосты альтернативного движка dsh-desktop-notifications (локальный снимок): Electron или PowerShell WPF-баннер')

/**
 * Fine-grained settings. No field here is itself volatile: the whole options object is one volatile reference.
 * Only the fields declared below are part of the supported contract: unknown nested keys may be shown by a generic
 * form, but the DSH runtime drops them on save; they are not promised to survive a settings round-trip.
 */
const OptionsSchema = z.object({
  taskAgents: z.object({
    agentsDirs: z.array(z.string()).default([]).description('Каталоги markdown-определений агентов; пусто — родные ~/.config/opencode/agents и ~/.config/opencode/agent'),
    toolName: z.string().default('task').disabled(true).description('Фиксировано: task (inline-карточки привязаны к имени)'),
    descriptionLimit: integer('Предел длины описания агента в схеме инструмента, символы', 240, 3, 4000),
    wait: fixedToggle('Внутреннее ожидание task-agents; всегда выключено — ожиданием управляет мастер-тумблер «Ожидание субагента»'),
    waitSubagent: fixedToggle('Внутренняя обёртка plain subagent в task-agents; всегда выключена — ожиданием управляет мастер-тумблер «Ожидание субагента»'),
  }).description('Агенты task: каталоги определений, имя инструмента и описание карточек'),
  notifications: z.object({
    showToasts: toggle('Показывать тосты (трей мигает независимо от них)', true),
    toastEngine: z.union([
      z.const('dsh-notify'),
      z.const('dsh-desktop-notifications'),
    ]).default('dsh-notify').description('Движок тостов: dsh-notify (основной) или dsh-desktop-notifications (альтернатива); одновременно работает не более одного'),
    tray: traySchema,
    notify: notifySchema,
    desktop: desktopSchema,
  }).description('Уведомления: мигание трея первично, тосты вторичны; движок тостов ровно один'),
  waitForSubagent: z.object({
    maxWaitMs: z.number().min(0).step(1).default(0).description('Максимальное время ожидания ребёнка, миллисекунды (0 — без ограничения)'),
    waitForDescendants: toggle('Ждать также запущенных потомков ребёнка', true),
    tools: z.array(z.string()).default([...BASE_WAIT_TOOLS]).description('Инструменты, порождающие ребёнка и перехватываемые единым ожиданием; имена task и delegate_agent добавляются автоматически'),
    pollIntervalMs: integer('Интервал перепроверки занятости потомков, миллисекунды', 1000, 10, 60000),
  }).description('Единое ожидание субагента для task, subagent, subagent_fork и delegate_agent (мастер-тумблер waitForSubagent)'),
  agentDelegate: z.object({
    toolName: z.string().default('delegate_agent').description('Имя инструмента делегирования по пресетам DSH; провайдер всегда spawn'),
  }).description('Инструмент delegate_agent: каталог пресетов DSH в system prompt и запуск ребёнка через spawn'),
}).description('Тонкие настройки всех фич OpenCode Old UI')

/** Defaults computed by the schema itself — the single source of truth for the host composer and form. */
function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value
  for (const key of Object.keys(value)) deepFreeze(value[key])
  return Object.freeze(value)
}

/** Complete plain default snapshot of options (the value the volatile options ref returns when nothing is overridden). */
export const defaultOptions = deepFreeze(OptionsSchema({}))

/** Complete plain defaults of the whole row config. */
export const DEFAULTS = Object.freeze({
  ...MASTER_DEFAULTS,
  options: defaultOptions,
})

/** Validated options snapshot: fills every missing nested field from the schema defaults. Throws on invalid values. */
export function normalizeOptions(raw) {
  return OptionsSchema(raw === undefined || raw === null ? {} : raw)
}

/** Row configuration schema: eight volatile master toggles plus one volatile object with all fine settings. */
export const Config = z.object({
  taskAgents: z.boolean().default(true).volatile().description('Инструмент task и inline-карточки opencode-агентов (каталог ~/.config/opencode/agents)'),
  rightbarPin: z.boolean().default(true).volatile().description('Правая панель на Files при входе в сессию или проект'),
  compactButton: z.boolean().default(true).volatile().description('Кнопка /compact в composer'),
  notifications: z.boolean().default(true).volatile().description('Уведомления: мигание трея и панели задач первично, тосты вторичны'),
  waitForSubagent: z.boolean().default(true).volatile().description('Ждать завершения субагента для task, subagent, subagent_fork и delegate_agent'),
  agentDelegate: z.boolean().default(true).volatile().description('Инструмент delegate_agent по пресетам DSH и каталог пресетов в system prompt'),
  fileDrag: z.boolean().default(true).volatile().description('Перетаскивание файлов из Files в composer'),
  messageRewind: z.boolean().default(true).volatile().description('Редактирование и диалоговый откат сообщений; файлы на диске не восстанавливаются (исходная ветка удаляется)'),
  options: OptionsSchema.default(defaultOptions).volatile().description('Тонкие настройки всех фич: taskAgents, notifications, waitForSubagent, agentDelegate'),
})
