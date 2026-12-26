/**
 * OpenCode Old UI — собственная компактная форма настроек единого плагина.
 *
 * Файл не является ESM/CJS-модулем: генератор scripts/build-client.mjs
 * встраивает его как классический JS внутрь общей фабрики клиентского
 * бандла. Единственное top-level объявление — функция-фабрика ниже.
 *
 * Контракт DSH 0.3.0-rc.5:
 *   - Cordis-плагин { name, inject: ['slots', 'configForms'], apply };
 *   - страница ряда в Plugin Manager: слот plugins.row.config, key = package#row.id;
 *   - восемь мастер-тумблеров применяются сразу (top-level volatile booleans);
 *   - тонкие настройки живут в top-level volatile options и сохраняются
 *     одним атомарным mutate по явной кнопке, с черновиком и валидацией.
 *
 * Никаких сетевых запросов, уведомлений, трея или PowerShell форма не делает:
 * единственный побочный канал записи — configForms.mutate.
 */
function createOldUiSettingsFormPlugin(require) {
  'use strict'

  const React = require('react')
  if (React === null || (typeof React !== 'object' && typeof React !== 'function')) {
    throw new TypeError('opencode-old-ui-settings-form: React runtime is unavailable')
  }
  const h = React.createElement
  const useCallback = React.useCallback
  const useEffect = React.useEffect
  const useRef = React.useRef
  const useState = React.useState
  const useSyncExternalStore = React.useSyncExternalStore

  const PLUGIN_NAME = 'opencode-old-ui-settings-form'
  const ENTRY_ID = 'opencode-old-ui'
  const ROW_KEY = 'dsh-opencode-old-ui-experience-ak#opencode-old-ui'
  const SLOT_NAME = 'plugins.row.config'
  const STYLE_ATTR = 'data-dsh-old-ui-settings-style'
  const VIEW_ATTR = 'data-dsh-old-ui-settings'

  /* ───────────────────────── Мастер-тумблеры ───────────────────────── */

  const MASTERS = [
    {
      key: 'taskAgents',
      glyph: '✦',
      label: 'Task-агенты',
      description: 'Инструмент task и inline-карточки opencode-агентов из ~/.config/opencode/agents.',
    },
    {
      key: 'rightbarPin',
      glyph: '▥',
      label: 'Правая панель: Files',
      description: 'При входе в сессию или проект справа автоматически открывается панель Files.',
    },
    {
      key: 'compactButton',
      glyph: '/',
      label: 'Кнопка /compact',
      description: 'Кнопка быстрого сжатия контекста в поле ввода сообщения (composer).',
    },
    {
      key: 'notifications',
      glyph: '◉',
      label: 'Уведомления',
      description: 'Мигание трея и панели задач первично, тосты вторичны. Трей работает и при выключенных тостах.',
    },
    {
      key: 'waitForSubagent',
      glyph: '◷',
      label: 'Ожидание субагента',
      description: 'Родитель ждёт завершения ребёнка для task, subagent, subagent_fork и delegate_agent. Выключено — вызовы асинхронны.',
    },
    {
      key: 'agentDelegate',
      glyph: '⇄',
      label: 'Агент-делегат delegate_agent',
      description: 'Инструмент delegate_agent: запуск субагента по пресету DSH через spawn и каталог пресетов в system prompt.',
    },
    {
      key: 'fileDrag',
      glyph: '⇩',
      label: 'Перетаскивание файлов',
      description: 'Drag-and-drop файлов из панели Files прямо в поле ввода сообщения.',
    },
    {
      key: 'messageRewind',
      glyph: '↺',
      label: 'Перемотка сообщений',
      description: 'Редактирование и откат сообщений в переписке: файлы на диске и внешние эффекты не восстанавливаются. Осторожно: операция деструктивна для исходной ветки диалога.',
    },
  ]
  const MASTER_BY_KEY = new Map(MASTERS.map((item) => [item.key, item]))

  /* ───────────────────────── Метаданные тонких настроек ─────────────────────────
   * Единственный источник истины по составу, типам и границам — lib/config.js.
   * Здесь только человеческие подписи, пояснения и параметры контролов.
   * defaultValue используется как безопасный запасной вариант при неполном
   * снимке; штатный Host всегда присылает полный options с дефолтами схемы.
   */

  function defineField(path, kind, label, hint, extra) {
    const field = {
      path: path,
      key: JSON.stringify(path),
      domId: 'olu-fine-' + path.map((segment) => String(segment).replace(/[^A-Za-z0-9_-]/g, '_')).join('-'),
      kind: kind,
      label: label,
      hint: hint,
    }
    if (extra !== undefined) {
      const keys = Object.keys(extra)
      for (let index = 0; index < keys.length; index += 1) field[keys[index]] = extra[keys[index]]
    }
    return field
  }

  const BOOL = (path, label, hint, extra) => defineField(path, 'boolean', label, hint, extra)
  const INT = (path, label, hint, extra) => defineField(path, 'integer', label, hint, extra)
  const NUM = (path, label, hint, extra) => defineField(path, 'number', label, hint, extra)
  const STR = (path, label, hint, extra) => defineField(path, 'string', label, hint, extra)
  const ENUM = (path, label, hint, options, extra) => defineField(path, 'enum', label, hint, Object.assign({ options: options }, extra))
  const LINES = (path, label, hint, extra) => defineField(path, 'string-list', label, hint, Object.assign({ format: 'lines' }, extra))
  const NAMES = (path, label, hint, extra) => defineField(path, 'string-list', label, hint, Object.assign({ format: 'names' }, extra))

  /* Task-агенты */
  const TASK_FIELDS = [
    LINES(['taskAgents', 'agentsDirs'], 'Каталоги определений агентов',
      'Каталоги markdown-определений агентов, по одному пути в строке. Пусто — родные каталоги ~/.config/opencode/agents и ~/.config/opencode/agent.',
      { defaultValue: [], rows: 3, placeholder: 'C:\\Users\\имя\\.config\\opencode\\agents' }),
    STR(['taskAgents', 'toolName'], 'Имя инструмента task',
      'Фиксировано: task — inline-карточки привязаны к имени инструмента; выбор имени недоступен.',
      {
        defaultValue: 'task',
        fixed: true,
        fixedValue: 'task',
        fixedBadge: 'Фиксировано',
        fixedTitle: 'Значение зафиксировано: inline-карточки task-agents привязаны к имени инструмента task',
      }),
    INT(['taskAgents', 'descriptionLimit'], 'Предел длины описания агента',
      'Максимальная длина описания агента в схеме инструмента, символы. От 3 до 4000.',
      { defaultValue: 240, min: 3, max: 4000, unit: 'симв.' }),
    BOOL(['taskAgents', 'wait'], 'Внутреннее ожидание task-агентов',
      'Не изменяется вручную: ожиданием управляет мастер-тумблер «Ожидание субагента». Task-агенты всегда работают асинхронно и не дублируют ожидание; единый адаптер ждёт выполнения для task, subagent, subagent_fork и delegate_agent.',
      { code: 'wait', fixed: true, defaultValue: false }),
    BOOL(['taskAgents', 'waitSubagent'], 'Внутренняя обёртка plain subagent',
      'Не изменяется вручную: всегда выключена. Ожиданием plain subagent управляет мастер-тумблер «Ожидание субагента» через единый адаптер, поэтому task-агенты не оборачивают subagent повторно.',
      { code: 'waitSubagent', fixed: true, defaultValue: false }),
  ]

  /* Уведомления · Общие */
  const NOTIFICATIONS_GENERAL_FIELDS = [
    BOOL(['notifications', 'showToasts'], 'Показывать тосты',
      'Вторичные уведомления — всплывающие тосты. Мигание трея и панели задач первично и продолжает работать, даже когда тосты выключены.',
      { defaultValue: true }),
    ENUM(['notifications', 'toastEngine'], 'Движок тостов',
      'Работает ровно один движок: dsh-notify (основной) или dsh-desktop-notifications (альтернатива). Тонкие настройки обоих движков доступны ниже.',
      [
        { value: 'dsh-notify', label: 'dsh-notify — основной (тёмный баннер DSH)' },
        { value: 'dsh-desktop-notifications', label: 'dsh-desktop-notifications — альтернатива (Electron / WPF)' },
      ],
      { defaultValue: 'dsh-notify' }),
  ]

  /* Уведомления · Мигание трея (dsh-tray-flash) */
  const TRAY_FIELDS = [
    BOOL(['notifications', 'tray', 'flashCaption'], 'Мигать также заголовком окна',
      'Мигать заголовком окна, а не только кнопкой панели задач.', { defaultValue: true }),
    BOOL(['notifications', 'tray', 'onlyWhenUnfocused'], 'Только когда окно не в фокусе',
      'Не мигать, когда окно DSH уже активно.', { defaultValue: true }),
    BOOL(['notifications', 'tray', 'flashUntilMouseMoves'], 'Мигать до движения указателя',
      'Не прекращать мигание до движения указателя, если окно уже было в фокусе.', { defaultValue: true }),
    INT(['notifications', 'tray', 'maxFlashSeconds'], 'Предохранитель от вечного мигания',
      'Максимальная длительность мигания, секунды. 0 — без ограничения.',
      { defaultValue: 1800, min: 0, max: 86400, unit: 'с' }),
    BOOL(['notifications', 'tray', 'ignoreInterrupted'], 'Пропускать прерванные ходы',
      'Не мигать на прерванных, отменённых и остановленных ходах.', { defaultValue: true }),
    BOOL(['notifications', 'tray', 'ignoreSubagent'], 'Пропускать субагентов и форки',
      'Не мигать на сессиях субагентов и форков.', { defaultValue: true }),
    INT(['notifications', 'tray', 'flashTimeout'], 'Таймаут FlashWindowEx',
      'Таймаут FlashWindowEx (dwTimeout), миллисекунды.',
      { defaultValue: 0, min: 0, max: 60000, unit: 'мс' }),
    INT(['notifications', 'tray', 'flashCount'], 'Число вспышек FlashWindowEx',
      'Число вспышек FlashWindowEx (uCount). 0 — мигать до перевода окна в фокус.',
      { defaultValue: 0, min: 0, max: 100000 }),
    INT(['notifications', 'tray', 'pollIntervalMs'], 'Интервал опроса окна',
      'Интервал опроса фокуса и живости окна, миллисекунды. От 200 до 5000.',
      { defaultValue: 1000, min: 200, max: 5000, unit: 'мс' }),
    BOOL(['notifications', 'tray', 'allowTestFlash'], 'Loopback-маршруты самопроверки',
      'Регистрировать loopback-маршруты самопроверки мигания.', { defaultValue: true }),
    BOOL(['notifications', 'tray', 'trayBlink'], 'Мигать иконкой в области уведомлений',
      'Мигать иконкой трея, как QQ.', { defaultValue: true }),
    INT(['notifications', 'tray', 'trayBlinkIntervalMs'], 'Полупериод мигания иконки трея',
      'Полупериод мигания иконки трея, миллисекунды. От 100 до 5000.',
      { defaultValue: 600, min: 100, max: 5000, unit: 'мс' }),
    BOOL(['notifications', 'tray', 'stopWhenDotsClear'], 'Ждать исчезновения всех точек внимания',
      'Мигать, пока горят точки внимания; снимать их может только исчезновение всех точек.', { defaultValue: true }),
    BOOL(['notifications', 'tray', 'virtualMainDot'], 'Виртуальная точка главной сессии',
      'Давать главной сессии виртуальную точку непрочитанного.', { defaultValue: true }),
    INT(['notifications', 'tray', 'dotsStaleSeconds'], 'Доверять отчёту о точках',
      'Сколько секунд доверять отчёту клиента о точках, секунды. От 5 до 3600.',
      { defaultValue: 60, min: 5, max: 3600, unit: 'с' }),
  ]

  /* Общие для dsh-notify и desktop-notifications поля уведомлений о событиях. */
  function eventFields(prefix, singleLineDefault, bodyLineDefault) {
    return [
      BOOL(prefix.concat('notifyApproval'), 'Запрос подтверждения',
        'Уведомлять о запросе подтверждения.', { defaultValue: true }),
      BOOL(prefix.concat('notifyQuestion'), 'Вопрос, ожидающий ответа',
        'Уведомлять о вопросе, ожидающем ответа.', { defaultValue: true }),
      BOOL(prefix.concat('notifyComplete'), 'Завершение задачи',
        'Уведомлять о завершении задачи.', { defaultValue: false }),
      BOOL(prefix.concat('notifyError'), 'Ошибка выполнения',
        'Уведомлять об ошибке выполнения.', { defaultValue: true }),
      BOOL(prefix.concat('notifyAccount'), 'Требуется вход',
        'Уведомлять о необходимости входа.', { defaultValue: true }),
      BOOL(prefix.concat('notifySubagent'), 'Завершение субагентов',
        'Уведомлять о завершении субагентов.', { defaultValue: false }),
      BOOL(prefix.concat('notifyWorkflow'), 'Завершение workflow',
        'Уведомлять о завершении workflow.', { defaultValue: false }),
      BOOL(prefix.concat('notifyOnMount'), 'Проверочное уведомление при загрузке',
        'Проверочное уведомление при каждой загрузке плагина.', { defaultValue: false, dangerous: true }),
      BOOL(prefix.concat('onlyRootSessions'), 'Только корневые сессии',
        'Уведомления о завершении — только для корневых сессий.', { defaultValue: true }),
      BOOL(prefix.concat('useSessionTitle'), 'Имя сессии первой строкой',
        'Показывать имя сессии первой строкой.', { defaultValue: true }),
      BOOL(prefix.concat('stripMarkdown'), 'Убирать markdown-разметку',
        'Убирать markdown-разметку из текста.', { defaultValue: true }),
      INT(prefix.concat('titleMaxChars'), 'Максимум первой строки',
        'Максимальная длина первой строки, символы. От 1 до 500.',
        { defaultValue: singleLineDefault, min: 1, max: 500, unit: 'симв.' }),
      INT(prefix.concat('bodyMaxChars'), 'Максимум второй строки',
        'Максимальная длина второй строки, символы. От 1 до 2000.',
        { defaultValue: bodyLineDefault, min: 1, max: 2000, unit: 'симв.' }),
      NUM(prefix.concat('titleCacheTtlMs'), 'Кеш имени сессии',
        'Кеш имени сессии, миллисекунды.',
        { defaultValue: 30000, min: 0, unit: 'мс' }),
      NUM(prefix.concat('approvalDelayMs'), 'Задержка уведомления о подтверждении',
        'Задержка уведомления о подтверждении, миллисекунды. 0 — сразу.',
        { defaultValue: 0, min: 0, unit: 'мс' }),
      NUM(prefix.concat('questionDelayMs'), 'Задержка уведомления о вопросе',
        'Задержка уведомления о вопросе, миллисекунды. 0 — сразу.',
        { defaultValue: 0, min: 0, unit: 'мс' }),
      NUM(prefix.concat('idleGraceMs'), 'Простой до завершения хода',
        'Простой, после которого считать ход завершённым, миллисекунды.',
        { defaultValue: 4000, min: 0, unit: 'мс' }),
      NUM(prefix.concat('dedupeWindowMs'), 'Окно подавления одинаковых уведомлений',
        'Окно подавления одинаковых уведомлений, миллисекунды.',
        { defaultValue: 1500, min: 0, unit: 'мс' }),
      BOOL(prefix.concat('logEnabled'), 'Вести журнал уведомлений',
        'Записывать события движка в журнал.', { defaultValue: true }),
    ]
  }

  /* Уведомления · Тосты dsh-notify (основной движок) */
  const NOTIFY_FIELDS = [
    STR(['notifications', 'notify', 'appId'], 'AppUserModelID уведомления',
      'AppUserModelID (AUMID) для Центра уведомлений Windows; по умолчанию собственный AUMID DSH.',
      { defaultValue: 'com.deepseek.dsh', placeholder: 'com.deepseek.dsh' }),
    BOOL(['notifications', 'notify', 'sound'], 'Звук уведомления',
      'Проигрывать звук уведомления.', { defaultValue: true }),
    STR(['notifications', 'notify', 'powershellPath'], 'Путь к PowerShell',
      'Путь к PowerShell. Пусто — автопоиск powershell.exe, затем pwsh.exe.',
      { defaultValue: '', placeholder: 'Автопоиск: powershell.exe → pwsh.exe' }),
    BOOL(['notifications', 'notify', 'popup'], 'Собственный тёмный баннер DSH',
      'Показывать собственный тёмный баннер DSH вместо системного уведомления.', { defaultValue: true }),
    ENUM(['notifications', 'notify', 'theme'], 'Тема баннера',
      'Оформление собственного баннера: как в DSH (auto) либо принудительно тёмная или светлая.',
      [
        { value: 'auto', label: 'Авто — как в DSH' },
        { value: 'dark', label: 'Тёмная' },
        { value: 'light', label: 'Светлая' },
      ],
      { defaultValue: 'auto' }),
  ].concat(eventFields(['notifications', 'notify'], 54, 110), [
    STR(['notifications', 'notify', 'logPath'], 'Путь к журналу',
      'Путь журнала. Пусто — журнал dsh-notify в каталоге DSH_HOME.',
      { defaultValue: '', placeholder: 'По умолчанию — журнал dsh-notify в DSH_HOME' }),
    NUM(['notifications', 'notify', 'logMaxBytes'], 'Размер ротации журнала',
      'Размер журнала, после которого выполняется ротация, байты.',
      { defaultValue: 262144, min: 0, unit: 'байт' }),
  ])

  /* Уведомления · Тосты dsh-desktop-notifications (альтернативный движок) */
  const DESKTOP_FIELDS = [
    STR(['notifications', 'desktop', 'appId'], 'AppUserModelID уведомления',
      'AppUserModelID (AUMID) для Центра уведомлений Windows; по умолчанию собственный AUMID DSH.',
      { defaultValue: 'com.deepseek.dsh', placeholder: 'com.deepseek.dsh' }),
    BOOL(['notifications', 'desktop', 'sound'], 'Звук уведомления',
      'Проигрывать звук уведомления.', { defaultValue: true }),
    BOOL(['notifications', 'desktop', 'useElectron'], 'Пробовать встроенное уведомление Electron',
      'Использовать встроенное уведомление Electron, если хост работает в главном процессе Electron.', { defaultValue: true }),
    STR(['notifications', 'desktop', 'powershellPath'], 'Путь к PowerShell',
      'Путь к PowerShell. Пусто — автопоиск powershell.exe, затем pwsh.exe.',
      { defaultValue: '', placeholder: 'Автопоиск: powershell.exe → pwsh.exe' }),
  ].concat(eventFields(['notifications', 'desktop'], 60, 180), [
    STR(['notifications', 'desktop', 'logPath'], 'Путь к журналу',
      'Путь журнала. Пусто — журнал desktop-notifications в каталоге DSH_HOME.',
      { defaultValue: '', placeholder: 'По умолчанию — журнал desktop-notifications в DSH_HOME' }),
    NUM(['notifications', 'desktop', 'logMaxBytes'], 'Размер ротации журнала',
      'Размер журнала, после которого выполняется ротация, байты.',
      { defaultValue: 262144, min: 0, unit: 'байт' }),
  ])

  /* Ожидание субагента (единый waiter-адаптер) */
  const WAIT_FIELDS = [
    INT(['waitForSubagent', 'maxWaitMs'], 'Максимальное время ожидания',
      'Сколько миллисекунд родитель ждёт ребёнка. 0 — без ограничения.',
      { defaultValue: 0, min: 0, unit: 'мс' }),
    BOOL(['waitForSubagent', 'waitForDescendants'], 'Ждать также потомков',
      'Ждать завершения не только ребёнка, но и запущенных им потомков.', { defaultValue: true }),
    NAMES(['waitForSubagent', 'tools'], 'Инструменты, ожидание которых перехватывает адаптер',
      'Имена инструментов — по одному в строке или через запятую. * — все инструменты. Базовые task, subagent, subagent_fork, delegate_agent и настроенные имена task/delegate_agent добавляются автоматически; список можно дополнить своими именами.',
      { defaultValue: ['task', 'subagent', 'subagent_fork', 'delegate_agent'], rows: 4, placeholder: 'task\nsubagent\nsubagent_fork\ndelegate_agent\n*' }),
    INT(['waitForSubagent', 'pollIntervalMs'], 'Интервал проверки занятости потомков',
      'Как часто перепроверять занятость потомков, миллисекунды. От 10 до 60000.',
      { defaultValue: 1000, min: 10, max: 60000, unit: 'мс' }),
  ]

  /* Агент-делегат (delegate_agent) */
  const DELEGATE_FIELDS = [
    STR(['agentDelegate', 'toolName'], 'Имя инструмента делегирования',
      'Под этим именем регистрируется delegate_agent. Провайдер фиксирован: spawn. Имя не может быть пустым или содержать пробелы.',
      { defaultValue: 'delegate_agent', placeholder: 'delegate_agent', normalize: 'tool-name' }),
  ]

  /* ───────────────────────── Группы формы ───────────────────────── */

  const FINE_GROUPS = [
    {
      id: 'taskAgents',
      master: 'taskAgents',
      glyph: '✦',
      title: 'Task-агенты',
      fields: TASK_FIELDS,
    },
    {
      id: 'notifications',
      master: 'notifications',
      glyph: '◉',
      title: 'Уведомления',
      fields: [],
      subgroups: [
        { id: 'notifications.general', engine: null, glyph: '≡', title: 'Общие', fields: NOTIFICATIONS_GENERAL_FIELDS },
        { id: 'notifications.tray', engine: null, glyph: '◉', title: 'Мигание трея', fields: TRAY_FIELDS },
        { id: 'notifications.notify', engine: 'dsh-notify', glyph: '▣', title: 'Тосты dsh-notify', fields: NOTIFY_FIELDS },
        { id: 'notifications.desktop', engine: 'dsh-desktop-notifications', glyph: '▢', title: 'Тосты desktop-notifications', fields: DESKTOP_FIELDS },
      ],
    },
    {
      id: 'waitForSubagent',
      master: 'waitForSubagent',
      glyph: '◷',
      title: 'Ожидание субагента',
      fields: WAIT_FIELDS,
    },
    {
      id: 'agentDelegate',
      master: 'agentDelegate',
      glyph: '⇄',
      title: 'Агент-делегат',
      fields: DELEGATE_FIELDS,
    },
  ]

  const KNOWN_TOP_KEYS = new Set(['taskAgents', 'notifications', 'waitForSubagent', 'agentDelegate'])
  const KNOWN_NOTIFICATION_KEYS = new Set(['showToasts', 'toastEngine', 'tray', 'notify', 'desktop'])

  const CSS = [
    '.olu-settings{',
    '  --olu-text:var(--dsw-alias-label-primary,#0f1115);',
    '  --olu-text-2:var(--dsw-alias-label-secondary,#4b5563);',
    '  --olu-surface:var(--dsw-alias-bg-layer-1,#ffffff);',
    '  --olu-surface-2:var(--dsw-alias-bg-layer-2,#ffffff);',
    '  --olu-border:var(--dsw-alias-border-l3,rgba(15,23,42,.12));',
    '  --olu-border-soft:var(--dsw-alias-border-l2,rgba(15,23,42,.08));',
    '  --olu-fill:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06));',
    '  --olu-fill-strong:var(--dsw-alias-interactive-bg-active,rgba(38,49,72,.1));',
    '  --olu-skeleton:var(--dsw-alias-bg-skeleton,rgba(38,49,72,.08));',
    '  --olu-control-border:#8791a0;',
    '  --olu-track-off:#8e98a8;',
    '  --olu-thumb:#ffffff;',
    '  --olu-accent:var(--dsw-static-blue-800,#1d4ed8);',
    '  --olu-accent-solid:var(--dsw-static-blue-600,#2563eb);',
    '  --olu-accent-solid-hover:var(--dsw-static-blue-800,#1d4ed8);',
    '  --olu-focus:var(--dsw-static-blue-600,#2563eb);',
    '  --olu-on-accent:#ffffff;',
    '  --olu-accent-soft:rgba(37,99,235,.085);',
    '  --olu-accent-softer:rgba(37,99,235,.045);',
    '  --olu-accent-border:rgba(37,99,235,.28);',
    '  --olu-ok:#15803d;',
    '  --olu-ok-soft:rgba(21,128,61,.09);',
    '  --olu-err:#b42318;',
    '  --olu-err-soft:rgba(180,35,24,.07);',
    '  --olu-err-border:rgba(180,35,24,.28);',
    '  --olu-warn:#92400e;',
    '  --olu-warn-soft:rgba(245,158,11,.11);',
    '  --olu-warn-border:rgba(217,119,6,.26);',
    '  --olu-shadow:0 1px 2px rgba(15,23,42,.04);',
    '  --olu-mono:ui-monospace,"Cascadia Mono",Consolas,"Liberation Mono",monospace;',
    '  display:block;box-sizing:border-box;width:100%;max-width:100%;min-width:0;',
    '  color:var(--olu-text);font-size:13px;line-height:1.45;text-align:left;',
    '  container-type:inline-size;container-name:olu-settings;',
    '}',
    'body[data-ds-dark-theme] .olu-settings{',
    '  --olu-control-border:rgba(255,255,255,.3);',
    '  --olu-track-off:rgba(148,163,184,.5);',
    '  --olu-accent:var(--dsw-static-deepseek-400,#7aaaff);',
    '  --olu-accent-solid:var(--dsw-static-deepseek-400,#7aaaff);',
    '  --olu-accent-solid-hover:var(--dsw-static-deepseek-300,#a0c4ff);',
    '  --olu-focus:var(--dsw-static-deepseek-400,#7aaaff);',
    '  --olu-on-accent:#0b1220;',
    '  --olu-thumb-on:#0b1220;',
    '  --olu-accent-soft:rgba(122,170,255,.15);',
    '  --olu-accent-softer:rgba(122,170,255,.075);',
    '  --olu-accent-border:rgba(122,170,255,.36);',
    '  --olu-ok:#4ade80;',
    '  --olu-ok-soft:rgba(74,222,128,.11);',
    '  --olu-err:#fca5a5;',
    '  --olu-err-soft:rgba(252,165,165,.1);',
    '  --olu-err-border:rgba(252,165,165,.32);',
    '  --olu-warn:#fcd34d;',
    '  --olu-warn-soft:rgba(252,211,77,.1);',
    '  --olu-warn-border:rgba(252,211,77,.28);',
    '  --olu-shadow:none;',
    '}',
    '.olu-settings *,.olu-settings *::before,.olu-settings *::after{box-sizing:border-box;}',
    '.olu-settings button,.olu-settings input,.olu-settings select,.olu-settings textarea{font-family:inherit;}',
    '.olu-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;}',
    '.olu-stack{display:flex;flex-direction:column;gap:14px;min-width:0;}',
    /* Заголовок страницы */
    '.olu-intro{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:10px 18px;padding:2px 2px 0;}',
    '.olu-intro-copy{flex:1 1 300px;min-width:0;}',
    '.olu-title{margin:0;font-size:17px;line-height:1.3;font-weight:650;letter-spacing:-.015em;color:var(--olu-text);}',
    '.olu-lead{margin:5px 0 0;max-width:68ch;font-size:13px;line-height:1.5;color:var(--olu-text-2);}',
    '.olu-core{display:inline-flex;align-items:center;gap:7px;flex:none;margin-top:1px;padding:5px 10px;border-radius:999px;background:var(--olu-fill);border:1px solid var(--olu-border-soft);color:var(--olu-text-2);font-size:12px;line-height:1.35;white-space:nowrap;}',
    '.olu-core-glyph{color:var(--olu-accent);font-size:12px;line-height:1;}',
    '.olu-core strong{font-weight:600;color:var(--olu-text);}',
    /* Уведомления (banner) */
    '.olu-notice{display:flex;align-items:flex-start;gap:8px;margin:2px 0 2px;padding:8px 10px;border-radius:10px;border:1px solid var(--olu-border);background:var(--olu-fill);color:var(--olu-text-2);font-size:12.5px;line-height:1.45;}',
    '.olu-notice[data-kind="warning"]{border-color:var(--olu-warn-border);background:var(--olu-warn-soft);color:var(--olu-text);}',
    '.olu-notice[data-kind="info"]{border-color:var(--olu-accent-border);background:var(--olu-accent-softer);}',
    '.olu-notice-glyph{flex:none;margin-top:1px;font-size:12px;line-height:1.4;color:var(--olu-accent);}',
    '.olu-notice[data-kind="warning"] .olu-notice-glyph{color:var(--olu-warn);font-weight:700;}',
    '.olu-alert{display:flex;align-items:flex-start;gap:8px;padding:9px 11px;border-radius:10px;border:1px solid var(--olu-err-border);background:var(--olu-err-soft);color:var(--olu-err);font-size:12.5px;line-height:1.45;}',
    '.olu-alert-glyph{flex:none;display:inline-grid;place-items:center;width:16px;height:16px;margin-top:1px;border-radius:50%;background:currentColor;font-size:11px;font-weight:700;line-height:1;}',
    '.olu-alert-glyph>span{color:var(--olu-surface);}',
    'body[data-ds-dark-theme] .olu-alert-glyph>span{color:#1b1b1d;}',
    '.olu-alert-body{min-width:0;flex:1;}',
    '.olu-alert-title{font-weight:600;}',
    '.olu-alert ul{margin:3px 0 0;padding-left:16px;}',
    '.olu-alert li+li{margin-top:2px;}',
    /* Мастер-секция */
    '.olu-masters{padding:15px 15px 15px;border:1px solid var(--olu-border);border-radius:16px;background:var(--olu-surface);box-shadow:var(--olu-shadow);min-width:0;}',
    '.olu-masters-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin-bottom:11px;}',
    '.olu-masters-heading{min-width:0;flex:1 1 220px;}',
    '.olu-section-title{margin:0;font-size:13.5px;line-height:1.35;font-weight:650;letter-spacing:.002em;color:var(--olu-text);}',
    '.olu-section-sub{margin:2px 0 0;font-size:12px;line-height:1.45;color:var(--olu-text-2);}',
    '.olu-status{display:inline-flex;align-items:center;gap:6px;flex:none;padding:3px 9px;border-radius:999px;border:1px solid transparent;font-size:12px;font-weight:550;line-height:1.4;white-space:nowrap;}',
    '.olu-status[data-kind="saving"]{color:var(--olu-accent);background:var(--olu-accent-soft);border-color:var(--olu-accent-border);}',
    '.olu-status[data-kind="saved"]{color:var(--olu-ok);background:var(--olu-ok-soft);}',
    '.olu-status[data-kind="error"]{color:var(--olu-err);background:var(--olu-err-soft);border-color:var(--olu-err-border);}',
    '.olu-check-glyph{font-size:11px;line-height:1;font-weight:700;}',
    '.olu-spinner{display:inline-block;flex:none;width:10px;height:10px;border-radius:50%;border:1.6px solid currentColor;border-right-color:transparent;animation:olu-spin .7s linear infinite;}',
    '@keyframes olu-spin{to{transform:rotate(360deg);}}',
    '.olu-masters-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;}',
    '.olu-master{position:relative;display:flex;align-items:center;gap:10px;min-width:0;padding:11px 12px;border-radius:12px;border:1px solid var(--olu-border);background:var(--olu-surface);cursor:pointer;transition:background-color .16s ease,border-color .16s ease,box-shadow .16s ease;-webkit-tap-highlight-color:transparent;}',
    '.olu-master:hover{background:var(--olu-fill);}',
    '.olu-master[data-checked="true"]{border-color:var(--olu-accent-border);background:var(--olu-accent-softer);}',
    '.olu-master[data-checked="true"]:hover{background:var(--olu-accent-soft);}',
    '.olu-master[data-error="true"]{border-color:var(--olu-err-border);background:var(--olu-err-soft);}',
    '.olu-master[data-disabled="true"]{cursor:not-allowed;}',
    '.olu-master[data-disabled="true"]:hover{background:var(--olu-surface);}',
    '.olu-master[data-disabled="true"][data-checked="true"]{background:var(--olu-accent-softer);}',
    '.olu-master-icon{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:var(--olu-fill-strong);color:var(--olu-text-2);font-size:15px;font-weight:650;line-height:1;transition:background-color .16s ease,color .16s ease;}',
    '.olu-master[data-checked="true"] .olu-master-icon{background:var(--olu-accent-solid);color:var(--olu-on-accent);}',
    '.olu-master[data-disabled="true"] .olu-master-icon{opacity:.62;}',
    '.olu-master-copy{display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-width:0;}',
    '.olu-master-title{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13px;font-weight:600;line-height:1.35;color:var(--olu-text);letter-spacing:.002em;}',
    '.olu-master-desc{font-size:12px;line-height:1.42;color:var(--olu-text-2);}',
    '.olu-master-pending{flex:none;width:6px;height:6px;border-radius:50%;background:var(--olu-accent);animation:olu-pulse 1s ease-in-out infinite;}',
    '.olu-master-warn{flex:none;display:inline-grid;place-items:center;width:14px;height:14px;border-radius:50%;background:var(--olu-err);color:var(--olu-surface);font-size:10px;font-weight:700;line-height:1;}',
    '@keyframes olu-pulse{0%,100%{opacity:1;}50%{opacity:.3;}}',
    '.olu-switch{position:relative;flex:none;display:inline-block;width:38px;height:22px;vertical-align:middle;}',
    '.olu-switch-input{position:absolute;inset:0;z-index:2;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;}',
    '.olu-switch-input:disabled{cursor:not-allowed;}',
    '.olu-track{position:absolute;inset:0;display:block;border-radius:999px;background:var(--olu-track-off);transition:background-color .16s ease;pointer-events:none;}',
    '.olu-thumb{position:absolute;top:2px;left:2px;display:block;width:18px;height:18px;border-radius:50%;background:var(--olu-thumb);box-shadow:0 1px 2px rgba(0,0,0,.28);transition:transform .16s ease,background-color .16s ease;}',
    '.olu-switch-input:checked+.olu-track{background:var(--olu-accent-solid);}',
    '.olu-switch-input:checked+.olu-track .olu-thumb{transform:translateX(16px);background:var(--olu-thumb-on,#ffffff);}',
    '.olu-switch-input:focus-visible+.olu-track{outline:2px solid var(--olu-focus);outline-offset:2px;}',
    '.olu-switch-input:disabled+.olu-track{opacity:.5;}',
    '.olu-masters-error{margin-top:10px;display:flex;flex-direction:column;gap:6px;}',
    /* Аккордеоны тонких настроек */
    '.olu-groups{display:flex;flex-direction:column;gap:9px;min-width:0;}',
    '.olu-group{min-width:0;border:1px solid var(--olu-border);border-radius:14px;background:var(--olu-surface);box-shadow:var(--olu-shadow);overflow:hidden;}',
    '.olu-group>summary,.olu-subgroup>summary{list-style:none;display:flex;align-items:center;gap:10px;cursor:pointer;user-select:none;-webkit-user-select:none;border-radius:inherit;-webkit-tap-highlight-color:transparent;}',
    '.olu-group>summary::-webkit-details-marker,.olu-subgroup>summary::-webkit-details-marker{display:none;}',
    '.olu-group>summary{padding:10px 12px;min-height:52px;border-radius:13px;}',
    '.olu-group>summary:hover{background:var(--olu-fill);}',
    '.olu-group>summary:focus-visible,.olu-subgroup>summary:focus-visible{outline:2px solid var(--olu-focus);outline-offset:-2px;}',
    '.olu-group[open]>summary{border-bottom:1px solid var(--olu-border-soft);border-radius:13px 13px 0 0;}',
    '.olu-group[open]>summary:hover{background:transparent;}',
    '.olu-group-icon{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:var(--olu-accent-soft);color:var(--olu-accent);font-size:15px;font-weight:600;line-height:1;}',
    '.olu-group[data-master-on="false"]>summary .olu-group-icon,.olu-subgroup[data-engine-state="inactive"]>summary .olu-group-icon,.olu-subgroup[data-engine-state="off"]>summary .olu-group-icon{background:var(--olu-fill);color:var(--olu-text-2);}',
    '.olu-group-copy{display:flex;flex-direction:column;gap:1px;flex:1 1 140px;min-width:0;}',
    '.olu-group-title{display:block;font-size:13px;font-weight:600;line-height:1.35;color:var(--olu-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.olu-group-sub{display:block;font-size:12px;line-height:1.4;color:var(--olu-text-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}',
    '.olu-count{flex:none;padding:1px 8px;border-radius:999px;background:var(--olu-fill);color:var(--olu-text-2);font-size:11.5px;line-height:1.6;font-weight:500;white-space:nowrap;font-variant-numeric:tabular-nums;}',
    '.olu-dirty-mark{flex:none;display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:999px;background:var(--olu-accent-soft);color:var(--olu-accent);font-size:11.5px;line-height:1.6;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums;}',
    '.olu-dirty-dot{display:inline-block;width:5px;height:5px;border-radius:50%;background:currentColor;}',
    '.olu-chevron{flex:none;display:inline-grid;place-items:center;width:18px;height:18px;color:var(--olu-text-2);font-size:11px;line-height:1;transition:transform .16s ease;}',
    '.olu-group[open]>summary .olu-chevron,.olu-subgroup[open]>summary .olu-chevron{transform:rotate(180deg);}',
    '.olu-group-body{padding:2px 14px 6px;min-width:0;}',
    '.olu-notify-body{display:flex;flex-direction:column;gap:8px;padding:10px 12px 12px;min-width:0;}',
    '.olu-subgroup{min-width:0;border:1px solid var(--olu-border-soft);border-radius:12px;background:var(--olu-surface-2);}',
    '.olu-subgroup>summary{gap:9px;padding:8px 10px;min-height:46px;border-radius:11px;}',
    '.olu-subgroup>summary:hover{background:var(--olu-fill);}',
    '.olu-subgroup[open]>summary{border-bottom:1px solid var(--olu-border-soft);border-radius:11px 11px 0 0;}',
    '.olu-subgroup[open]>summary:hover{background:transparent;}',
    '.olu-subgroup .olu-group-icon{width:28px;height:28px;border-radius:8px;font-size:14px;}',
    '.olu-subgroup-body{padding:2px 12px 6px;min-width:0;}',
    '.olu-group-body>.olu-notice{margin:8px 0 8px;}',
    '.olu-subgroup-body>.olu-notice{margin:8px 0 6px;}',
    /* Поля */
    '.olu-fields{display:block;min-width:0;}',
    '.olu-field{display:grid;grid-template-columns:minmax(0,1fr) minmax(150px,236px);align-items:start;gap:5px 24px;padding:10px 0;min-width:0;}',
    '.olu-field+.olu-field{border-top:1px solid var(--olu-border-soft);}',
    '.olu-field:last-child{padding-bottom:9px;}',
    '.olu-field-text{min-width:0;}',
    '.olu-field-heading{display:flex;align-items:center;flex-wrap:wrap;gap:4px 7px;min-width:0;}',
    '.olu-field-label{font-size:13px;font-weight:550;line-height:1.4;color:var(--olu-text);cursor:pointer;}',
    '.olu-field[data-disabled="true"] .olu-field-label{cursor:default;}',
    '.olu-field-hint{margin:2px 0 0;font-size:12px;line-height:1.48;color:var(--olu-text-2);}',
    '.olu-code{display:inline-block;margin-left:5px;padding:0 5px;border-radius:5px;background:var(--olu-fill);color:var(--olu-text-2);font-family:var(--olu-mono);font-size:11.5px;font-weight:500;line-height:1.55;vertical-align:baseline;}',
    '.olu-fixed-badge{display:inline-flex;align-items:center;padding:0 6px;border-radius:999px;border:1px solid var(--olu-border);background:var(--olu-fill);color:var(--olu-text-2);font-size:11px;line-height:1.6;font-weight:500;white-space:nowrap;}',
    '.olu-changed-badge{display:inline-flex;align-items:center;padding:0 6px;border-radius:999px;background:var(--olu-accent-soft);color:var(--olu-accent);font-size:11px;line-height:1.6;font-weight:550;white-space:nowrap;}',
    '.olu-field-error{margin:4px 0 0;font-size:12px;line-height:1.45;font-weight:500;color:var(--olu-err);}',
    '.olu-field-control{min-width:0;display:flex;align-items:center;min-height:32px;}',
    '.olu-field[data-kind="boolean"] .olu-field-control{justify-content:flex-start;}',
    '.olu-check{display:inline-flex;align-items:center;gap:8px;min-height:24px;}',
    '.olu-check-text{font-size:12px;line-height:1.4;color:var(--olu-text-2);white-space:nowrap;}',
    '.olu-input,.olu-select,.olu-textarea{display:block;width:100%;min-width:0;margin:0;color:var(--olu-text);background:var(--olu-surface-2);border:1px solid var(--olu-control-border);border-radius:8px;font-size:13px;line-height:1.4;transition:border-color .15s ease,box-shadow .15s ease,background-color .15s ease;}',
    '.olu-input,.olu-select{height:32px;padding:5px 9px;}',
    '.olu-textarea{min-height:72px;padding:7px 9px;font-family:var(--olu-mono);font-size:12.5px;line-height:1.55;resize:vertical;}',
    '.olu-input::placeholder,.olu-textarea::placeholder{color:var(--olu-text-2);opacity:.72;}',
    '.olu-input:hover:not(:disabled),.olu-select:hover:not(:disabled),.olu-textarea:hover:not(:disabled){border-color:var(--olu-accent);}',
    '.olu-input:focus-visible,.olu-select:focus-visible,.olu-textarea:focus-visible{outline:2px solid var(--olu-focus);outline-offset:1px;border-color:var(--olu-focus);}',
    '.olu-input[aria-invalid="true"],.olu-select[aria-invalid="true"],.olu-textarea[aria-invalid="true"]{border-color:var(--olu-err);}',
    '.olu-input:disabled,.olu-select:disabled,.olu-textarea:disabled{opacity:.62;cursor:not-allowed;background:var(--olu-fill);color:var(--olu-text-2);}',
    '.olu-select-wrap{position:relative;display:block;width:100%;min-width:0;}',
    '.olu-select{appearance:none;-webkit-appearance:none;padding-right:28px;cursor:pointer;}',
    '.olu-select option{color:var(--olu-text);background:var(--olu-surface);}',
    '.olu-select-arrow{position:absolute;top:50%;right:10px;transform:translateY(-52%);pointer-events:none;color:var(--olu-text-2);font-size:10px;line-height:1;}',
    '.olu-number-wrap{display:flex;align-items:center;gap:6px;width:100%;min-width:0;}',
    '.olu-number-wrap .olu-input{flex:1 1 auto;max-width:156px;min-width:72px;font-variant-numeric:tabular-nums;}',
    '.olu-unit{flex:none;font-size:12px;line-height:1.4;color:var(--olu-text-2);white-space:nowrap;}',
    '.olu-readonly-value{display:block;width:100%;margin:0;padding:6px 8px;border-radius:8px;background:var(--olu-fill);color:var(--olu-text-2);font-family:var(--olu-mono);font-size:12px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;}',
    /* Подвал тонких настроек */
    '.olu-footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 16px;padding:12px 14px;border:1px solid var(--olu-border);border-radius:14px;background:var(--olu-surface);box-shadow:var(--olu-shadow);min-width:0;}',
    '.olu-footer-info{flex:1 1 230px;min-width:0;display:flex;flex-direction:column;gap:7px;}',
    '.olu-footer-status{display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:12.5px;line-height:1.45;color:var(--olu-text-2);min-width:0;}',
    '.olu-footer-status[data-kind="dirty"]{color:var(--olu-accent);font-weight:550;}',
    '.olu-footer-status[data-kind="invalid"]{color:var(--olu-err);font-weight:550;}',
    '.olu-footer-status[data-kind="saving"]{color:var(--olu-accent);}',
    '.olu-footer-status[data-kind="ok"]{color:var(--olu-ok);font-weight:550;}',
    '.olu-status-dot{flex:none;display:inline-block;width:6px;height:6px;border-radius:50%;background:currentColor;}',
    '.olu-footer-actions{display:flex;align-items:center;gap:8px;flex:none;margin-left:auto;}',
    '.olu-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:32px;padding:6px 14px;border:1px solid var(--olu-control-border);border-radius:8px;background:var(--olu-surface);color:var(--olu-text);font-size:13px;font-weight:550;line-height:1.4;white-space:nowrap;cursor:pointer;transition:background-color .15s ease,border-color .15s ease,color .15s ease,opacity .15s ease;-webkit-tap-highlight-color:transparent;}',
    '.olu-btn:hover:not(:disabled){background:var(--olu-fill);}',
    '.olu-btn:focus-visible{outline:2px solid var(--olu-focus);outline-offset:2px;}',
    '.olu-btn:disabled{cursor:not-allowed;opacity:.5;}',
    '.olu-btn-primary{border-color:var(--olu-accent-solid);background:var(--olu-accent-solid);color:var(--olu-on-accent);}',
    '.olu-btn-primary:hover:not(:disabled){border-color:var(--olu-accent-solid-hover);background:var(--olu-accent-solid-hover);}',
    /* Загрузка и недоступность */
    '.olu-state{padding:16px;border:1px solid var(--olu-border);border-radius:16px;background:var(--olu-surface);box-shadow:var(--olu-shadow);}',
    '.olu-state-unavailable{display:flex;align-items:flex-start;gap:12px;}',
    '.olu-state-icon{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:var(--olu-warn-soft);color:var(--olu-warn);font-size:15px;font-weight:700;line-height:1;}',
    '.olu-state-title{margin:0;font-size:13.5px;font-weight:600;line-height:1.4;color:var(--olu-text);}',
    '.olu-state-text{margin:3px 0 0;font-size:12.5px;line-height:1.5;color:var(--olu-text-2);max-width:62ch;}',
    '.olu-skeleton{display:block;border-radius:8px;background:var(--olu-skeleton);animation:olu-shimmer 1.4s ease-in-out infinite;}',
    '.olu-skeleton-title{width:190px;max-width:55%;height:18px;margin-bottom:10px;}',
    '.olu-skeleton-line{width:100%;max-width:560px;height:11px;margin-bottom:7px;}',
    '.olu-skeleton-line.olu-skeleton-short{max-width:380px;margin-bottom:16px;}',
    '.olu-skeleton-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-bottom:14px;}',
    '.olu-skeleton-card{height:54px;border-radius:12px;}',
    '.olu-skeleton-bar{width:100%;max-width:340px;height:36px;border-radius:10px;}',
    '@keyframes olu-shimmer{0%,100%{opacity:1;}50%{opacity:.48;}}',
    '.olu-summary{font:inherit;color:inherit;}',
    /* Адаптивность по ширине панели Plugin Manager */
    '@container olu-settings (max-width:660px){',
    '  .olu-masters{padding:13px;}',
    '  .olu-masters-grid{grid-template-columns:minmax(0,1fr);gap:8px;}',
    '  .olu-field{grid-template-columns:minmax(0,1fr);gap:6px;padding:11px 0;}',
    '  .olu-field-control{min-height:0;}',
    '  .olu-number-wrap .olu-input{max-width:190px;}',
    '  .olu-group-body{padding:2px 12px 6px;}',
    '  .olu-group-sub{font-size:11.5px;}',
    '  .olu-core{white-space:normal;}',
    '}',
    '@container olu-settings (max-width:430px){',
    '  .olu-settings{font-size:13px;}',
    '  .olu-masters{padding:12px 11px;}',
    '  .olu-master{padding:10px;gap:9px;}',
    '  .olu-master-icon{width:30px;height:30px;border-radius:8px;}',
    '  .olu-group>summary{padding:9px 10px;gap:8px;min-height:48px;}',
    '  .olu-group-sub{display:none;}',
    '  .olu-notify-body{padding:8px 7px 9px;}',
    '  .olu-subgroup-body{padding:2px 10px 5px;}',
    '  .olu-subgroup>summary{padding:8px 9px;gap:7px;}',
    '  .olu-count{padding:1px 7px;font-size:11px;}',
    '  .olu-footer{padding:11px 12px;}',
    '  .olu-footer-actions{width:100%;margin-left:0;}',
    '  .olu-footer-actions .olu-btn{flex:1 1 0;}',
    '  .olu-intro{padding-top:0;}',
    '  .olu-skeleton-grid{grid-template-columns:minmax(0,1fr);}',
    '}',
    '@media (prefers-reduced-motion:reduce){',
    '  .olu-settings *,.olu-settings *::before,.olu-settings *::after{transition-duration:.001ms !important;animation-duration:.001ms !important;animation-iteration-count:1 !important;}',
    '  .olu-spinner{animation:none !important;}',
    '}',
  ].join('\n')

  /* ───────────────────────── Чистые помощники значений ───────────────────────── */

  const UNAVAILABLE_SNAPSHOT = Object.freeze({
    status: 'unavailable',
    value: undefined,
    base: undefined,
    user: undefined,
    revision: undefined,
    writable: false,
  })

  function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
  }

  function hasOwn(target, key) {
    return Object.prototype.hasOwnProperty.call(target, key)
  }

  function getAtPath(root, path) {
    let current = root
    for (let index = 0; index < path.length; index += 1) {
      if (current === null || current === undefined || typeof current !== 'object') return undefined
      current = current[path[index]]
    }
    return current
  }

  function sameValue(left, right) {
    if (left === right) return true
    if (Array.isArray(left) && Array.isArray(right)) {
      if (left.length !== right.length) return false
      for (let index = 0; index < left.length; index += 1) {
        if (!sameValue(left[index], right[index])) return false
      }
      return true
    }
    return false
  }

  /** Значение из снимка → строка/boolean, которую показывает контрол. */
  function rawFromValue(field, value) {
    // Фиксированные поля всегда показывают каноническое значение, даже если в
    // сохранённом снимке осталось иное (хост его игнорирует).
    if (field.fixed === true && field.fixedValue !== undefined) return field.fixedValue
    let actual = value
    if (actual === undefined) actual = field.defaultValue
    switch (field.kind) {
      case 'boolean':
        return actual === true
      case 'enum':
      case 'string':
        if (typeof actual === 'string') return actual
        return typeof field.defaultValue === 'string' ? field.defaultValue : ''
      case 'integer':
      case 'number':
        if (typeof actual === 'number' && Number.isFinite(actual)) return String(actual)
        if (typeof actual === 'string') return actual
        return typeof field.defaultValue === 'number' ? String(field.defaultValue) : ''
      case 'string-list': {
        const list = Array.isArray(actual) ? actual : (Array.isArray(field.defaultValue) ? field.defaultValue : [])
        const strings = []
        for (let index = 0; index < list.length; index += 1) {
          if (typeof list[index] === 'string') strings.push(list[index])
        }
        return strings.join('\n')
      }
      case 'unsupported':
        try {
          return JSON.stringify(actual === undefined ? null : actual, null, 2)
        } catch (error) {
          return String(actual)
        }
      default:
        return actual === undefined || actual === null ? '' : String(actual)
    }
  }

  /**
   * Проверка сырого ввода. Возвращает либо { ok: true, value } с нормализованным
   * значением для отправки в Host, либо { ok: false, error } с понятной причиной.
   * Никакие ограничения не применяются молча: невалидный ввод остаётся в поле.
   */
  function validateField(field, raw) {
    switch (field.kind) {
      case 'boolean':
        if (typeof raw !== 'boolean') return { ok: false, error: 'Ожидается переключатель.' }
        return { ok: true, value: raw }

      case 'enum':
        if (typeof raw !== 'string' || !field.options.some((option) => option.value === raw)) {
          return { ok: false, error: 'Выберите значение из списка.' }
        }
        return { ok: true, value: raw }

      case 'string': {
        if (typeof raw !== 'string') return { ok: false, error: 'Ожидается строка.' }
        if (field.normalize === 'tool-name') {
          const trimmed = raw.trim()
          if (trimmed === '') return { ok: false, error: 'Имя не может быть пустым.' }
          if (/\s/.test(trimmed)) return { ok: false, error: 'Имя инструмента не должно содержать пробелов.' }
          return { ok: true, value: trimmed }
        }
        return { ok: true, value: raw }
      }

      case 'integer':
      case 'number': {
        if (typeof raw !== 'string' && typeof raw !== 'number') return { ok: false, error: 'Введите число.' }
        const text = String(raw).trim()
        if (text === '') return { ok: false, error: 'Укажите число.' }
        let value
        if (field.kind === 'integer') {
          if (!/^[+-]?\d+$/.test(text)) return { ok: false, error: 'Введите целое число.' }
          value = Number(text)
          if (!Number.isSafeInteger(value)) return { ok: false, error: 'Слишком большое число.' }
        } else {
          if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) return { ok: false, error: 'Введите число.' }
          value = Number(text)
          if (!Number.isFinite(value)) return { ok: false, error: 'Слишком большое число.' }
        }
        if (field.min !== undefined && value < field.min) {
          return { ok: false, error: 'Минимум — ' + field.min + '.' }
        }
        if (field.max !== undefined && value > field.max) {
          return { ok: false, error: 'Максимум — ' + field.max + '.' }
        }
        return { ok: true, value: value }
      }

      case 'string-list': {
        if (typeof raw !== 'string') return { ok: false, error: 'Ожидается список строк.' }
        if (field.format === 'names') {
          const parts = raw.split(/[\r\n,]+/)
          const names = []
          const seen = new Set()
          for (let index = 0; index < parts.length; index += 1) {
            const name = parts[index].trim()
            if (name === '') continue
            if (/\s/.test(name)) {
              return { ok: false, error: 'Имя «' + name + '» содержит пробел: имена инструментов пишутся без пробелов.' }
            }
            if (seen.has(name)) continue
            seen.add(name)
            names.push(name)
          }
          return { ok: true, value: names }
        }
        const lines = raw.split(/\r?\n/)
        const directories = []
        for (let index = 0; index < lines.length; index += 1) {
          const line = lines[index].trim()
          if (line !== '') directories.push(line)
        }
        return { ok: true, value: directories }
      }

      case 'unsupported':
        return { ok: false, error: 'Это значение нельзя изменить в форме.' }

      default:
        return { ok: false, error: 'Неизвестный тип настройки.' }
    }
  }

  /* ───────────────────────── Страховка для неизвестных полей ───────────────────────── */

  function humanizeKey(key) {
    const words = String(key)
      .replace(/[_-]+/g, ' ')
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .trim()
    if (words === '') return String(key)
    return words.charAt(0).toUpperCase() + words.slice(1)
  }

  function inferGenericField(path, value) {
    const label = humanizeKey(path[path.length - 1])
    const hint = 'Новая настройка плагина: в этой версии формы для неё ещё нет описания. Значение можно изменить и сохранить.'
    if (typeof value === 'boolean') {
      return defineField(path, 'boolean', label, hint, { defaultValue: value, generic: true })
    }
    if (typeof value === 'number') {
      return defineField(path, Number.isInteger(value) ? 'integer' : 'number', label, hint, { defaultValue: value, generic: true })
    }
    if (typeof value === 'string') {
      return defineField(path, 'string', label, hint, { defaultValue: value, generic: true })
    }
    if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
      return defineField(path, 'string-list', label, hint, {
        format: 'lines',
        defaultValue: value,
        rows: Math.min(4, Math.max(2, value.length || 2)),
        placeholder: '',
        generic: true,
      })
    }
    return defineField(path, 'unsupported', label,
      'Новая настройка плагина. Этот тип значения форма не умеет редактировать; показано текущее значение.',
      { defaultValue: value === undefined ? null : value, generic: true })
  }

  function genericFieldsFor(prefix, value) {
    if (isPlainObject(value)) {
      const fields = []
      const keys = Object.keys(value)
      for (let index = 0; index < keys.length; index += 1) {
        const nested = genericFieldsFor(prefix.concat(keys[index]), value[keys[index]])
        for (let inner = 0; inner < nested.length; inner += 1) fields.push(nested[inner])
      }
      return fields
    }
    return [inferGenericField(prefix, value)]
  }

  /**
   * Копия статической модели групп плюс найденные в снимке неизвестные поля.
   * Статические метаданные никогда не мутируются.
   */
  function buildFineModel(options) {
    const model = FINE_GROUPS.map((group) => {
      if (group.subgroups !== undefined) {
        return {
          id: group.id,
          master: group.master,
          glyph: group.glyph,
          title: group.title,
          fields: [],
          subgroups: group.subgroups.map((subgroup) => ({
            id: subgroup.id,
            engine: subgroup.engine,
            glyph: subgroup.glyph,
            title: subgroup.title,
            fields: subgroup.fields.slice(),
          })),
        }
      }
      return { id: group.id, master: group.master, glyph: group.glyph, title: group.title, fields: group.fields.slice() }
    })
    if (!isPlainObject(options)) return model

    const byId = new Map(model.map((group) => [group.id, group]))
    const keys = Object.keys(options)
    for (let index = 0; index < keys.length; index += 1) {
      const key = keys[index]
      const value = options[key]
      if (key === 'notifications') {
        if (!isPlainObject(value)) continue
        const group = byId.get('notifications')
        const general = group.subgroups.find((subgroup) => subgroup.id === 'notifications.general')
        const notificationKeys = Object.keys(value)
        for (let inner = 0; inner < notificationKeys.length; inner += 1) {
          const child = notificationKeys[inner]
          if (KNOWN_NOTIFICATION_KEYS.has(child)) continue
          const extra = genericFieldsFor(['notifications', child], value[child])
          for (let item = 0; item < extra.length; item += 1) general.fields.push(extra[item])
        }
        const engines = ['tray', 'notify', 'desktop']
        for (let engineIndex = 0; engineIndex < engines.length; engineIndex += 1) {
          const engineKey = engines[engineIndex]
          const engineValue = value[engineKey]
          if (!isPlainObject(engineValue)) continue
          const subgroup = group.subgroups.find((candidate) => candidate.id === 'notifications.' + engineKey)
          const knownChildren = new Set(subgroup.fields.map((field) => field.path[field.path.length - 1]))
          const engineChildren = Object.keys(engineValue)
          for (let childIndex = 0; childIndex < engineChildren.length; childIndex += 1) {
            const child = engineChildren[childIndex]
            if (knownChildren.has(child)) continue
            const extra = genericFieldsFor(['notifications', engineKey, child], engineValue[child])
            for (let item = 0; item < extra.length; item += 1) subgroup.fields.push(extra[item])
          }
        }
        continue
      }
      if (KNOWN_TOP_KEYS.has(key)) {
        if (!isPlainObject(value)) continue
        const group = byId.get(key)
        if (group === undefined) continue
        const knownChildren = new Set(group.fields.map((field) => field.path[field.path.length - 1]))
        const children = Object.keys(value)
        for (let childIndex = 0; childIndex < children.length; childIndex += 1) {
          const child = children[childIndex]
          if (knownChildren.has(child)) continue
          const extra = genericFieldsFor([key, child], value[child])
          for (let item = 0; item < extra.length; item += 1) group.fields.push(extra[item])
        }
        continue
      }
      model.push({
        id: 'extra:' + key,
        master: null,
        extra: true,
        glyph: '＋',
        title: 'Дополнительно: ' + humanizeKey(key),
        fields: genericFieldsFor([key], value),
      })
    }
    return model
  }

  function collectFields(groups) {
    const fields = []
    for (let index = 0; index < groups.length; index += 1) {
      const group = groups[index]
      for (let inner = 0; inner < group.fields.length; inner += 1) fields.push(group.fields[inner])
      if (group.subgroups !== undefined) {
        for (let sub = 0; sub < group.subgroups.length; sub += 1) {
          const subgroup = group.subgroups[sub]
          for (let inner = 0; inner < subgroup.fields.length; inner += 1) fields.push(subgroup.fields[inner])
        }
      }
    }
    return fields
  }

  function plural(number, one, few, many) {
    const mod10 = number % 10
    const mod100 = number % 100
    if (mod10 === 1 && mod100 !== 11) return one
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few
    return many
  }

  function paramsLabel(count) {
    return count + ' ' + plural(count, 'параметр', 'параметра', 'параметров')
  }

  function changesLabel(count) {
    return count + ' ' + plural(count, 'изменение', 'изменения', 'изменений')
  }

  function formatNumber(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return String(value)
    try {
      return value.toLocaleString('ru-RU')
    } catch (error) {
      return String(value)
    }
  }

  function errorMessage(error) {
    try {
      if (error && typeof error.message === 'string' && error.message !== '') return error.message
      return String(error)
    } catch (nested) {
      return 'неизвестная ошибка'
    }
  }

  function readSnapshot(handle, formProp) {
    if (handle !== null && handle !== undefined && typeof handle.getSnapshot === 'function') {
      try {
        const snapshot = handle.getSnapshot()
        if (snapshot !== null && typeof snapshot === 'object') return snapshot
      } catch (error) {
        /* Падение зеркала не должно ронять страницу: пробуем props.form.state. */
      }
    }
    if (formProp !== null && formProp !== undefined && formProp.state !== null && typeof formProp.state === 'object') {
      return formProp.state
    }
    return UNAVAILABLE_SNAPSHOT
  }

  function masterValue(root, key) {
    if (root === null || root === undefined || typeof root !== 'object') return true
    return typeof root[key] === 'boolean' ? root[key] : true
  }

  /* ───────────────────────── Малые презентационные компоненты ───────────────────────── */

  function LoadingView() {
    return h('div', { className: 'olu-settings', [VIEW_ATTR]: 'loading' },
      h('div', { className: 'olu-state', role: 'status', 'aria-live': 'polite' },
        h('div', { 'aria-hidden': true },
          h('span', { className: 'olu-skeleton olu-skeleton-title' }),
          h('span', { className: 'olu-skeleton olu-skeleton-line' }),
          h('span', { className: 'olu-skeleton olu-skeleton-line olu-skeleton-short' }),
          h('div', { className: 'olu-skeleton-grid' },
            h('span', { className: 'olu-skeleton olu-skeleton-card' }),
            h('span', { className: 'olu-skeleton olu-skeleton-card' }),
            h('span', { className: 'olu-skeleton olu-skeleton-card' }),
            h('span', { className: 'olu-skeleton olu-skeleton-card' })
          ),
          h('span', { className: 'olu-skeleton olu-skeleton-bar' })
        ),
        h('span', { className: 'olu-sr' }, 'Загружаем настройки OpenCode Old UI…')
      )
    )
  }

  function UnavailableView(props) {
    const message = props && typeof props.message === 'string'
      ? props.message
      : 'Раздел настроек opencode-old-ui сейчас недоступен. Если плагин только что установлен или включён, дождитесь синхронизации и обновите страницу.'
    return h('div', { className: 'olu-settings', [VIEW_ATTR]: 'unavailable' },
      h('div', { className: 'olu-state olu-state-unavailable', role: 'status' },
        h('span', { className: 'olu-state-icon', 'aria-hidden': true }, '!'),
        h('div', { className: 'olu-state-copy' },
          h('p', { className: 'olu-state-title' }, 'Настройки недоступны'),
          h('p', { className: 'olu-state-text' }, message)
        )
      )
    )
  }

  function Notice(props) {
    const kind = props.kind === 'warning' ? 'warning' : (props.kind === 'info' ? 'info' : 'muted')
    const glyph = kind === 'warning' ? '!' : (kind === 'info' ? 'i' : '◦')
    return h('div', { className: 'olu-notice', 'data-kind': kind, role: kind === 'warning' ? 'note' : undefined },
      h('span', { className: 'olu-notice-glyph', 'aria-hidden': true }, glyph),
      h('span', { className: 'olu-notice-text' }, props.children)
    )
  }

  function MasterStatus(props) {
    const kind = props.kind
    if (kind === 'saving') {
      return h('span', { className: 'olu-status', 'data-kind': 'saving', role: 'status', 'aria-live': 'polite' },
        h('span', { className: 'olu-spinner', 'aria-hidden': true }),
        'Сохраняем…'
      )
    }
    if (kind === 'saved') {
      return h('span', { className: 'olu-status', 'data-kind': 'saved', role: 'status', 'aria-live': 'polite' },
        h('span', { className: 'olu-check-glyph', 'aria-hidden': true }, '✓'),
        'Сохранено'
      )
    }
    if (kind === 'error') {
      return h('span', { className: 'olu-status', 'data-kind': 'error', role: 'status', 'aria-live': 'polite' },
        'Ошибка сохранения'
      )
    }
    return null
  }

  /* ───────────────────────── Строка тонкой настройки ───────────────────────── */

  function FineFieldRow(props) {
    const field = props.field
    const raw = props.raw
    const status = props.status !== undefined && props.status !== null ? props.status : { state: 'clean' }
    const isFixed = field.fixed === true
    const fixedBadge = field.fixedBadge !== undefined ? field.fixedBadge : 'Автоматически'
    const fixedTitle = field.fixedTitle !== undefined
      ? field.fixedTitle
      : 'Значение фиксировано схемой плагина и управляется автоматически'
    const isUnsupported = field.kind === 'unsupported'
    const isDisabled = props.disabled === true || isFixed || isUnsupported
    const invalid = status.state === 'invalid'
    const changed = status.state === 'changed' || invalid
    const id = field.domId
    const hintId = id + '-hint'
    const errorId = id + '-error'
    const describedBy = invalid ? hintId + ' ' + errorId : hintId

    const emit = (next) => {
      if (isDisabled) return
      if (typeof props.onEdit === 'function') props.onEdit(field, next)
    }

    const labelNode = isUnsupported
      ? h('span', { className: 'olu-field-label', id: id + '-label' }, field.label)
      : h('label', { className: 'olu-field-label', htmlFor: id },
          field.label,
          field.code !== undefined ? h('code', { className: 'olu-code' }, field.code) : null
        )

    let control = null
    if (field.kind === 'boolean') {
      const checked = isFixed ? false : raw === true
      const text = isFixed ? 'Всегда выкл.' : (checked ? 'Вкл' : 'Выкл')
      control = h('label', { className: 'olu-check', htmlFor: id },
        h('span', { className: 'olu-switch' },
          h('input', {
            id: id,
            type: 'checkbox',
            role: 'switch',
            className: 'olu-switch-input',
            checked: checked,
            disabled: isDisabled,
            'aria-checked': checked ? 'true' : 'false',
            'aria-describedby': describedBy,
            onChange: (event) => { emit(event.target.checked === true) },
          }),
          h('span', { className: 'olu-track', 'aria-hidden': true }, h('span', { className: 'olu-thumb' }))
        ),
        h('span', { className: 'olu-check-text', 'aria-hidden': true }, text)
      )
    } else if (field.kind === 'enum') {
      control = h('span', { className: 'olu-select-wrap' },
        h('select', {
          id: id,
          className: 'olu-select',
          value: typeof raw === 'string' ? raw : '',
          disabled: isDisabled,
          'aria-invalid': invalid ? 'true' : undefined,
          'aria-describedby': describedBy,
          onChange: (event) => { emit(event.target.value) },
        }, field.options.map((option) => h('option', { key: option.value, value: option.value }, option.label))),
        h('span', { className: 'olu-select-arrow', 'aria-hidden': true }, '▾')
      )
    } else if (field.kind === 'string') {
      control = h('input', {
        id: id,
        type: 'text',
        className: 'olu-input',
        value: typeof raw === 'string' ? raw : '',
        placeholder: field.placeholder !== undefined && field.placeholder !== '' ? field.placeholder : undefined,
        disabled: isDisabled,
        readOnly: isFixed ? true : undefined,
        spellCheck: false,
        autoComplete: 'off',
        autoCapitalize: 'off',
        autoCorrect: 'off',
        'aria-invalid': invalid ? 'true' : undefined,
        'aria-describedby': describedBy,
        onChange: (event) => { emit(event.target.value) },
      })
    } else if (field.kind === 'integer' || field.kind === 'number') {
      control = h('span', { className: 'olu-number-wrap' },
        h('input', {
          id: id,
          type: 'number',
          className: 'olu-input',
          value: typeof raw === 'string' ? raw : String(raw === undefined ? '' : raw),
          min: field.min !== undefined ? field.min : undefined,
          max: field.max !== undefined ? field.max : undefined,
          step: field.kind === 'integer' ? 1 : (field.step !== undefined ? field.step : 'any'),
          inputMode: field.kind === 'integer' ? 'numeric' : 'decimal',
          disabled: isDisabled,
          'aria-invalid': invalid ? 'true' : undefined,
          'aria-describedby': describedBy,
          onChange: (event) => { emit(event.target.value) },
        }),
        field.unit !== undefined ? h('span', { className: 'olu-unit', 'aria-hidden': true }, field.unit) : null
      )
    } else if (field.kind === 'string-list') {
      control = h('textarea', {
        id: id,
        className: 'olu-textarea',
        rows: field.rows !== undefined ? field.rows : 3,
        value: typeof raw === 'string' ? raw : '',
        placeholder: field.placeholder !== undefined && field.placeholder !== '' ? field.placeholder : undefined,
        disabled: isDisabled,
        spellCheck: false,
        autoComplete: 'off',
        autoCapitalize: 'off',
        autoCorrect: 'off',
        'aria-invalid': invalid ? 'true' : undefined,
        'aria-describedby': describedBy,
        onChange: (event) => { emit(event.target.value) },
      })
    } else {
      control = h('code', { className: 'olu-readonly-value', id: id, 'aria-describedby': hintId }, typeof raw === 'string' ? raw : String(raw))
    }

    return h('div', {
      className: 'olu-field',
      'data-kind': field.kind,
      'data-disabled': isDisabled ? 'true' : 'false',
      'data-fixed': isFixed ? 'true' : undefined,
      'data-generic': field.generic === true ? 'true' : undefined,
      'data-state': invalid ? 'invalid' : (changed ? 'changed' : 'clean'),
    },
      h('div', { className: 'olu-field-text' },
        h('div', { className: 'olu-field-heading' },
          labelNode,
          isFixed ? h('span', { className: 'olu-fixed-badge', title: fixedTitle }, fixedBadge) : null,
          changed ? h('span', { className: 'olu-changed-badge' }, 'изменено') : null
        ),
        h('p', { className: 'olu-field-hint', id: hintId }, field.hint),
        invalid ? h('p', { className: 'olu-field-error', id: errorId, role: 'alert' }, status.error) : null
      ),
      h('div', { className: 'olu-field-control' }, control)
    )
  }

  /* ───────────────────────── Черновик и его валидация ───────────────────────── */

  const CLEAN_FIELD_STATUS = Object.freeze({ state: 'clean' })

  function analyzeEdits(edits, options, fields) {
    const byKey = new Map()
    const changes = []
    const invalid = []
    for (let index = 0; index < fields.length; index += 1) {
      const field = fields[index]
      // Фиксированные поля (wait, waitSubagent, taskAgents.toolName) не являются
      // пользовательскими настройками: даже случайно оставшаяся правка не должна
      // попасть ни в changes, ни в invalid, ни в mutate.
      if (field.fixed === true) continue
      if (!hasOwn(edits, field.key)) continue
      const result = validateField(field, edits[field.key])
      if (!result.ok) {
        byKey.set(field.key, { state: 'invalid', error: result.error })
        invalid.push({ field: field, error: result.error })
        continue
      }
      const baseline = getAtPath(options, field.path)
      if (!sameValue(result.value, baseline)) {
        byKey.set(field.key, { state: 'changed', value: result.value })
        changes.push({ field: field, value: result.value })
      } else {
        byKey.set(field.key, { state: 'clean' })
      }
    }
    return { byKey: byKey, changes: changes, invalid: invalid }
  }

  /* ───────────────────────── Страница настроек ───────────────────────── */

  function SettingsPage(props) {
    const snapshot = props.snapshot
    const handle = props.handle !== undefined ? props.handle : null
    const formProp = props.formProp !== undefined ? props.formProp : null
    const rootValue = isPlainObject(snapshot.value) ? snapshot.value : {}
    const options = isPlainObject(rootValue.options) ? rootValue.options : null
    const readOnly = snapshot.writable === false
    const mutateAvailable = (handle !== null && typeof handle.mutate === 'function')
      || (formProp !== null && typeof formProp.mutate === 'function')
    const canWrite = !readOnly && mutateAvailable
    const validationDisabled = !canWrite

    const [edits, setEdits] = useState({})
    const [pendingMaster, setPendingMaster] = useState({})
    const [masterErrors, setMasterErrors] = useState({})
    const [masterSaved, setMasterSaved] = useState(false)
    const [fineSaving, setFineSaving] = useState(false)
    const [fineSaved, setFineSaved] = useState(false)
    const [fineError, setFineError] = useState(null)

    const editsRef = useRef(edits)
    editsRef.current = edits
    const pendingMasterRef = useRef(pendingMaster)
    pendingMasterRef.current = pendingMaster
    const fineSavingRef = useRef(false)
    /** key → ticket последнего запроса пользователя; старые ответы не снимают новый оптимистичный слой. */
    const masterTicketsRef = useRef({})
    const masterTicketSeqRef = useRef(0)
    const mountedRef = useRef(true)
    const queueRef = useRef({ tail: Promise.resolve() })
    const snapshotRef = useRef(snapshot)
    snapshotRef.current = snapshot
    const handleRef = useRef(handle)
    handleRef.current = handle
    const formPropRef = useRef(formProp)
    formPropRef.current = formProp
    const optionsRef = useRef(options)
    optionsRef.current = options

    useEffect(() => {
      mountedRef.current = true
      return () => {
        mountedRef.current = false
      }
    }, [])

    const model = buildFineModel(options)
    const allFields = collectFields(model)
    const validation = analyzeEdits(edits, options, allFields)
    const dirtyCount = validation.changes.length + validation.invalid.length
    const hasEdits = Object.keys(edits).length > 0

    /* ── Чтение актуального снимка и запись через единую очередь ── */

    const getLatest = () => readSnapshot(handleRef.current, formPropRef.current)

    const getMutate = () => {
      const currentHandle = handleRef.current
      if (currentHandle !== null && typeof currentHandle.mutate === 'function') {
        return (ops, expectedRevision) => currentHandle.mutate(ops, expectedRevision)
      }
      const currentForm = formPropRef.current
      if (currentForm !== null && typeof currentForm.mutate === 'function') {
        return (ops, expectedRevision) => currentForm.mutate(ops, expectedRevision)
      }
      return null
    }

    /**
     * После принятой записи ждём, пока зеркало отдаст снимок с новой ревизией,
     * чтобы следующая запись из очереди взяла свежий revision, а не устаревший.
     * Штатно mirror обновляется синхронно до разрешения mutate; таймер — лишь
     * страховка от зависания, если подписка не придёт.
     */
    const waitForRevisionChange = (previousRevision) => {
      const before = getLatest()
      if (previousRevision === undefined || (before !== null && before.revision !== previousRevision)) {
        return Promise.resolve(before)
      }
      const currentHandle = handleRef.current
      if (currentHandle === null || typeof currentHandle.subscribe !== 'function' || typeof currentHandle.getSnapshot !== 'function') {
        // Запасной режим props.form: владелец перерисует состояние после записи.
        // Ждём появления новой ревизии в props.form.state, но не дольше 300 мс.
        return new Promise((resolve) => {
          const deadline = Date.now() + 300
          const poll = () => {
            const now = getLatest()
            if ((now !== null && now.revision !== previousRevision) || Date.now() >= deadline) {
              resolve(now)
              return
            }
            setTimeout(poll, 5)
          }
          setTimeout(poll, 0)
        })
      }
      return new Promise((resolve) => {
        let settled = false
        let timer = null
        let off = null
        const finish = () => {
          if (settled) return
          settled = true
          if (timer !== null) clearTimeout(timer)
          try {
            if (typeof off === 'function') off()
            else if (off !== null && off !== undefined && typeof off.unsubscribe === 'function') off.unsubscribe()
          } catch (error) {
            /* отписка после смены снимка не должна влиять на результат записи */
          }
          resolve(getLatest())
        }
        try {
          off = currentHandle.subscribe(() => {
            const current = getLatest()
            if (current !== null && current.revision !== previousRevision) finish()
          })
        } catch (error) {
          finish()
          return
        }
        timer = setTimeout(finish, 300)
        const now = getLatest()
        if (now !== null && now.revision !== previousRevision) finish()
      })
    }

    /**
     * Снимает оптимистичный слой, только если этот job — последний запрос по ключу.
     * Иначе более поздний клик (возможно, с тем же значением) остаётся видимым
     * до своего собственного ответа. Возвращает true, когда pending-слой пуст.
     */
    const clearPendingIfSame = (key, value, ticket) => {
      const tickets = masterTicketsRef.current
      if (tickets[key] === ticket) {
        delete tickets[key]
        const current = pendingMasterRef.current
        if (hasOwn(current, key)) {
          const next = Object.assign({}, current)
          if (next[key] === value) delete next[key]
          pendingMasterRef.current = next
          if (mountedRef.current) setPendingMaster(next)
        }
      }
      return Object.keys(pendingMasterRef.current).length === 0
    }

    const clearMasterError = (key) => {
      if (!mountedRef.current) return
      setMasterErrors((current) => {
        if (!hasOwn(current, key)) return current
        const next = Object.assign({}, current)
        delete next[key]
        return next
      })
    }

    const processMasterJob = async (job) => {
      try {
        const latest = getLatest()
        if (latest === null || latest.status !== 'ready' || latest.writable === false) {
          throw new Error('запись настроек сейчас недоступна')
        }
        const mutate = getMutate()
        if (mutate === null) throw new Error('форма не подключена к сервису настроек')
        const accepted = await mutate([{ op: 'set', path: [job.key], value: job.value }], latest.revision)
        if (accepted === true) {
          if (latest.revision !== undefined) await waitForRevisionChange(latest.revision)
          const wasLatest = masterTicketsRef.current[job.key] === job.ticket
          const noPending = clearPendingIfSame(job.key, job.value, job.ticket)
          if (mountedRef.current && wasLatest) {
            clearMasterError(job.key)
            if (noPending) setMasterSaved(true)
          }
        } else {
          // Отказ/конфликт: ConfigForm уже перечитал Host; ещё раз берём актуальный снимок.
          const fresh = getLatest()
          void fresh
          const wasLatest = masterTicketsRef.current[job.key] === job.ticket
          clearPendingIfSame(job.key, job.value, job.ticket)
          if (mountedRef.current && wasLatest) {
            setMasterSaved(false)
            setMasterErrors((current) => Object.assign({}, current, {
              [job.key]: 'Хост не принял изменение «' + job.label + '». Возможно, настройки уже изменились в другом месте; показано актуальное значение.',
            }))
          }
        }
      } catch (error) {
        const fresh = getLatest()
        void fresh
        const wasLatest = masterTicketsRef.current[job.key] === job.ticket
        clearPendingIfSame(job.key, job.value, job.ticket)
        if (mountedRef.current && wasLatest) {
          setMasterSaved(false)
          setMasterErrors((current) => Object.assign({}, current, {
            [job.key]: 'Не удалось сохранить «' + job.label + '»: ' + errorMessage(error) + '. Показано актуальное значение.',
          }))
        }
      }
    }

    const releaseFineSaving = () => {
      fineSavingRef.current = false
      if (mountedRef.current) setFineSaving(false)
    }

    const processFineJob = async (job) => {
      try {
        const latest = getLatest()
        if (latest === null || latest.status !== 'ready' || latest.writable === false) {
          throw new Error('запись настроек сейчас недоступна')
        }
        const mutate = getMutate()
        if (mutate === null) throw new Error('форма не подключена к сервису настроек')
        const accepted = await mutate(job.ops, latest.revision)
        if (accepted === true) {
          if (latest.revision !== undefined) await waitForRevisionChange(latest.revision)
          const current = editsRef.current
          const next = Object.assign({}, current)
          let removed = false
          const submittedKeys = Object.keys(job.submitted)
          for (let index = 0; index < submittedKeys.length; index += 1) {
            const key = submittedKeys[index]
            if (hasOwn(next, key) && next[key] === job.submitted[key]) {
              delete next[key]
              removed = true
            }
          }
          if (removed) {
            editsRef.current = next
            if (mountedRef.current) setEdits(next)
          }
          releaseFineSaving()
          if (mountedRef.current) {
            setFineError(null)
            setFineSaved(true)
          }
        } else {
          const fresh = getLatest()
          void fresh
          releaseFineSaving()
          if (mountedRef.current) {
            setFineSaved(false)
            setFineError('Хост не принял изменения: настройки уже изменились в другом месте или значения отклонены проверкой. Черновик сохранён — сверьтесь с актуальными значениями и попробуйте снова.')
          }
        }
      } catch (error) {
        const fresh = getLatest()
        void fresh
        releaseFineSaving()
        if (mountedRef.current) {
          setFineSaved(false)
          setFineError('Не удалось сохранить тонкие настройки: ' + errorMessage(error) + '. Черновик сохранён — попробуйте ещё раз.')
        }
      }
    }

    const processJob = (job) => (job.type === 'master' ? processMasterJob(job) : processFineJob(job))
    const processJobRef = useRef(processJob)
    processJobRef.current = processJob

    const enqueueJob = (job) => {
      const queue = queueRef.current
      const run = queue.tail.then(() => processJobRef.current(job))
      queue.tail = run.then(() => undefined, () => undefined)
      return run
    }

    /* ── Действия пользователя ── */

    const isMasterOn = (key) => {
      if (hasOwn(pendingMaster, key)) return pendingMaster[key] === true
      return masterValue(rootValue, key)
    }

    const toggleMaster = (key, next) => {
      if (!canWrite) return
      const meta = MASTER_BY_KEY.get(key)
      const label = meta !== undefined ? meta.label : key
      const value = next === true
      masterTicketSeqRef.current += 1
      const ticket = masterTicketSeqRef.current
      masterTicketsRef.current[key] = ticket
      const nextPending = Object.assign({}, pendingMasterRef.current)
      nextPending[key] = value
      pendingMasterRef.current = nextPending
      setPendingMaster(nextPending)
      setMasterSaved(false)
      setMasterErrors((current) => {
        if (!hasOwn(current, key)) return current
        const updated = Object.assign({}, current)
        delete updated[key]
        return updated
      })
      enqueueJob({ type: 'master', key: key, value: value, label: label, ticket: ticket })
    }

    const editField = (field, raw) => {
      if (!canWrite || fineSavingRef.current || field.fixed === true) return
      const current = editsRef.current
      const baseline = getAtPath(optionsRef.current, field.path)
      const next = Object.assign({}, current)
      if (raw === rawFromValue(field, baseline)) delete next[field.key]
      else next[field.key] = raw
      editsRef.current = next
      setEdits(next)
      setFineSaved(false)
      setFineError(null)
    }

    const saveFine = () => {
      if (!canWrite || fineSavingRef.current || optionsRef.current === null) return
      const analysis = analyzeEdits(editsRef.current, optionsRef.current, allFields)
      if (analysis.invalid.length > 0 || analysis.changes.length === 0) return
      const ops = []
      for (let index = 0; index < analysis.changes.length; index += 1) {
        const change = analysis.changes[index]
        ops.push({ op: 'set', path: ['options'].concat(change.field.path), value: change.value })
      }
      const submitted = {}
      const keys = Object.keys(editsRef.current)
      for (let index = 0; index < keys.length; index += 1) submitted[keys[index]] = editsRef.current[keys[index]]
      fineSavingRef.current = true
      setFineSaving(true)
      setFineSaved(false)
      setFineError(null)
      enqueueJob({ type: 'fine', ops: ops, submitted: submitted })
    }

    const resetFine = () => {
      if (fineSavingRef.current) return
      editsRef.current = {}
      setEdits({})
      setFineError(null)
      setFineSaved(false)
    }

    /* ── Производные данные для сводок и отрисовки ── */

    const fieldByKey = new Map()
    for (let index = 0; index < allFields.length; index += 1) fieldByKey.set(allFields[index].key, allFields[index])

    /** Значение для сводки: валидная правка черновика поверх сохранённого снимка. */
    const dv = (path, fallback) => {
      const key = JSON.stringify(path)
      const field = fieldByKey.get(key)
      if (field !== undefined && field.fixed === true && field.fixedValue !== undefined) return field.fixedValue
      if (field !== undefined && hasOwn(edits, key)) {
        const parsed = validateField(field, edits[key])
        if (parsed.ok) return parsed.value
      }
      const actual = getAtPath(options, path)
      return actual === undefined ? fallback : actual
    }

    const dirtyIn = (fields) => {
      let count = 0
      for (let index = 0; index < fields.length; index += 1) {
        const status = validation.byKey.get(fields[index].key)
        if (status !== undefined && status.state !== 'clean') count += 1
      }
      return count
    }

    const countInGroup = (group) => {
      let count = group.fields.length
      if (group.subgroups !== undefined) {
        for (let index = 0; index < group.subgroups.length; index += 1) count += group.subgroups[index].fields.length
      }
      return count
    }

    const dirtyInGroup = (group) => {
      let count = dirtyIn(group.fields)
      if (group.subgroups !== undefined) {
        for (let index = 0; index < group.subgroups.length; index += 1) count += dirtyIn(group.subgroups[index].fields)
      }
      return count
    }

    const subtitleFor = (group) => {
      switch (group.id) {
        case 'taskAgents': {
          const tool = dv(['taskAgents', 'toolName'], 'task')
          const directories = dv(['taskAgents', 'agentsDirs'], [])
          const directoryText = Array.isArray(directories) && directories.length > 0
            ? directories.length + ' ' + plural(directories.length, 'каталог', 'каталога', 'каталогов')
            : 'родные каталоги'
          const limit = dv(['taskAgents', 'descriptionLimit'], 240)
          return 'инструмент ' + (typeof tool === 'string' && tool !== '' ? tool : '—') + ' · ' + directoryText + ' · лимит ' + formatNumber(limit) + ' симв.'
        }
        case 'notifications': {
          const show = dv(['notifications', 'showToasts'], true) === true
          const engine = dv(['notifications', 'toastEngine'], 'dsh-notify')
          return show ? 'тосты: ' + String(engine) + ' · трей активно' : 'тосты выключены · трей активно'
        }
        case 'notifications.general': {
          const show = dv(['notifications', 'showToasts'], true) === true
          const engine = dv(['notifications', 'toastEngine'], 'dsh-notify')
          return show ? 'тосты показываются · ' + String(engine) : 'тосты скрыты · движок ' + String(engine)
        }
        case 'notifications.tray': {
          const max = dv(['notifications', 'tray', 'maxFlashSeconds'], 1800)
          const limit = max === 0 ? 'без ограничения по времени' : 'предохранитель ' + formatNumber(max) + ' с'
          return 'панель задач и трей · ' + limit
        }
        case 'notifications.notify':
        case 'notifications.desktop': {
          const show = dv(['notifications', 'showToasts'], true) === true
          if (!show) return 'тосты выключены'
          const selected = dv(['notifications', 'toastEngine'], 'dsh-notify')
          return selected === group.engine ? 'выбран и активен' : 'не выбран'
        }
        case 'waitForSubagent': {
          const max = dv(['waitForSubagent', 'maxWaitMs'], 0)
          const descendants = dv(['waitForSubagent', 'waitForDescendants'], true) === true
          const limit = max === 0 ? 'без лимита времени' : 'лимит ' + formatNumber(max) + ' мс'
          return limit + ' · ' + (descendants ? 'ждём потомков' : 'только ребёнок')
        }
        case 'agentDelegate': {
          const tool = dv(['agentDelegate', 'toolName'], 'delegate_agent')
          return (typeof tool === 'string' && tool !== '' ? tool : '—') + ' · провайдер spawn'
        }
        default:
          return group.extra === true ? 'новая настройка из обновления плагина' : ''
      }
    }

    const renderField = (field) => {
      const baseline = getAtPath(options, field.path)
      const raw = hasOwn(edits, field.key) ? edits[field.key] : rawFromValue(field, baseline)
      const status = validation.byKey.get(field.key)
      return h(FineFieldRow, {
        key: field.key,
        field: field,
        raw: raw,
        status: status !== undefined ? status : CLEAN_FIELD_STATUS,
        disabled: validationDisabled || fineSaving,
        onEdit: editField,
      })
    }

    const renderSubgroup = (subgroup, masterOn) => {
      let engineState = null
      let notice = null
      if (subgroup.engine !== null && subgroup.engine !== undefined) {
        const show = dv(['notifications', 'showToasts'], true) === true
        const selected = dv(['notifications', 'toastEngine'], 'dsh-notify')
        const other = selected === 'dsh-desktop-notifications' ? 'dsh-desktop-notifications' : String(selected)
        if (!show) {
          engineState = 'off'
          notice = 'Показ тостов выключен в подгруппе «Общие» — этот движок сейчас не используется. Настройки можно менять: они вступят в силу, когда тосты будут включены.'
        } else if (!masterOn) {
          engineState = 'inactive'
          notice = selected === subgroup.engine
            ? 'Движок выбран, но мастер-функция «Уведомления» выключена. Настройки можно менять — они вступят в силу после включения уведомлений.'
            : 'Этот движок не выбран. Настройки можно менять — они пригодятся при переключении движка в «Общих».'
        } else if (selected !== subgroup.engine) {
          engineState = 'inactive'
          notice = 'Этот движок не выбран. Сейчас используется ' + other + '. Настройки можно менять — они пригодятся при переключении движка в «Общих».'
        } else {
          engineState = 'active'
        }
      }
      const dirty = dirtyIn(subgroup.fields)
      return h('details', {
        key: subgroup.id,
        className: 'olu-subgroup',
        'data-group': subgroup.id,
        'data-engine': subgroup.engine !== null && subgroup.engine !== undefined ? subgroup.engine : undefined,
        'data-engine-state': engineState !== null ? engineState : undefined,
      },
        h('summary', null,
          h('span', { className: 'olu-group-icon', 'aria-hidden': true }, subgroup.glyph),
          h('span', { className: 'olu-group-copy' },
            h('span', { className: 'olu-group-title' }, subgroup.title),
            h('span', { className: 'olu-group-sub' }, subtitleFor(subgroup))
          ),
          dirty > 0 ? h('span', {
            className: 'olu-dirty-mark',
            title: 'Есть несохранённые изменения',
            'aria-label': 'Несохранённых изменений в подгруппе: ' + dirty,
          }, h('span', { className: 'olu-dirty-dot', 'aria-hidden': true }), dirty) : null,
          h('span', { className: 'olu-count' }, paramsLabel(subgroup.fields.length)),
          h('span', { className: 'olu-chevron', 'aria-hidden': true }, '▾')
        ),
        h('div', { className: 'olu-subgroup-body' },
          notice !== null ? h(Notice, { kind: 'info' }, notice) : null,
          h('div', { className: 'olu-fields' }, subgroup.fields.map(renderField))
        )
      )
    }

    const renderGroup = (group) => {
      const hasMaster = group.master !== null && group.master !== undefined
      const masterOn = hasMaster ? isMasterOn(group.master) : true
      const base = subtitleFor(group)
      const prefix = hasMaster && !masterOn ? 'мастер выключен' : ''
      const sub = prefix !== '' ? (base !== '' ? prefix + ' · ' + base : prefix) : base
      const dirty = dirtyInGroup(group)
      const count = countInGroup(group)
      const masterMeta = hasMaster ? MASTER_BY_KEY.get(group.master) : null
      const bodyChildren = []
      if (hasMaster && !masterOn && masterMeta !== null && masterMeta !== undefined) {
        bodyChildren.push(h(Notice, { key: 'master-off', kind: 'muted' },
          'Мастер-функция «' + masterMeta.label + '» выключена. Тонкие настройки можно менять — они вступят в силу после включения мастера.'
        ))
      }
      if (group.id === 'agentDelegate') {
        bodyChildren.push(h(Notice, { key: 'provider', kind: 'muted' },
          'Провайдер фиксирован: spawn. Он не настраивается; изменить можно только имя инструмента.'
        ))
      }
      if (group.subgroups !== undefined) {
        bodyChildren.push(h('div', { key: 'subgroups', className: 'olu-subgroups' }, group.subgroups.map((subgroup) => renderSubgroup(subgroup, masterOn))))
      } else {
        bodyChildren.push(h('div', { key: 'fields', className: 'olu-fields' }, group.fields.map(renderField)))
      }
      return h('details', {
        key: group.id,
        className: 'olu-group',
        'data-group': group.id,
        'data-master': hasMaster ? group.master : undefined,
        'data-master-on': hasMaster ? (masterOn ? 'true' : 'false') : undefined,
      },
        h('summary', null,
          h('span', { className: 'olu-group-icon', 'aria-hidden': true }, group.glyph),
          h('span', { className: 'olu-group-copy' },
            h('span', { className: 'olu-group-title' }, group.title),
            sub !== '' ? h('span', { className: 'olu-group-sub' }, sub) : null
          ),
          dirty > 0 ? h('span', {
            className: 'olu-dirty-mark',
            title: 'Есть несохранённые изменения',
            'aria-label': 'Несохранённых изменений в группе: ' + dirty,
          }, h('span', { className: 'olu-dirty-dot', 'aria-hidden': true }), dirty) : null,
          h('span', { className: 'olu-count' }, paramsLabel(count)),
          h('span', { className: 'olu-chevron', 'aria-hidden': true }, '▾')
        ),
        h('div', { className: group.subgroups !== undefined ? 'olu-notify-body' : 'olu-group-body' }, bodyChildren)
      )
    }

    const masterErrorEntries = Object.keys(masterErrors).map((key) => {
      const meta = MASTER_BY_KEY.get(key)
      return { key: key, label: meta !== undefined ? meta.label : key, message: masterErrors[key] }
    })
    const anyPendingMaster = Object.keys(pendingMaster).length > 0
    const masterVisual = anyPendingMaster ? 'saving' : (masterErrorEntries.length > 0 ? 'error' : (masterSaved ? 'saved' : 'idle'))

    const renderFooter = () => {
      let statusKind = 'clean'
      let statusText = 'Нет несохранённых изменений'
      let statusIcon = null
      if (fineSaving) {
        statusKind = 'saving'
        statusText = 'Сохраняем изменения…'
        statusIcon = h('span', { className: 'olu-spinner', 'aria-hidden': true })
      } else if (validation.invalid.length > 0) {
        statusKind = 'invalid'
        statusText = 'Есть несохранённые изменения · ' + changesLabel(dirtyCount) + '. Исправьте ошибки — сохранение недоступно.'
        statusIcon = h('span', { className: 'olu-status-dot', 'aria-hidden': true })
      } else if (validation.changes.length > 0) {
        statusKind = 'dirty'
        statusText = 'Есть несохранённые изменения · ' + changesLabel(dirtyCount)
        statusIcon = h('span', { className: 'olu-status-dot', 'aria-hidden': true })
      } else if (fineSaved) {
        statusKind = 'ok'
        statusText = 'Сохранено'
        statusIcon = h('span', { className: 'olu-check-glyph', 'aria-hidden': true }, '✓')
      } else if (hasEdits) {
        statusText = 'Введённые значения совпадают с сохранёнными'
      }
      const saveDisabled = !canWrite || fineSaving || validation.invalid.length > 0 || validation.changes.length === 0
      const resetDisabled = fineSaving || !hasEdits
      return h('div', { className: 'olu-footer', 'data-dirty': dirtyCount > 0 ? 'true' : 'false' },
        h('div', { className: 'olu-footer-info' },
          fineError !== null ? h('div', { className: 'olu-alert', role: 'alert' },
            h('span', { className: 'olu-alert-glyph', 'aria-hidden': true }, h('span', null, '!')),
            h('div', { className: 'olu-alert-body' }, fineError)
          ) : null,
          h('span', { className: 'olu-footer-status', 'data-kind': statusKind, role: 'status', 'aria-live': 'polite' },
            statusIcon,
            statusText
          )
        ),
        h('div', { className: 'olu-footer-actions' },
          h('button', {
            type: 'button',
            className: 'olu-btn',
            disabled: resetDisabled,
            onClick: resetFine,
          }, 'Сбросить'),
          h('button', {
            type: 'button',
            className: 'olu-btn olu-btn-primary',
            disabled: saveDisabled,
            'aria-busy': fineSaving ? 'true' : undefined,
            onClick: saveFine,
          },
            fineSaving ? h('span', { className: 'olu-spinner', 'aria-hidden': true }) : null,
            fineSaving ? 'Сохраняем…' : 'Сохранить'
          )
        )
      )
    }

    /* ── Разметка страницы ── */

    return h('div', { className: 'olu-settings', [VIEW_ATTR]: 'page' },
      h('div', { className: 'olu-stack' },
        h('header', { className: 'olu-intro' },
          h('div', { className: 'olu-intro-copy' },
            h('h4', { className: 'olu-title' }, 'OpenCode Old UI'),
            h('p', { className: 'olu-lead' }, 'Восемь основных функций применяются сразу. Тонкие настройки собраны ниже в свёрнутых группах: раскройте нужную, измените значения и сохраните их одной кнопкой.')
          ),
          h('span', { className: 'olu-core' },
            h('span', { className: 'olu-core-glyph', 'aria-hidden': true }, '◆'),
            'Ядро всегда включено: ',
            h('strong', null, 'классический сайдбар и тема')
          )
        ),
        readOnly ? h(Notice, { kind: 'warning' }, 'Только чтение: хост сейчас не принимает изменения настроек. Значения показаны как есть.') : null,
        !readOnly && !mutateAvailable ? h(Notice, { kind: 'warning' }, 'Запись недоступна: форма не подключена к сервису настроек.') : null,
        h('section', { className: 'olu-masters', 'aria-labelledby': 'olu-masters-title', 'aria-busy': anyPendingMaster ? 'true' : undefined },
          h('div', { className: 'olu-masters-head' },
            h('div', { className: 'olu-masters-heading' },
              h('h5', { className: 'olu-section-title', id: 'olu-masters-title' }, 'Основные функции'),
              h('p', { className: 'olu-section-sub' }, 'Переключатели независимы, по умолчанию все включены и применяются сразу.')
            ),
            h(MasterStatus, { kind: masterVisual })
          ),
          h('div', { className: 'olu-masters-grid' }, MASTERS.map((master) => {
            const on = isMasterOn(master.key)
            const pending = hasOwn(pendingMaster, master.key)
            const failed = hasOwn(masterErrors, master.key)
            const inputId = 'olu-master-' + master.key
            return h('label', {
              key: master.key,
              className: 'olu-master',
              htmlFor: inputId,
              'data-master': master.key,
              'data-checked': on ? 'true' : 'false',
              'data-pending': pending ? 'true' : undefined,
              'data-error': failed ? 'true' : undefined,
              'data-disabled': !canWrite ? 'true' : 'false',
              'aria-busy': pending ? 'true' : undefined,
            },
              h('span', { className: 'olu-master-icon', 'aria-hidden': true }, master.glyph),
              h('span', { className: 'olu-master-copy' },
                h('span', { className: 'olu-master-title' },
                  master.label,
                  pending ? h('span', { className: 'olu-master-pending', 'aria-hidden': true }) : null,
                  failed ? h('span', { className: 'olu-master-warn', 'aria-hidden': true }, '!') : null
                ),
                h('span', { className: 'olu-master-desc' }, master.description)
              ),
              h('span', { className: 'olu-switch' },
                h('input', {
                  id: inputId,
                  type: 'checkbox',
                  role: 'switch',
                  className: 'olu-switch-input',
                  checked: on,
                  disabled: !canWrite,
                  'aria-checked': on ? 'true' : 'false',
                  onChange: (event) => { toggleMaster(master.key, event.target.checked === true) },
                }),
                h('span', { className: 'olu-track', 'aria-hidden': true }, h('span', { className: 'olu-thumb' }))
              )
            )
          })),
          masterErrorEntries.length > 0 ? h('div', { className: 'olu-masters-error' }, masterErrorEntries.map((entry) => h('div', { key: entry.key, className: 'olu-alert', role: 'alert' },
            h('span', { className: 'olu-alert-glyph', 'aria-hidden': true }, h('span', null, '!')),
            h('div', { className: 'olu-alert-body' }, entry.message)
          ))) : null
        ),
        options === null
          ? h(Notice, { kind: 'warning' }, 'Тонкие настройки отсутствуют в снимке конфигурации: хост не передал объект options. Мастер-тумблеры выше доступны; если ситуация повторяется, проверьте версию плагина и обновите страницу.')
          : h(React.Fragment, null,
              h('div', { className: 'olu-groups' }, model.map(renderGroup)),
              renderFooter()
            )
      )
    )
  }

  /* ───────────────────────── Вход слота plugins.row.config ───────────────────────── */

  /**
   * Компонент получает view ('page' | 'summary') и form ({state, mutate}) от
   * владельца страницы Plugin Manager. Актуальный снимок читается из живого
   * ConfigForm (ctx.configForms.get('opencode-old-ui')), а props.form служит
   * запасным каналом, если сервис ещё не отдал handle.
   */
  function RowConfigEntry(props) {
    const view = props !== null && props !== undefined ? props.view : undefined
    const formProp = props !== null && props !== undefined && props.form !== undefined && props.form !== null ? props.form : null
    const bridge = props !== null && props !== undefined ? props.formBridge : undefined
    let handle = null
    if (bridge !== undefined && bridge !== null && typeof bridge.getHandle === 'function') {
      try {
        handle = bridge.getHandle()
      } catch (error) {
        handle = null
      }
    }

    const subscribe = useCallback((onChange) => {
      if (handle === null || typeof handle.subscribe !== 'function') return () => {}
      let off
      try {
        off = handle.subscribe(onChange)
      } catch (error) {
        return () => {}
      }
      if (typeof off === 'function') return off
      if (off !== null && off !== undefined && typeof off.unsubscribe === 'function') return () => { off.unsubscribe() }
      return () => {}
    }, [handle])

    const getSnapshot = useCallback(() => readSnapshot(handle, formProp), [handle, formProp])
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

    if (view === 'summary') {
      if (snapshot !== null && snapshot.status === 'ready' && isPlainObject(snapshot.value)) {
        let enabled = 0
        for (let index = 0; index < MASTERS.length; index += 1) {
          if (masterValue(snapshot.value, MASTERS[index].key)) enabled += 1
        }
        return h('span', { className: 'olu-summary', [VIEW_ATTR]: 'summary' },
          'OpenCode Old UI · включено ' + enabled + ' из ' + MASTERS.length + ' функций'
        )
      }
      return h('span', { className: 'olu-summary', [VIEW_ATTR]: 'summary' }, 'OpenCode Old UI · настройки плагина')
    }

    const status = snapshot !== null && typeof snapshot.status === 'string' ? snapshot.status : 'unavailable'
    if (status === 'loading') return h(LoadingView, null)
    if (status === 'ready') {
      if (!isPlainObject(snapshot.value)) return h(LoadingView, null)
      return h(SettingsPage, { snapshot: snapshot, handle: handle, formProp: formProp })
    }
    return h(UnavailableView, null)
  }

  /* ───────────────────────── Cordis-плагин ───────────────────────── */

  function installStyles() {
    if (typeof document === 'undefined' || document === null || document.head === null || document.head === undefined) return null
    const element = document.createElement('style')
    element.setAttribute(STYLE_ATTR, '')
    element.textContent = CSS
    document.head.appendChild(element)
    return element
  }

  function removeStyles(element) {
    if (element === null || element === undefined) return
    try {
      if (element.parentNode !== null && element.parentNode !== undefined) element.parentNode.removeChild(element)
    } catch (error) {
      /* документ мог быть выгружен вместе с плагином */
    }
  }

  function apply(ctx) {
    let formHandle = null
    let disposed = false

    try {
      const configForms = typeof ctx.get === 'function' ? ctx.get('configForms') : ctx.configForms
      if (configForms !== null && configForms !== undefined && typeof configForms.get === 'function') {
        formHandle = configForms.get(ENTRY_ID)
        if (formHandle === undefined) formHandle = null
      }
    } catch (error) {
      console.warn('[opencode-old-ui-settings-form] configForms is unavailable; props.form fallback will be used', error)
    }

    const formBridge = Object.freeze({
      getHandle: () => (disposed ? null : formHandle),
    })

    // Стили с уникальным префиксом .olu- и data-атрибутом живут ровно столько,
    // сколько живёт fiber плагина: ctx.effect снимает элемент при dispose.
    ctx.effect(() => {
      let styleElement = null
      try {
        styleElement = installStyles()
      } catch (error) {
        console.warn('[opencode-old-ui-settings-form] failed to install styles', error)
      }
      return () => {
        removeStyles(styleElement)
        styleElement = null
      }
    }, 'opencode-old-ui-settings-form: scoped styles')

    // plugins.row.config — keyed-слот: ключ = имя npm-пакета # row.id из patch.
    // slots.inject сам привязывает регистрацию к fiber; внешний ctx.effect
    // дополнительно идемпотентно освобождает её и обнуляет handle.
    ctx.effect(() => {
      let disposeInjection = null
      try {
        const slots = ctx.slots !== undefined && ctx.slots !== null
          ? ctx.slots
          : (typeof ctx.get === 'function' ? ctx.get('slots') : undefined)
        if (slots === undefined || slots === null || typeof slots.inject !== 'function' || typeof slots.register !== 'function') {
          console.warn('[opencode-old-ui-settings-form] slots service is unavailable')
          return () => {}
        }
        disposeInjection = slots.inject(SLOT_NAME, () => slots.register({
          name: SLOT_NAME,
          key: ROW_KEY,
          inject: () => ({ formBridge: formBridge }),
        }, RowConfigEntry))
      } catch (error) {
        console.warn('[opencode-old-ui-settings-form] failed to register row config entry', error)
      }
      return () => {
        disposed = true
        formHandle = null
        const dispose = disposeInjection
        disposeInjection = null
        if (typeof dispose === 'function') {
          try {
            dispose()
          } catch (error) {
            /* повторное снятие после остановки fiber безопасно игнорируем */
          }
        }
      }
    }, 'opencode-old-ui-settings-form: plugins.row.config')
  }

  return {
    name: PLUGIN_NAME,
    inject: ['slots', 'configForms'],
    apply: apply,
  }
}
