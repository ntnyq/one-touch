import { DEFAULTS } from './constants.ts'
import type { Constraint, Size, SizeOptions } from './types.ts'

/**
 * Apply constraints from left to right.
 * @param constraints - Ordered transforms of one value type.
 * @returns The identity for an empty list.
 * @example
 * ```typescript
 * import { composeConstraints, restrictAxis } from 'one-touch/constraints'
 * composeConstraints(restrictAxis('x'))({x:2,y:3}) // {x:2,y:0}
 * ```
 */
export function composeConstraints<T>(
  ...constraints: Constraint<T>[]
): Constraint<T> {
  return value => constraints.reduce((result, apply) => apply(result), value)
}

/**
 * Clamp dimensions using width as the driver when a ratio is supplied.
 * @param options - Compatible size limits and optional positive ratio.
 * @returns A size constraint that accepts negative drag extents.
 * @example
 * ```typescript
 * import { restrictSize } from 'one-touch/constraints'
 * restrictSize({aspectRatio:2})({width:8,height:1}) // {width:8,height:4}
 * ```
 */
export function restrictSize(options: SizeOptions = {}): Constraint<Size> {
  const min = {
    ...DEFAULTS.minSize,
    ...options.minSize,
  }
  const max = {
    ...DEFAULTS.maxSize,
    ...options.maxSize,
  }
  const ratio = options.aspectRatio

  if (
    ![min.width, min.height].every(v => Number.isFinite(v) && v >= 0)
    || !(max.width >= min.width && max.height >= min.height)
    || !isValidRatio(ratio)
  ) {
    throw new RangeError('Invalid size limits')
  }

  // Transform both height limits into width units before clamping.
  const lower =
    ratio !== undefined ? Math.max(min.width, min.height * ratio) : min.width
  const upper =
    ratio !== undefined ? Math.min(max.width, max.height * ratio) : max.width

  if (lower > upper || !Number.isFinite(lower)) {
    throw new RangeError('Incompatible size limits')
  }

  return size => {
    if (![size.width, size.height].every(Number.isFinite)) {
      throw new RangeError('Invalid size')
    }

    const width = Math.min(upper, Math.max(lower, size.width))

    return {
      width,
      height:
        ratio !== undefined
          ? width / ratio
          : Math.min(max.height, Math.max(min.height, size.height)),
    }
  }
}

/**
 * Validate an optional width-to-height ratio before computing feasible limits.
 * @param ratio - Requested width divided by height.
 * @returns Whether the dimensions can be coupled.
 */
function isValidRatio(ratio: number | undefined) {
  return ratio === undefined || (Number.isFinite(ratio) && ratio > 0)
}
