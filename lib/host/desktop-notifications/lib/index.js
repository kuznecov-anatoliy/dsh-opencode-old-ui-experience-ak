/**
 * dsh-desktop-notifications — stable loader entry (vendored local snapshot).
 *
 * The original entry re-imported impl.js with a cache-busting query for HMR.
 * The unified bundle uses one normal module instance instead: no ?v= queries,
 * no accumulating copies on remount. name stays the one used by the original
 * row; the host root imports this module namespace and mounts it by fiber.
 *
 * @module dsh-desktop-notifications
 */
import * as impl from './impl.js'

/** Plugin name shown by the loader. */
export const name = 'dsh-desktop-notifications'

/** Host body. */
export const apply = impl.apply

/** Manual self-test helper, forwarded from the implementation. */
export const notifyTest = impl.notifyTest

/** Settings document of the original row (the unified package uses lib/config.js). */
export const Config = impl.Config
