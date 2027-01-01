import { containsPoint, intersectsRect } from '@one-touch/math'
import type { Point, Rect } from '@one-touch/math'
import { DEFAULTS } from './constants.ts'
import { assertInput } from './geometry.ts'
import type { SelectionOptions } from './types.ts'

/**
 * Select items using a marquee dragged in any direction.
 * @param options - Require full containment or positive intersection.
 * @returns A calculator preserving item identity and input order.
 * @example
 * ```typescript
 * import { createSelection } from 'one-touch/interactions'
 * const box = { x: 1, y: 1, width: 2, height: 2 }
 * createSelection()({ x: 5, y: 5 }, { x: 0, y: 0 }, [box]).selected.length // 1
 * ```
 */
export function createSelection(options: SelectionOptions = {}) {
  const contain = options.contain ?? DEFAULTS.selection.contain

  return <T extends Rect>(start: Point, end: Point, items: readonly T[]) => {
    const rect: Rect = {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      width: Math.abs(end.x - start.x),
      height: Math.abs(end.y - start.y),
    }

    assertInput(rect, start)
    const selected = items.filter(item => {
      assertInput(item, end)

      return contain
        ? containsPoint(rect, item)
            && containsPoint(rect, {
              x: item.x + item.width,
              y: item.y + item.height,
            })
        : intersectsRect(rect, item)
    })

    return {
      rect,
      selected,
    }
  }
}
