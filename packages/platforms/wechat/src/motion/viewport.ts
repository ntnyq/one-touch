import { FIT_MODE } from '../constants.ts'
import type { Point, Surface, View } from '../types.ts'

/**
 * Untransformed viewport in client pixels.
 */
export type Rect = { left: number; top: number; width: number; height: number }

/**
 * Use the measured dimension when a native size property defaults to zero.
 * @param size - Requested content dimension in pixels.
 * @param measured - Measured viewport dimension in pixels.
 * @returns The positive configured size, measured size or zero, in that order.
 */
function getDimension(size?: number, measured?: number) {
  return size !== undefined && size > 0 ? size : (measured ?? 0)
}

/**
 * Compute the uniform scale for the requested content fit.
 * @param data - Component properties and measured layout.
 * @param width - Original content width in pixels.
 * @param height - Original content height in pixels.
 * @returns Uniform fit multiplier, or one for unscaled content.
 */
function getFitRatio(data: Surface['data'], width: number, height: number) {
  const rect = data.viewport
  const sx = rect && width ? rect.width / width : 1
  const sy = rect && height ? rect.height / height : 1
  let ratio = 1

  if (data.fit === FIT_MODE.cover) {
    ratio = Math.max(sx, sy)
  } else if (data.fit === FIT_MODE.contain) {
    ratio = Math.min(sx, sy)
  }

  return ratio
}

/**
 * Resolve the fitted slot and its center before applying the live transform.
 * @param data - Native properties and the last valid measurement.
 * @returns Content dimensions, fit multiplier and center in client pixels.
 */
export function getLayout(data: Surface['data']) {
  const rect = data.viewport
  const width = getDimension(data.contentWidth, rect?.width)
  const height = getDimension(data.contentHeight, rect?.height)

  return {
    width,
    height,
    ratio: getFitRatio(data, width, height),
    x: rect ? rect.left + rect.width / 2 : (data.originX ?? 0),
    y: rect ? rect.top + rect.height / 2 : (data.originY ?? 0),
  }
}

/**
 * Compute the axis-aligned extent of a rotated rectangle, centered on each short axis.
 * @param data - Component properties and measured layout.
 * @param scale - Magnification relative to fitted content.
 * @param rotation - Clockwise angle in degrees.
 * @returns Symmetric translation limits in pixels, or the original settings when automatic bounds are unavailable.
 */
export function getBounds(
  data: Surface['data'],
  scale: number,
  rotation: number,
) {
  const rect = data.viewport

  if (!rect || data.autoBounds !== true) {
    return data
  }

  const { width, height, ratio } = getLayout(data)
  const angle = (rotation * Math.PI) / 180
  const c = Math.abs(Math.cos(angle))
  const s = Math.abs(Math.sin(angle))
  const x = Math.max(
    0,
    ((width * c + height * s) * ratio * scale - rect.width) / 2,
  )
  const y = Math.max(
    0,
    ((height * c + width * s) * ratio * scale - rect.height) / 2,
  )

  return {
    minX: -x,
    maxX: x,
    minY: -y,
    maxY: y,
  }
}

/**
 * Map original content pixels to client coordinates or invert the same affine map.
 * @param data - Component properties and measured layout.
 * @param view - Current translation, scale and rotation.
 * @param point - Source coordinates in pixels.
 * @param inverse - Map client pixels back to content pixels when true.
 * @returns The corresponding point in the destination coordinate space.
 */
export function mapPoint(
  data: Surface['data'],
  view: View,
  point: Point,
  inverse: boolean,
) {
  const layout = getLayout(data)
  const factor = view.scale * layout.ratio
  const angle = (view.rotation * Math.PI) / 180
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const cx = layout.x + view.x
  const cy = layout.y + view.y
  const x = inverse ? point.x - cx : point.x - layout.width / 2
  const y = inverse ? point.y - cy : point.y - layout.height / 2

  return inverse
    ? {
        x: layout.width / 2 + (x * c + y * s) / factor,
        y: layout.height / 2 + (y * c - x * s) / factor,
      }
    : {
        x: cx + (x * c - y * s) * factor,
        y: cy + (y * c + x * s) * factor,
      }
}
