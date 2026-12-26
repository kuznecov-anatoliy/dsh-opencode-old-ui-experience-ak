/**
 * dsh-notify — Client half.
 *
 * (Touched 2026-12-17: HMR reload after the Host route-auth fix, so the UI
 * bridge runs again and re-publishes the active language and colour scheme.)
 *
 * Keeps one Server-Sent-Events connection to the Host and performs the
 * navigation for every session id it receives through the public
 * `uiWorkspace.openSession` service — the same call the shipped sidebar makes
 * when a session row is clicked.
 *
 * It also publishes the two interface facts the banner needs before it appears:
 * the active UI language (which words the banner uses) and the active colour
 * scheme (which palette it paints). Both are persisted by the Host in the marker
 * file, because the banner is painted by an external process that may start
 * before any page has connected.
 *
 * A stream is used instead of polling because Chromium throttles page timers
 * while the window is covered or minimized, which is exactly when a desktop
 * notification click arrives. A slow poll stays as a fallback for a browser
 * that cannot hold the stream.
 */

window.__ModuleLoader__.load({
  id: 'dsh-notify',
  factory(require) {
    const CHANNEL = '/__dsh-notify'

    return {
      name: 'dsh-notify',
      inject: ['uiWorkspace', 'locale', 'theme'],

      apply(ctx) {
        let source = null

        /** Send a diagnostic line to the Host; failures are ignored. */
        const report = (event, detail) => {
          try {
            void fetch(`${CHANNEL}/beacon`, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                href: String(location?.href ?? ''),
                event,
                detail: detail === undefined ? '' : String(detail).slice(0, 300),
              }),
              cache: 'no-store',
            })
          } catch {
            /* diagnostics only */
          }
        }

        /** The injected Client service; `.get` is the fallback shape. */
        const workspace = () => {
          try {
            return ctx.uiWorkspace ?? ctx.get('uiWorkspace')
          } catch {
            return undefined
          }
        }

        /** The locale registry; optional, so a missing one must not break us. */
        const localeRegistry = () => {
          try {
            return ctx.locale ?? ctx.get('locale')
          } catch {
            return undefined
          }
        }

        /** The theme registry; optional for the same reason. */
        const themeRegistry = () => {
          try {
            return ctx.theme ?? ctx.get('theme')
          } catch {
            return undefined
          }
        }

        /**
         * Publish the active UI language and colour scheme to the Host.
         *
         * The banner labels itself in that language and paints itself in that
         * scheme, and it may be painted before this page connects — which is why
         * the Host persists both values instead of holding them here.
         */
        const reportUi = () => {
          try {
            const locale = localeRegistry()
            if (locale === undefined || typeof locale.getLocale !== 'function') return
            const snapshot = locale.getLocale()
            const active = typeof snapshot?.active === 'string' ? snapshot.active : ''
            if (active === '') return
            const locales = Array.isArray(snapshot?.locales)
              ? snapshot.locales.map((item) => String(item?.id ?? ''))
              : []
            let theme = ''
            const registry = themeRegistry()
            if (registry !== undefined && typeof registry.getTheme === 'function') {
              const current = registry.getTheme()
              const scheme = current?.active?.colorScheme
              if (scheme === 'dark' || scheme === 'light') theme = scheme
            }
            void fetch(`${CHANNEL}/locale`, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ active, locales, theme }),
              cache: 'no-store',
            })
          } catch {
            /* the banner falls back to the Windows language and theme */
          }
        }

        /** Open a session by id, swallowing a closed or unknown session. */
        const openSession = (sessionId) => {
          if (typeof sessionId !== 'string' || sessionId === '') return
          const ui = workspace()
          if (ui === undefined || typeof ui.openSession !== 'function') {
            report('no-workspace', sessionId)
            return
          }
          try {
            ui.openSession(sessionId)
            report('opened', sessionId)
          } catch (error) {
            report('open-failed', `${error}`)
          }
        }

        ctx.effect(() => {
          reportUi()
          const cleanups = []
          const locale = localeRegistry()
          if (locale !== undefined && typeof locale.subscribe === 'function') {
            cleanups.push(locale.subscribe(reportUi))
          }
          // A theme switch must repaint the next banner, so the Host is told at
          // once instead of waiting for the next page load.
          try {
            const dispose = ctx.on('theme/change', () => reportUi())
            if (typeof dispose === 'function') cleanups.push(dispose)
          } catch {
            /* older client: the next load still reports the scheme */
          }
          return () => {
            for (const dispose of cleanups) {
              try {
                dispose()
              } catch {
                /* ignore */
              }
            }
          }
        }, 'dsh-notify: ui bridge')

        ctx.effect(() => {
          report('loaded')
          try {
            source = new EventSource(`${CHANNEL}/events?v=6`)
          } catch (error) {
            console.error('[dsh-notify] EventSource unavailable', error)
            source = null
          }
          source?.addEventListener('message', (event) => {
            let data
            try {
              data = JSON.parse(event.data)
            } catch {
              return
            }
            if (typeof data?.sessionId === 'string' && data.sessionId !== '') report('received', data.sessionId)
            openSession(data?.sessionId)
          })
          return () => {
            try {
              source?.close()
            } catch {
              /* ignore */
            }
            source = null
          }
        }, 'dsh-notify: session stream')

        // Fallback path: works whenever the page is visible; the stream works
        // even while it is not.
        ctx.effect(() => {
          const timer = setInterval(async () => {
            try {
              const response = await fetch(`${CHANNEL}/pending`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: '{}',
                cache: 'no-store',
              })
              if (!response.ok) return
              const data = await response.json()
              openSession(data?.sessionId)
            } catch {
              /* Host not reachable right now */
            }
          }, 5000)
          return () => clearInterval(timer)
        }, 'dsh-notify: fallback poll')
      },
    }
  },
})
