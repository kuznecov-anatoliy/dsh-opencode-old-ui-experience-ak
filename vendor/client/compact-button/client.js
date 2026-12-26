// Compact button: a one-click /compact control beside the composer controls.
window.__ModuleLoader__.load({
  id: 'dsh-compact-button',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'compactButton'
    const COMMAND = '/compact'
    const ERROR_VISIBLE_MS = 12000

    const en = {
      'button.label': 'Compact',
      'button.pending': 'Compacting…',
      'tooltip.label': 'Compact older conversation history (/compact)',
      'tooltip.pending': 'Compacting older history… This can take a while',
      'tooltip.running': 'Compaction is available once the agent finishes its response',
      'status.pending': 'Compacting older session history…',
      'status.done': 'Done: older session history was compacted.',
      'status.nothing': 'Nothing to compact yet: there is no eligible older history.',
      'error.busy': 'Compaction is unavailable right now: the agent has not finished, or another compaction is already running.',
      'error.cancelled': 'Compaction cancelled.',
      'error.changed': 'The history changed before it could be compacted. Nothing was replaced; try again.',
      'error.summary': 'Compaction could not produce a useful summary. Nothing was replaced; try again.',
      'error.commit': 'Compaction did not finish cleanly. The session state may have changed; check the session before retrying.',
      'error.persistence': 'Compaction finished, but the session could not be saved.',
      'error.usage': 'The /compact command does not accept arguments.',
      'error.network': 'Could not reach DSH. Check the connection and try again.',
      'error.unavailable': 'The /compact command is not available in this DSH profile.',
      'error.generic': 'Could not compact the session history. Try again.',
    }

    const ru = {
      'button.label': 'Сжать',
      'button.pending': 'Сжимаю…',
      'tooltip.label': 'Сжать старую историю сессии (/compact)',
      'tooltip.pending': 'Сжимаю старую историю… Это может занять некоторое время',
      'tooltip.running': 'Сжатие доступно, когда агент завершит ответ',
      'status.pending': 'Сжимаю старую историю сессии…',
      'status.done': 'Готово: старая история сессии сжата.',
      'status.nothing': 'Сжимать пока нечего: подходящей старой истории нет.',
      'error.busy': 'Сжатие сейчас недоступно: агент ещё не завершил работу или уже идёт другое сжатие.',
      'error.cancelled': 'Сжатие отменено.',
      'error.changed': 'История изменилась до завершения сжатия. Ничего не заменено; попробуйте ещё раз.',
      'error.summary': 'Не удалось получить пригодную сводку. Ничего не заменено; попробуйте ещё раз.',
      'error.commit': 'Сжатие завершилось не полностью. История сессии могла измениться; проверьте её перед повтором.',
      'error.persistence': 'Сжатие завершено, но сессию не удалось сохранить.',
      'error.usage': 'Команда /compact не принимает аргументы.',
      'error.network': 'Не удалось связаться с DSH. Проверьте соединение и попробуйте ещё раз.',
      'error.unavailable': 'Команда /compact недоступна в этом профиле DSH.',
      'error.generic': 'Не удалось сжать историю сессии. Попробуйте ещё раз.',
    }

    const CSS = [
      '.dsh-compact-btn-wrap { position: relative; display: inline-flex; align-items: center; flex: none; }',
      '.dsh-compact-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 28px; min-width: 28px; padding: 0 10px 0 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: transparent; color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 13px; font-weight: 500; line-height: 20px; white-space: nowrap; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease; }',
      '.dsh-compact-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); }',
      '.dsh-compact-btn:active:not(:disabled) { background: var(--dsw-alias-bg-layer-1); }',
      '.dsh-compact-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }',
      '.dsh-compact-btn:disabled { opacity: 0.5; cursor: default; }',
      '.dsh-compact-btn[data-pending] { opacity: 0.8; cursor: progress; }',
      '.dsh-compact-btn svg { display: block; flex: none; }',
      '.dsh-compact-spinner { animation: dsh-compact-spin 800ms linear infinite; }',
      '@keyframes dsh-compact-spin { to { transform: rotate(360deg); } }',
      '@media (prefers-reduced-motion: reduce) { .dsh-compact-spinner { animation-duration: 2400ms; } }',
      '@media (pointer: coarse) { .dsh-compact-btn { height: 32px; min-width: 32px; } }',
      '@container (max-width: 560px) { .dsh-compact-btn { width: 28px; padding: 0; gap: 0; } .dsh-compact-label { display: none; } }',
      '.dsh-compact-error { position: absolute; right: 0; bottom: calc(100% + 8px); z-index: 20; box-sizing: border-box; width: max-content; max-width: min(320px, calc(100vw - 48px)); padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 400; line-height: 17px; white-space: normal; text-align: left; pointer-events: none; }',
      '.dsh-compact-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }',
    ].join('\n')

    function localizeCommandError(text, t) {
      const raw = typeof text === 'string' ? text : ''
      if (raw.startsWith('Compaction is unavailable')) return t('error.busy')
      if (raw.startsWith('Compaction cancelled')) return t('error.cancelled')
      if (raw.startsWith('The history selected for compaction changed')) return t('error.changed')
      if (raw.startsWith('Compaction could not produce')) return t('error.summary')
      if (raw.startsWith('Compaction did not finish cleanly')) return t('error.commit')
      if (raw.startsWith('Compaction finished, but')) return t('error.persistence')
      if (raw.startsWith('Usage: /compact')) return t('error.usage')
      return raw || t('error.generic')
    }

    function CompactIcon() {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: 16,
        height: 16,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('path', { d: 'M4.5 2.5v5M2.75 5.75 4.5 7.5l1.75-1.75' }),
      h('path', { d: 'M4.5 13.5v-5M2.75 10.25 4.5 8.5l1.75 1.75' }),
      h('path', { d: 'M9 3.5h4M9 8h4M9 12.5h4' }))
    }

    function SpinnerIcon() {
      return h('svg', {
        className: 'dsh-compact-spinner',
        viewBox: '0 0 16 16',
        width: 16,
        height: 16,
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('circle', { cx: 8, cy: 8, r: 5.5, stroke: 'currentColor', strokeOpacity: 0.25, strokeWidth: 1.75 }),
      h('path', { d: 'M8 2.5a5.5 5.5 0 0 1 5.5 5.5', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' }))
    }

    function CompactButton(props) {
      const { sessionId, useSessionStatus, t, executeCompact } = props
      const running = useSessionStatus(snapshot => snapshot.get(sessionId)?.running === true)
      const [pending, setPending] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [status, setStatus] = React.useState('')
      const inflight = React.useRef(false)
      const mounted = React.useRef(false)
      const errorTimer = React.useRef(undefined)

      React.useEffect(() => {
        mounted.current = true
        return () => {
          mounted.current = false
          if (errorTimer.current !== undefined) {
            clearTimeout(errorTimer.current)
            errorTimer.current = undefined
          }
        }
      }, [])

      React.useEffect(() => {
        setError(null)
        setStatus('')
        if (errorTimer.current !== undefined) {
          clearTimeout(errorTimer.current)
          errorTimer.current = undefined
        }
      }, [sessionId])

      const clearError = () => {
        if (errorTimer.current !== undefined) {
          clearTimeout(errorTimer.current)
          errorTimer.current = undefined
        }
        setError(null)
      }

      const showError = (message) => {
        if (!mounted.current) return
        if (errorTimer.current !== undefined) clearTimeout(errorTimer.current)
        setError(message)
        setStatus('')
        errorTimer.current = setTimeout(() => {
          errorTimer.current = undefined
          if (mounted.current) setError(null)
        }, ERROR_VISIBLE_MS)
      }

      const handleClick = async () => {
        if (inflight.current || pending || running) return
        inflight.current = true
        clearError()
        setPending(true)
        setStatus(t('status.pending'))
        try {
          const result = await executeCompact(sessionId)
          if (!mounted.current) return
          if (result === null || typeof result !== 'object' || result.ok !== true) {
            console.warn('[compact-button] command.execute failed', result && result.error)
            showError(t('error.network'))
            return
          }
          const value = result.value
          if (value === undefined) {
            showError(t('error.unavailable'))
            return
          }
          const outcome = value.result
          if (outcome === null || typeof outcome !== 'object') {
            showError(t('error.generic'))
            return
          }
          if (outcome.kind === 'error') {
            showError(localizeCommandError(outcome.text, t))
            return
          }
          const raw = typeof outcome.text === 'string' ? outcome.text : ''
          setStatus(raw.startsWith('No compactable history yet.') ? t('status.nothing') : t('status.done'))
        } catch (cause) {
          console.warn('[compact-button] /compact request failed', cause)
          if (mounted.current) showError(t('error.network'))
        } finally {
          inflight.current = false
          if (mounted.current) setPending(false)
        }
      }

      const disabled = pending || running
      const label = pending ? t('button.pending') : t('button.label')
      const title = pending ? t('tooltip.pending') : running ? t('tooltip.running') : t('tooltip.label')

      return h('span', { className: 'dsh-compact-btn-wrap', title },
        h('button', {
          type: 'button',
          className: 'dsh-compact-btn',
          'aria-label': label,
          'aria-busy': pending ? 'true' : undefined,
          'data-dsh-compact-button': '',
          'data-pending': pending ? '' : undefined,
          disabled,
          onClick: handleClick,
          onMouseDown: (event) => { event.preventDefault() },
        },
        pending ? h(SpinnerIcon) : h(CompactIcon),
        h('span', { className: 'dsh-compact-label' }, label)),
        error !== null ? h('span', { className: 'dsh-compact-error', role: 'alert' }, error) : null,
        h('span', { className: 'dsh-compact-sr', role: 'status', 'aria-live': 'polite' }, status))
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.commands'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, ru }), 'compact-button: dictionaries')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.dshCompactButton = ''
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'compact-button: styles')
        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
          name: 'conversation.input.right',
          id: 'compact-button',
          order: 0,
          locale: NS,
          inject: () => ({
            executeCompact: sessionId => ctx.remote.commands.execute(sessionId, COMMAND, []),
          }),
        }, CompactButton))
      },
    }
  },
})
