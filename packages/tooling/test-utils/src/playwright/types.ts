import type { PLAYWRIGHT_MODE, PLAYWRIGHT_COORDINATES } from './constants.ts'

/**
 * Browser input settings fixed for the driver's lifetime.
 */
export interface PlaywrightDriverOptions {
  /**
   * CDP requires Chromium with touch enabled.
   * @default 'synthetic'
   */
  mode?: (typeof PLAYWRIGHT_MODE)[keyof typeof PLAYWRIGHT_MODE]
  /**
   * Reference point for CSS pixels, fixed until the last contact leaves.
   * @default 'element'
   */
  coordinates?: (typeof PLAYWRIGHT_COORDINATES)[keyof typeof PLAYWRIGHT_COORDINATES]
}
