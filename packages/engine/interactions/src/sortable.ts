import type { Point, Rect } from '@one-touch/math'
import { DEFAULTS } from './constants.ts'
import { assertInput } from './geometry.ts'
import type { SortableOptions } from './types.ts'

/**
 * Reorder a list by crossing item centers in ascending layout order.
 * @param options - Layout orientation.
 * @returns A calculator taking the original list, source index and pointer. The destination index refers to the reordered list.
 * @example
 * ```typescript
 * import { createSortable } from 'one-touch/interactions'
 * const box = { x: 0, y: 0, width: 10, height: 10 }
 * createSortable()([box, { ...box, y: 10 }], 0, { x: 0, y: 15 }).toIndex // 1
 * ```
 */
export function createSortable(options: SortableOptions = {}) {
  const horizontal = options.horizontal ?? DEFAULTS.sortable.horizontal

  return <T extends Rect>(
    items: readonly T[],
    fromIndex: number,
    pointer: Point,
  ) => {
    const source = items[fromIndex]

    if (
      !source
      || !Number.isInteger(fromIndex)
      || fromIndex < 0
      || fromIndex >= items.length
    ) {
      throw new RangeError('Invalid source index')
    }

    let toIndex = 0

    for (const [index, item] of items.entries()) {
      assertInput(item, pointer)

      // Count only the remaining items so moving forward needs no index adjustment.
      if (
        index !== fromIndex
        && (horizontal
          ? pointer.x >= item.x + item.width / 2
          : pointer.y >= item.y + item.height / 2)
      ) {
        toIndex++
      }
    }

    const ordered = [...items]

    ordered.splice(fromIndex, 1)
    ordered.splice(toIndex, 0, source)

    return {
      fromIndex,
      toIndex,
      items: ordered,
    }
  }
}
