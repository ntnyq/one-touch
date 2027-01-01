import { snapToGrid } from '@one-touch/constraints'
import type { Point, Rect } from '@one-touch/math'
import { clamp } from '@one-touch/physics'
import { DEFAULTS } from './constants.ts'
import { assertInput } from './geometry.ts'
import type { MoveOptions } from './types.ts'

/**
 * Snap the top-left position before constraining the entire rectangle.
 * @param options - Fixed container and grid spacing.
 * @returns A calculator taking the original rectangle and cumulative movement.
 * @example
 * ```typescript
 * import { createMove } from 'one-touch/interactions'
 * const move=createMove({grid:{x:10}})
 * move({x:20,y:30,width:100,height:80},{x:126,y:83}).rect.x // 150
 * ```
 */
export function createMove(options: MoveOptions = {}) {
  const bounds = options.bounds && {
    ...options.bounds,
  }
  const align = snapToGrid({
    ...DEFAULTS.move.grid,
    ...options.grid,
  })

  if (
    bounds
    && (![bounds.x, bounds.y, bounds.width, bounds.height].every(
      Number.isFinite,
    )
      || bounds.width < 0
      || bounds.height < 0)
  ) {
    throw new RangeError('Invalid movement bounds')
  }

  return (initialRect: Rect, movement: Point) => {
    assertInput(initialRect, movement, bounds)
    const { width, height } = initialRect
    const { x: left, y: top } = align({
      x: initialRect.x + movement.x,
      y: initialRect.y + movement.y,
    })
    const x = bounds
      ? clamp(left, bounds.x, bounds.x + (bounds.width - width))
      : left
    const y = bounds
      ? clamp(top, bounds.y, bounds.y + (bounds.height - height))
      : top

    return {
      initialRect,
      rect: {
        x,
        y,
        width,
        height,
      },
      deltaRect: {
        x: x - initialRect.x,
        y: y - initialRect.y,
        width: 0,
        height: 0,
      },
    }
  }
}
