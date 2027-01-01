import { snapToGrid } from '@one-touch/constraints'
import type { Point, Rect } from '@one-touch/math'
import { clamp } from '@one-touch/physics'
import { DEFAULTS } from './constants.ts'
import { assertInput } from './geometry.ts'
import type { ResizeOptions } from './types.ts'

/**
 * Resolve fixed size and grid limits before processing movement.
 * @param options - Per-axis overrides.
 * @returns Validated dimension limits and snapping steps.
 */
function resolveSizes(options: ResizeOptions) {
  const { minSize, maxSize, grid } = DEFAULTS.resize
  const { width: minW, height: minH } = {
    ...minSize,
    ...options.minSize,
  }
  const { width: maxW, height: maxH } = {
    ...maxSize,
    ...options.maxSize,
  }
  const { x: stepX, y: stepY } = {
    ...grid,
    ...options.grid,
  }

  if (
    ![minW, minH, stepX, stepY].every(n => Number.isFinite(n) && n >= 0)
    || !(maxW >= minW && maxH >= minH)
  ) {
    throw new RangeError('Invalid size or grid')
  }

  return {
    minW,
    minH,
    maxW,
    maxH,
    stepX,
    stepY,
  }
}

/**
 * Check that at least one size satisfies both the ratio and the outer limits.
 * @param sizes - Validated size constraints.
 * @param bounds - Optional outer rectangle.
 * @param ratio - Optional requested width divided by height.
 */
function assertLimits(
  sizes: ReturnType<typeof resolveSizes>,
  bounds?: Rect,
  ratio?: number,
) {
  const { minW, minH, maxW, maxH } = sizes

  if (
    bounds
    && (![bounds.x, bounds.y, bounds.width, bounds.height].every(
      Number.isFinite,
    )
      || bounds.width < minW
      || bounds.height < minH)
  ) {
    throw new RangeError('Invalid resize bounds')
  }

  const outer = bounds ?? DEFAULTS.resize.maxSize
  const width = Math.min(maxW, outer.width)
  const height = Math.min(maxH, outer.height)

  if (
    ratio !== undefined
    && (!Number.isFinite(ratio)
      || ratio <= 0
      || Math.max(minW, minH * ratio) > Math.min(width, height * ratio))
  ) {
    throw new RangeError('Incompatible aspect ratio')
  }
}

/**
 * Measure available space from the fixed opposite edge.
 * @param size - Initial dimension.
 * @param offset - Distance from container origin.
 * @param extent - Container size, when constrained.
 * @param direction - Signed edge direction.
 * @returns Finite upper bound for the current drag.
 */
function available(
  size: number,
  offset: number,
  extent: number | undefined,
  direction: number,
) {
  if (extent === undefined) {
    return Number.MAX_VALUE
  }

  return direction < 0 ? offset + size : extent - offset
}

/**
 * Resolve a signed direction from two opposing handles.
 * @param negative - Left or top edge.
 * @param positive - Right or bottom edge.
 * @returns Direction of growth for positive pointer motion.
 */
function getDirection(negative = false, positive = false) {
  if (negative && positive) {
    throw new RangeError('Opposite resize edges')
  }

  return Number(positive) - Number(negative)
}

/**
 * Capture handle directions and outer geometry at drag start.
 * @param options - Handle and optional container.
 * @returns Stable resize inputs.
 */
function resolveHandle(options: ResizeOptions) {
  const edges = {
    ...options.edges,
  }
  const dx = getDirection(edges.left, edges.right)
  const dy = getDirection(edges.top, edges.bottom)
  const { aspectRatio: ratio } = options
  const bounds = options.bounds && {
    ...options.bounds,
  }

  if (!dx && !dy) {
    throw new RangeError('Missing resize handle')
  }

  return {
    edges,
    dx,
    dy,
    ratio,
    bounds,
  }
}

/**
 * Resolve handle directions, size limits and the optional aspect ratio.
 * @param options - Fixed constraints for one handle.
 * @returns A calculator taking the original rectangle and cumulative movement.
 * @example
 * ```typescript
 * import { createResize } from 'one-touch/interactions'
 * const resize = createResize({edges:{left:true}})
 * resize({x:0,y:0,width:100,height:50},{x:20,y:0}).rect.width // 80
 * ```
 */
export function createResize(options: ResizeOptions) {
  const { edges, dx, dy, ratio, bounds } = resolveHandle(options)
  const sizes = resolveSizes(options)

  assertLimits(sizes, bounds, ratio)
  const { minW, minH, maxW, maxH, stepX, stepY } = sizes
  const align = snapToGrid({
    x: dx ? stepX : 0,
    y: dy ? stepY : 0,
  })
  const {
    x: left = 0,
    y: top = 0,
    width: outerWidth,
    height: outerHeight,
  } = bounds ?? {}

  return (initialRect: Rect, movement: Point) => {
    const { x, y, width: w, height: h } = initialRect

    assertInput(initialRect, movement, bounds)
    const limitW = Math.min(maxW, available(w, x - left, outerWidth, dx))
    const limitH = Math.min(maxH, available(h, y - top, outerHeight, dy))
    let { x: width, y: height } = align({
      x: w + dx * movement.x,
      y: h + dy * movement.y,
    })

    if (ratio !== undefined) {
      // Use the larger normalized motion and preserve the opposite corner.
      const horizontal =
        dx !== 0
        && (!dy || Math.abs(movement.x) >= Math.abs(movement.y) * ratio)

      width = clamp(
        horizontal ? width : height * ratio,
        Math.max(minW, minH * ratio),
        Math.min(limitW, limitH * ratio),
      )
      height = width / ratio
    } else {
      width = clamp(width, minW, limitW)
      height = clamp(height, minH, limitH)
    }

    const deltaRect = {
      x: dx < 0 ? w - width : 0,
      y: dy < 0 ? h - height : 0,
      width: width - w,
      height: height - h,
    }

    return {
      initialRect,
      edges,
      deltaRect,
      rect: {
        x: x + deltaRect.x,
        y: y + deltaRect.y,
        width,
        height,
      },
    }
  }
}
