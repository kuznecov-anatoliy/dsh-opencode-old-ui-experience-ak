/**
 * Авторский клиентский композитор «OpenCode Old UI».
 *
 * Файл встраивается генератором scripts/build-client.mjs внутрь factory
 * внешнего модуля loader'а и использует замыкание этой factory:
 * materialize(id) и createOldUiSettingsFormPlugin(require).
 *
 * Плагин не экспортирует Config. Он только монтирует вендоренные клиентские
 * половины через ctx.plugin(..., {}) и снимает их через fiber.dispose().
 */
function createOldUiRoot(require) {
  const PLUGIN_NAME = 'dsh-opencode-old-ui-experience-ak'
  const LOG_PREFIX = '[dsh-opencode-old-ui]'
  const MASTER_KEYS = Object.freeze([
    'taskAgents',
    'rightbarPin',
    'compactButton',
    'notifications',
    'waitForSubagent',
    'agentDelegate',
    'fileDrag',
    'messageRewind',
  ])
  const NOTIFICATION_DEFAULTS = Object.freeze({
    showToasts: true,
    toastEngine: 'dsh-notify',
  })

  // Cordis rc.5 разрешает доступ к вложенному сервису `ctx.uiSession.sessionStatus`
  // только при явном inject "uiSession.sessionStatus". Вендоренный tray-flash
  // объявляет лишь ["uiSession"]: на первом раннем mount вложенного сервиса ещё
  // нет (warning + fallback), а после dispose и повторного ON он уже есть, и
  // apply падает с "cannot get property ... without inject". Расширяем inject
  // адаптером; raw vendor snapshot не меняем.
  const TRAY_FLASH_INJECT = Object.freeze(['uiSession', 'uiSession.sessionStatus'])
  const TRAY_FLASH_DOTS_PATH = '/__tray-flash/dots'

  /** Best-effort DELETE точек tray на Host при client-only dispose (HMR/замена root). */
  function clearTrayDotsOnHost() {
    try {
      if (typeof fetch !== 'function') return
      const pending = fetch(TRAY_FLASH_DOTS_PATH, {
        method: 'DELETE',
        credentials: 'same-origin',
        keepalive: true,
      })
      if (pending !== null && pending !== undefined && typeof pending.catch === 'function') {
        pending.catch(() => {})
      }
    } catch {
      // Host мог уже завершиться — очистка диагностическая и не должна ронять dispose.
    }
  }

  function adaptTrayFlashPlugin(vendorPlugin, shouldClearOnDispose) {
    return {
      name: 'dsh-tray-flash',
      inject: [...TRAY_FLASH_INJECT],
      apply(ctx, config) {
        let pageHidden = false

        // Регистрируем state-listener ДО vendor apply: при pagehide он выполнится
        // раньше встроенного очистителя вендора и пометит страницу ушедшей, чтобы
        // последующий Cordis cleanup не отправил второй DELETE.
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          ctx.effect(() => {
            const onPageHide = () => { pageHidden = true }
            const onPageShow = () => { pageHidden = false }
            window.addEventListener('pagehide', onPageHide)
            window.addEventListener('pageshow', onPageShow)
            return () => {
              window.removeEventListener('pagehide', onPageHide)
              window.removeEventListener('pageshow', onPageShow)
            }
          }, 'tray-flash: track pagehide for host dots')
        }

        const result = vendorPlugin.apply(ctx, config)

        // Патч генератора убрал DELETE из cleanup вендора. При notifications OFF
        // master-ref уже false, host-маршрут снят — DELETE не отправляем (иначе 405).
        // При client-only dispose/HMR master ещё true, host tray жив: очищаем dots,
        // иначе старые counts остаются live до dotsStaleSeconds. После pagehide
        // вендор уже отправил DELETE — дубль не нужен.
        ctx.effect(() => () => {
          if (pageHidden) return
          let shouldClear = false
          try {
            shouldClear = typeof shouldClearOnDispose === 'function' && shouldClearOnDispose() === true
          } catch {
            shouldClear = false
          }
          if (shouldClear) clearTrayDotsOnHost()
        }, 'tray-flash: clear dots on client-only dispose')

        return result
      },
    }
  }

  /**
   * Читает значение SyncedConfigRef (getSnapshot/get), обычного объекта или
   * примитива. Ошибка чтения трактуется как отсутствие значения.
   */
  function readConfigValue(source, fallback) {
    if (source === undefined || source === null) return fallback
    let reader
    if (typeof source === 'object' || typeof source === 'function') {
      if (typeof source.getSnapshot === 'function') reader = () => source.getSnapshot()
      else if (typeof source.get === 'function') reader = () => source.get()
    }
    if (reader === undefined) return source
    try {
      const value = reader()
      return value === undefined ? fallback : value
    } catch {
      return fallback
    }
  }

  function readBoolean(source, fallback) {
    const value = readConfigValue(source, fallback)
    return typeof value === 'boolean' ? value : fallback
  }

  function apply(ctx, config) {
    const source = config !== null && typeof config === 'object' ? config : {}
    let disposed = false
    let teardownPromise = null
    let warnedMissingOptions = false

    /** key -> { id, fiber }; key — стабильный ключ активного ребёнка. */
    const active = new Map()
    const subscriptions = []
    let queue = Promise.resolve()
    let trayFlashAdapter = null

    const reportError = (message, error) => {
      console.error(LOG_PREFIX + ' ' + message, error)
    }

    function readSnapshot() {
      const toggles = {}
      for (const key of MASTER_KEYS) {
        // Отсутствующий мастер-ключ означает включённую фичу (дефолт D11).
        toggles[key] = readBoolean(source[key], true)
      }

      const rawOptions = source.options
      const options = rawOptions === undefined || rawOptions === null
        ? undefined
        : readConfigValue(rawOptions, undefined)
      const optionsUsable = options !== null && typeof options === 'object' && !Array.isArray(options)

      if (!optionsUsable && !warnedMissingOptions) {
        warnedMissingOptions = true
        console.warn(
          LOG_PREFIX + ' config.options is unavailable; using notification defaults '
          + '(showToasts=true, toastEngine="dsh-notify")',
        )
      }

      let showToasts = NOTIFICATION_DEFAULTS.showToasts
      let toastEngine = NOTIFICATION_DEFAULTS.toastEngine
      if (optionsUsable) {
        const notifications = options.notifications
        if (notifications !== null && typeof notifications === 'object' && !Array.isArray(notifications)) {
          if (typeof notifications.showToasts === 'boolean') showToasts = notifications.showToasts
          if (notifications.toastEngine === 'dsh-notify' || notifications.toastEngine === 'dsh-desktop-notifications') {
            toastEngine = notifications.toastEngine
          }
        }
      }

      return { toggles, showToasts, toastEngine }
    }

    function desiredChildren(snapshot) {
      const entries = [
        // Ядро всегда включено и не управляется мастер-тумблерами.
        { key: 'core:classic-sidebar', id: 'dsh-opencode-classic-sidebar' },
        { key: 'core:theme', id: 'dsh-opencode-theme' },
        { key: 'core:settings-form', id: '@authored/settings-form' },
      ]
      const toggles = snapshot.toggles

      if (toggles.taskAgents) {
        entries.push({ key: 'taskAgents', id: 'dsh-opencode-task-agents' })
      }
      if (toggles.rightbarPin) {
        entries.push({ key: 'rightbarPin', id: 'dsh-rightbar-pin' })
      }
      if (toggles.compactButton) {
        entries.push({ key: 'compactButton', id: 'dsh-compact-button' })
      }
      if (toggles.fileDrag) {
        entries.push({ key: 'fileDrag', id: 'dsh-file-drag' })
      }
      if (toggles.messageRewind) {
        entries.push({ key: 'messageRewind', id: 'dsh-message-rewind' })
      }
      if (toggles.notifications) {
        // Мигание трея — ядро уведомлений, не зависит от тостов и их движка.
        entries.push({ key: 'notifications', id: 'dsh-tray-flash' })
        // Клиент dsh-notify — SSE/клик-транспорт тостов, а не их рендер.
        // Он нужен для ОБОИХ движков при showToasts=true: у dsh-notify маршруты
        // даёт vendored notify host, у desktop-notifications — loopback notify-bridge
        // (клик по WPF-баннеру открывает сессию через этот же транспорт).
        if (snapshot.showToasts) {
          entries.push({ key: 'notifications:toasts', id: 'dsh-notify' })
        }
      }
      // waitForSubagent и agentDelegate — host-only: клиентских частей нет.
      return entries
    }

    function resolvePlugin(entry) {
      if (entry.key === 'core:settings-form') {
        if (typeof createOldUiSettingsFormPlugin !== 'function') {
          throw new Error('authored settings form factory createOldUiSettingsFormPlugin is unavailable')
        }
        return createOldUiSettingsFormPlugin(require)
      }
      const plugin = materialize(entry.id)
      if (entry.id === 'dsh-tray-flash') {
        // Один адаптер на root apply: повторный OFF→ON переиспользует кэш
        // materialize и тот же объект плагина с расширенным inject.
        if (trayFlashAdapter === null) {
          trayFlashAdapter = adaptTrayFlashPlugin(plugin, () => readBoolean(source.notifications, true))
        }
        return trayFlashAdapter
      }
      return plugin
    }

    function mountChild(entry) {
      let fiber
      try {
        const plugin = resolvePlugin(entry)
        if (plugin === null
          || (typeof plugin !== 'object' && typeof plugin !== 'function')
          || typeof plugin.apply !== 'function') {
          throw new TypeError('client module "' + entry.id + '" did not return a Cordis plugin with apply()')
        }
        fiber = ctx.plugin(plugin, {})
      } catch (error) {
        reportError('failed to mount ' + entry.key + ' (' + entry.id + ')', error)
        return
      }

      const record = { id: entry.id, fiber }
      active.set(entry.key, record)

      // Не блокируем очередь ожиданием activate: если сервис-зависимость ещё не
      // готова, fiber останется pending, а остальные фичи и ядро смонтируются.
      // Отказ apply ловим отдельно, чтобы одна фича не роняла композитор.
      try {
        if (fiber !== null && (typeof fiber === 'object' || typeof fiber === 'function')
          && typeof fiber.then === 'function') {
          Promise.resolve(fiber).catch((error) => {
            reportError('failed to apply ' + entry.key + ' (' + entry.id + ')', error)
            if (active.get(entry.key) === record) active.delete(entry.key)
            // Отвергнутый apply оставляет fiber зарегистрированным, но инертным.
            // Освобождаем его; ошибки cleanup не должны ломать обработчик/retry.
            let cleanup
            try {
              if (fiber !== null
                && (typeof fiber === 'object' || typeof fiber === 'function')
                && typeof fiber.dispose === 'function') {
                cleanup = fiber.dispose()
              }
            } catch (disposeError) {
              reportError('failed to dispose rejected ' + entry.key + ' (' + entry.id + ')', disposeError)
              return
            }
            if (cleanup !== null && cleanup !== undefined && typeof cleanup.then === 'function') {
              Promise.resolve(cleanup).catch((disposeError) => {
                reportError('failed to dispose rejected ' + entry.key + ' (' + entry.id + ')', disposeError)
              })
            }
          })
        }
      } catch (error) {
        reportError('failed to observe mounting of ' + entry.key + ' (' + entry.id + ')', error)
      }
    }

    async function disposeChild(key) {
      const record = active.get(key)
      if (record === undefined) return
      active.delete(key)
      const fiber = record.fiber
      if (fiber === null || fiber === undefined || typeof fiber.dispose !== 'function') return
      try {
        await fiber.dispose()
      } catch (error) {
        reportError('failed to dispose ' + key + ' (' + record.id + ')', error)
      }
    }

    async function disposeAllActive() {
      for (const key of Array.from(active.keys())) {
        await disposeChild(key)
      }
    }

    async function reconcile() {
      if (disposed) return
      const desired = desiredChildren(readSnapshot())
      const desiredByKey = new Map(desired.map((entry) => [entry.key, entry]))

      // Сначала снимаем выключенные и изменившие движок/идентификатор.
      for (const [key, record] of Array.from(active.entries())) {
        const wanted = desiredByKey.get(key)
        if (wanted !== undefined && wanted.id === record.id) continue
        await disposeChild(key)
        if (disposed) return
      }

      // Неизменившиеся уже в active и не перемонтируются; новые ставим в очередь.
      for (const entry of desired) {
        if (disposed) return
        if (active.has(entry.key)) continue
        mountChild(entry)
      }
    }

    function requestReconcile() {
      if (disposed) return
      // Сериализованная очередь: reconcile никогда не выполняется параллельно
      // сам с собой; ошибка одного шага не отравляет цепочку.
      queue = queue.then(reconcile).catch((error) => {
        reportError('reconcile failed', error)
      })
    }

    function unsubscribeAll() {
      for (const off of subscriptions.splice(0)) {
        try {
          off()
        } catch (error) {
          reportError('failed to unsubscribe from config', error)
        }
      }
    }

    function teardown() {
      if (teardownPromise !== null) return teardownPromise
      disposed = true
      unsubscribeAll()
      teardownPromise = (async () => {
        try {
          await queue
        } catch (error) {
          reportError('reconcile queue failed during dispose', error)
        }
        await disposeAllActive()
      })()
      return teardownPromise
    }

    // Корневой fiber при выгрузке дожидается этого disposer'а: сначала
    // останавливаются подписки и текущий reconcile, затем снимаются все дети.
    ctx.effect(() => () => teardown(), 'opencode-old-ui: root lifecycle')

    // Master-ключи и options — SyncedConfigRef; plain-значения просто не имеют
    // subscribe и читаются на каждом reconcile.
    for (const key of [...MASTER_KEYS, 'options']) {
      const ref = source[key]
      if (ref === null || ref === undefined || typeof ref.subscribe !== 'function') continue
      try {
        const off = ref.subscribe(() => {
          requestReconcile()
        })
        if (typeof off === 'function') {
          subscriptions.push(off)
        } else if (off !== null && typeof off === 'object' && typeof off.unsubscribe === 'function') {
          subscriptions.push(() => off.unsubscribe())
        }
      } catch (error) {
        reportError('failed to subscribe to config.' + key, error)
      }
    }

    requestReconcile()
  }

  return {
    name: PLUGIN_NAME,
    inject: ['slots'],
    apply,
  }
}
