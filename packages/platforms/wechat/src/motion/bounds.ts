import { VIEW_DEFAULTS } from '../constants.ts'
import type { Surface, View } from '../types.ts'
import { getBounds } from './viewport.ts'

/**
 * Initial coordinates before applying any user-supplied bounds.
 */
export const INITIAL_VIEW = {
  /**
   * Horizontal offset in pixels.
   */
  x: 0,
  /**
   * Vertical offset in pixels.
   */
  y: 0,
  /**
   * Unit magnification.
   */
  scale: VIEW_DEFAULTS.scale,
  /**
   * Angle in degrees.
   */
  rotation: 0,
} as const satisfies View

/**
 * Ignore absent or non-finite native properties. A contradictory range is empty.
 * @param value - Coordinate or scale to constrain.
 * @param min - Optional inclusive lower bound.
 * @param max - Optional inclusive upper bound.
 * @returns The clamped value, or the original value for an inverted range.
 */
function bound(value: number, min?: number, max?: number) {
  const lower =
    typeof min === 'number' && Number.isFinite(min) ? min : -Infinity
  const upper = typeof max === 'number' && Number.isFinite(max) ? max : Infinity

  if (lower > upper) {
    return value
  }

  return Math.max(lower, Math.min(value, upper))
}

/**
 * Normalize committed views after command writes and layout changes.
 * @param data - Component properties and measured layout.
 * @param view - Current translation, scale and rotation.
 * @returns A view constrained by scale and translation limits.
 */
export function constrain(data: Surface['data'], view: View): View {
  const { minScale, maxScale } = data

  const scale = data.dragOnly
    ? INITIAL_VIEW.scale
    : bound(
        view.scale,
        minScale !== undefined && minScale > 0 ? minScale : undefined,
        maxScale !== undefined && maxScale > 0 ? maxScale : undefined,
      )
  const rotation = data.dragOnly ? INITIAL_VIEW.rotation : view.rotation
  const bounds = getBounds(data, scale, rotation)

  return {
    x: bound(view.x, bounds.minX, bounds.maxX),
    y: bound(view.y, bounds.minY, bounds.maxY),
    scale,
    rotation,
  }
}

/**
 * Validate a partial command before interrupting an active gesture.
 * @param data - Component properties and measured layout.
 * @param from - Transform before the command.
 * @param patch - Partial transform supplied by the caller.
 * @returns The merged view after applying the current bounds.
 */
export function mergeView(
  data: Surface['data'],
  from: View,
  patch: Partial<View>,
) {
  const next = {
    ...from,
  }

  for (const key of ['x', 'y', 'scale', 'rotation'] as const) {
    const value = patch[key]

    if (value === undefined) {
      continue
    }

    if (!Number.isFinite(value) || (key === 'scale' && value <= 0)) {
      throw new RangeError(`Invalid transform ${key}`)
    }

    next[key] = value
  }

  return constrain(data, next)
}
