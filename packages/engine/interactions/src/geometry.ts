import type { Point, Rect } from '@one-touch/math'

/**
 * Check input coordinates separately from fixed handle constraints.
 * @param rect - Original selection.
 * @param movement - Total pointer displacement.
 * @param bounds - Available area.
 */
export function assertInput(rect: Rect, movement: Point, bounds?: Rect) {
  const { x, y, width: w, height: h } = rect

  if (
    ![x, y, w, h, movement.x, movement.y].every(Number.isFinite)
    || w < 0
    || h < 0
    || (bounds
      && (x < bounds.x
        || y < bounds.y
        || x + w > bounds.x + bounds.width
        || y + h > bounds.y + bounds.height))
  ) {
    throw new RangeError('Invalid initial rectangle or movement')
  }
}
