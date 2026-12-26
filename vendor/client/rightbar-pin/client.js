// Right-bar pin: opens the Files page in the right Sidebar on session entry.
window.__ModuleLoader__.load({
  id: 'dsh-rightbar-pin',
  factory(require) {
    const FILES_KIND = 'files'
    const ENABLED_KEY = 'dsh-rightbar-pin:enabled'
    const NS = 'rightbarPin'
    const RETRY_LIMIT = 60
    const RETRY_DELAY_MS = 1000
    let React
    try {
      React = require('react')
    } catch {
      React = undefined
    }

    const en = {
      'settings.title': 'Right sidebar pin',
      'settings.description': 'Opens the right Sidebar with the Files page when you enter a session or project. Turn it off to keep the Sidebar as you left it.',
      'settings.on': 'On',
      'settings.off': 'Off',
    }
    const ru = {
      'settings.title': 'Фиксация правой панели',
      'settings.description': 'Открывает правую панель на вкладке «Файлы» при входе в сессию или проект. Выключите, чтобы панель оставалась как вы её оставили.',
      'settings.on': 'Вкл',
      'settings.off': 'Выкл',
    }

    let enabled = readEnabled()
    function readEnabled() {
      try {
        const stored = localStorage.getItem(ENABLED_KEY)
        return stored === null ? true : stored === '1'
      } catch {
        return true
      }
    }
    function writeEnabled(value) {
      enabled = value === true
      try {
        localStorage.setItem(ENABLED_KEY, enabled ? '1' : '0')
      } catch {}
    }

    const ROW = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', padding: '12px 0' }
    const TEXT = { display: 'flex', flexDirection: 'column', gap: '2px' }
    const TITLE = { fontSize: '14px', lineHeight: '22px', color: 'var(--dsw-alias-label-primary)' }
    const DESC = { fontSize: '12px', lineHeight: '18px', color: 'var(--dsw-alias-label-secondary)' }
    const GROUP = { display: 'inline-flex', flex: 'none', gap: '2px', padding: '2px', borderRadius: '8px', background: 'var(--dsw-alias-bg-module-platform)' }
    const BUTTON = { border: 'none', background: 'transparent', color: 'var(--dsw-alias-label-secondary)', font: 'inherit', fontSize: '13px', lineHeight: '20px', padding: '4px 12px', borderRadius: '6px', cursor: 'pointer' }
    const ACTIVE = { background: 'rgba(127,127,127,0.18)', color: 'var(--dsw-alias-label-primary)' }

    /** General Settings row: pin On/Off. */
    function PinRow(props) {
      const [on, setOn] = React.useState(() => props.getEnabled())
      const choose = (value) => {
        setOn(value)
        props.setEnabled(value)
      }
      const button = (value, key) => React.createElement('button', {
        key,
        type: 'button',
        onClick: () => choose(value),
        style: { ...BUTTON, ...(on === value ? ACTIVE : {}) },
      }, props.t(key))
      return React.createElement('div', { style: ROW },
        React.createElement('div', { style: TEXT },
          React.createElement('div', { style: TITLE }, props.t('settings.title')),
          React.createElement('div', { style: DESC }, props.t('settings.description'))),
        React.createElement('div', { style: GROUP },
          button(true, 'settings.on'),
          button(false, 'settings.off')))
    }

    return {
      inject: ['sidebarRight', 'slots', 'locale'],
      apply(ctx) {
        const right = ctx.get('sidebarRight')
        if (right === undefined) return
        let disposed = false
        let attempts = 0
        let retryTimer

        const schedule = () => {
          if (disposed || retryTimer !== undefined || attempts >= RETRY_LIMIT) return
          attempts += 1
          retryTimer = setTimeout(() => {
            retryTimer = undefined
            open()
          }, RETRY_DELAY_MS)
        }

        /**
         * Open the Files page once for the on-screen Session. The surface and
         * the Files tab type can arrive after this plugin, so a failed attempt
         * retries briefly; a successful one stops. Nothing ever closes the
         * column here, so the panel cannot be pulled out from under the user.
         */
        const open = () => {
          if (disposed || !enabled) return
          if (right.mounted.getSnapshot() === undefined) {
            schedule()
            return
          }
          try {
            right.openTab(FILES_KIND)
            attempts = 0
          } catch (error) {
            console.warn('[rightbar-pin] could not open the Files panel', error)
            schedule()
          }
        }

        ctx.effect(() => {
          const offMounted = right.mounted.subscribe(() => {
            attempts = 0
            open()
          })
          open()
          return () => {
            disposed = true
            offMounted()
            if (retryTimer !== undefined) clearTimeout(retryTimer)
          }
        }, 'rightbar-pin: open Files on session entry')

        if (React !== undefined) {
          ctx.effect(() => ctx.locale.register(NS, { en, ru }), 'rightbar-pin: dictionaries')
          ctx.slots.inject('settings.general.item', () => ctx.slots.register({
            name: 'settings.general.item',
            id: 'rightbar-pin-mode',
            order: 41,
            locale: NS,
            inject: () => ({
              getEnabled: () => enabled,
              setEnabled: (value) => {
                writeEnabled(value)
                attempts = 0
                open()
              },
            }),
          }, PinRow))
        }
      },
    }
  },
})
