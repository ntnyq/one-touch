import type { PlaywrightDriverOptions } from './types.ts'

/**
 * Browser input delivery mechanisms.
 */
export const PLAYWRIGHT_MODE = {
  /**
   * Dispatch events directly on the resolved element.
   */
  synthetic: 'synthetic',
  /**
   * Inject touches through Chromium's debugging protocol.
   */
  cdp: 'cdp',
} as const

/**
 * Origins for coordinates in CSS pixels.
 */
export const PLAYWRIGHT_COORDINATES = {
  /**
   * Element bounds at the first press.
   */
  element: 'element',
  /**
   * Top left of the main viewport.
   */
  viewport: 'viewport',
} as const

/**
 * Cross-browser defaults for locator-based tests.
 */
export const PLAYWRIGHT_DEFAULTS = {
  /**
   * Deliver untrusted events without a browser session.
   */
  mode: PLAYWRIGHT_MODE.synthetic,
  /**
   * Scroll the element into view before measuring it.
   */
  coordinates: PLAYWRIGHT_COORDINATES.element,
} as const satisfies Required<PlaywrightDriverOptions>
