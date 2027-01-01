import type { Rect } from '@one-touch/math'
import { DEFAULTS } from './constants.ts'
import { assertInput } from './geometry.ts'
import type { AlignmentOptions } from './types.ts'

/**
 * Compare the start, midpoint and end along a single axis.
 * @param rect - Moving rectangle.
 * @param targets - Reference rectangles in priority order.
 * @param horizontal - Compare horizontal coordinates.
 * @param tolerance - Inclusive correction limit.
 * @returns Signed correction and coordinate of the winning guide.
 */
function findGuide(
  rect: Rect,
  targets: readonly Rect[],
  horizontal: boolean,
  tolerance: number,
) {
  let guide: number | undefined
  let delta = 0
  const start = horizontal ? rect.x : rect.y
  const size = horizontal ? rect.width : rect.height
  const anchors = [start, start + size / 2, start + size]
  const compareLine = (line: number) => {
    for (const anchor of anchors) {
      const offset = line - anchor

      if (
        Math.abs(offset) <= tolerance
        && (guide === undefined || Math.abs(offset) < Math.abs(delta))
      ) {
        guide = line
        delta = offset
      }
    }
  }

  for (const target of targets) {
    const origin = horizontal ? target.x : target.y
    const extent = horizontal ? target.width : target.height

    for (const line of [origin, origin + extent / 2, origin + extent]) {
      compareLine(line)
    }
  }

  return {
    guide,
    delta,
  }
}

/**
 * Snap a moving rectangle to neighboring edges and centers.
 * @param options - Per-axis snap tolerance.
 * @returns A calculator reporting the adjusted rectangle, displacement and guide coordinates.
 * @example
 * ```typescript
 * import { createAlignment } from 'one-touch/interactions'
 * const box = { x: 0, y: 0, width: 10, height: 10 }
 * createAlignment()(box, [{ ...box, x: 12 }]).rect.x // 2
 * ```
 */
export function createAlignment(options: AlignmentOptions = {}) {
  const tolerance = options.tolerance ?? DEFAULTS.alignment.tolerance

  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new RangeError('Invalid alignment tolerance')
  }

  return (rect: Rect, targets: readonly Rect[]) => {
    assertInput(rect, rect)

    for (const target of targets) {
      assertInput(target, target)
    }

    const x = findGuide(rect, targets, true, tolerance)
    const y = findGuide(rect, targets, false, tolerance)

    return {
      rect: {
        ...rect,
        x: rect.x + x.delta,
        y: rect.y + y.delta,
      },
      delta: {
        x: x.delta,
        y: y.delta,
      },
      guides: {
        x: x.guide,
        y: y.guide,
      },
    }
  }
}
