/**
 * dsh-notify — stable loader entry (vendored into OpenCode Old UI).
 *
 * The original entry re-imported impl.js with a cache-busting query for HMR.
 * Inside the unified bundle the module graph must stay single-instance, so
 * this entry statically forwards the implementation without ?v= queries.
 *
 * Layout:
 *   index.js       this shell
 *   impl.js        routes, marker file, SSE, delivery wiring
 *   lib/notify.js  notification events, text composition, config schema
 *   lib/toast.ps1  PowerShell lane: banner + Action Center entry
 *   lib/popup.ps1  the WPF banner and its click
 */
import * as impl from './impl.js'

/** Plugin name shown by the loader. */
export const name = 'dsh-notify'

/** Required Host services. */
export const inject = impl.inject

/** Host body. */
export const apply = impl.apply

/** Settings document of the original row (the unified package uses lib/config.js). */
export const Config = impl.Config

/** Manual self-test helper. */
export const notifyTest = impl.notifyTest
