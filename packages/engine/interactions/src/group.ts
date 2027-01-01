import {
  containsPolygonPoint,
  composeTransform,
  transformRect,
  containsPoint,
} from '@one-touch/math'
import type { Point, Rect } from '@one-touch/math'
import { assertInput } from './geometry.ts'

/**
 * Select items by center in a closed freehand outline.
 * @param vertices - Finite path points, copied on creation.
 * @returns A filter preserving input order and item identity.
 * @example
 * ```typescript
 * import { createLasso } from 'one-touch/interactions'
 * const box={x:0,y:0,width:2,height:2}
 * createLasso([box,{x:4,y:0},{x:0,y:4}])([box]).length // 1
 * ```
 */
export function createLasso(vertices: readonly Point[]) {
  const polygon = vertices.map(({ x, y }) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError('Invalid lasso point')
    }

    return {
      x,
      y,
    }
  })

  return <T extends Rect>(items: readonly T[]) =>
    items.filter(item => {
      assertInput(item, item)

      return containsPolygonPoint(polygon, {
        x: item.x + item.width / 2,
        y: item.y + item.height / 2,
      })
    })
}

/**
 * Transform all original rectangles around one pivot.
 * @param items - Source bounds in drawing order.
 * @param pivot - Initial center in local coordinates.
 * @returns A calculator taking the new pivot, total scale and clockwise degrees and returning the common matrix and bounds.
 * @example
 * ```typescript
 * import { createGroupTransform } from 'one-touch/interactions'
 * const box={x:0,y:0,width:2,height:2}
 * createGroupTransform([box],box)({x:5,y:0},2,0).rects[0]?.width // 4
 * ```
 */
export function createGroupTransform(items: readonly Rect[], pivot: Point) {
  const origin = {
    x: pivot.x,
    y: pivot.y,
  }

  if (!Number.isFinite(origin.x) || !Number.isFinite(origin.y)) {
    throw new RangeError('Invalid pivot')
  }

  const originals = items.map(item => {
    assertInput(item, origin)

    return {
      ...item,
    }
  })

  return (center: Point, scale: number, rotation: number) => {
    if (
      ![center.x, center.y, scale, rotation].every(Number.isFinite)
      || scale <= 0
    ) {
      throw new RangeError('Invalid group transform')
    }

    const matrix = composeTransform([1, 0, 0, 1, 0, 0], origin, center, {
      deltaScale: scale,
      deltaRotation: rotation,
    })

    return {
      matrix,
      rects: originals.map(rect => transformRect(matrix, rect)),
    }
  }
}

/**
 * Swap grid items when dragging across a cell.
 * @returns A calculator taking layout, source index and pointer. Gaps preserve order.
 * @example
 * ```typescript
 * import { createReorder } from 'one-touch/interactions'
 * const box={x:0,y:0,width:2,height:2}
 * createReorder()([box,{...box,x:4}],0,{x:5,y:1}).toIndex // 1
 * ```
 */
export function createReorder() {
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

    const ordered = [...items]

    for (const [toIndex, item] of items.entries()) {
      assertInput(item, pointer)

      if (containsPoint(item, pointer)) {
        ordered[fromIndex] = item
        ordered[toIndex] = source

        return {
          items: ordered,
          fromIndex,
          toIndex,
        }
      }
    }

    return {
      items: ordered,
      fromIndex,
      toIndex: fromIndex,
    }
  }
}
