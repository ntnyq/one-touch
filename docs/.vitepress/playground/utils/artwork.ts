import type { Point } from 'one-touch'
import { clamp } from 'one-touch/physics'

/**
 * View box of the gallery illustrations in source pixels.
 */
export const ARTWORK = {
  x: 0,
  y: 0,
  width: 960,
  height: 500,
}

/**
 * Project a viewport contact onto the illustration at its displayed scale.
 * @param point - Client coordinates from the DOM adapter.
 * @param element - Rendered illustration without borders or padding.
 * @returns Position in the original view box.
 */
export function mapArtworkPoint(point: Point, element: Element) {
  const bounds = element.getBoundingClientRect()

  return {
    x: ((point.x - bounds.left) * ARTWORK.width) / bounds.width,
    y: ((point.y - bounds.top) * ARTWORK.height) / bounds.height,
  }
}

/**
 * Keep a captured stroke inside the visible artwork after leaving its edges.
 * @param point - Contact in client coordinates.
 * @param element - Displayed SVG.
 * @returns Position clamped to the artwork view box.
 */
export function mapBoundedPoint(point: Point, element: Element) {
  const { x, y } = mapArtworkPoint(point, element)

  return {
    x: clamp(x, 0, ARTWORK.width),
    y: clamp(y, 0, ARTWORK.height),
  }
}
