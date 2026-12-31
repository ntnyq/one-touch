import type { PLAYGROUND_MESSAGES } from '../constants/playgroundMessages'
import type { PLAYGROUND_SCENES } from '../constants/playgroundScenes'

/**
 * Translation keys supported by both locales.
 */
export type PlaygroundMessageKey = keyof typeof PLAYGROUND_MESSAGES.root

/**
 * Scene identifier independent of its display order.
 */
export type PlaygroundSceneKey = (typeof PLAYGROUND_SCENES)[number]['key']

/**
 * Artwork with a stable ID and localized caption.
 */
export interface GalleryImage {
  id: number
  src: string
  title: string
}
