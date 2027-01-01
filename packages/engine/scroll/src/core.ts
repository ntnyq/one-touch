import { clamp, createDecay } from '@one-touch/physics'
import type { DecayOptions } from '@one-touch/physics'

/**
 * One axis of a bounded scroll surface, in layout units.
 */
export interface ScrollState {
  /**
   * Current distance from the start.
   */
  readonly offset: number
  /**
   * Largest offset, zero when the content fits.
   */
  readonly max: number
}

/**
 * Result of distributing a signed displacement from inner to outer surfaces.
 */
export interface ScrollResult {
  /**
   * New states in the original order.
   */
  readonly states: readonly ScrollState[]
  /**
   * Signed displacement left after reaching the outer edge.
   */
  readonly remaining: number
  /**
   * Index accepting the next displacement, or -1 at the outer limit.
   */
  readonly activeIndex: number
}

/**
 * Validate a nonnegative layout length.
 * @param value - Length or offset in layout units.
 * @throws RangeError for negative or nonfinite values.
 */
function checkLength(value: number) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError('Invalid length')
  }
}

/**
 * Compute the scroll range and clamp the initial offset.
 * @param content - Nonnegative content length.
 * @param viewport - Nonnegative visible length.
 * @param offset - Initial signed position in layout units.
 * @returns The scroll range and clamped offset, both zero when the content fits.
 * @example
 * ```typescript
 * import { createScroll } from '@one-touch/scroll'
 * createScroll(100,40,70) // {max:60,offset:60}
 * ```
 */
export function createScroll(
  content: number,
  viewport: number,
  offset = 0,
): ScrollState {
  checkLength(content)
  checkLength(viewport)

  if (!Number.isFinite(offset)) {
    throw new RangeError('Invalid offset')
  }

  const max = Math.max(0, content - viewport)

  return {
    max,
    offset: clamp(offset, 0, max),
  }
}

/**
 * Copy and validate caller-provided states before motion starts.
 * @param states - Scroll surfaces ordered from innermost to outermost.
 * @returns Independent copies of the validated offsets and limits.
 * @throws RangeError for invalid lengths or offsets outside their ranges.
 */
function snapshot(states: readonly ScrollState[]) {
  return states.map(({ offset, max }) => {
    checkLength(max)
    checkLength(offset)

    if (offset > max) {
      throw new RangeError('Offset outside scroll range')
    }

    return {
      offset,
      max,
    }
  })
}

/**
 * Consume available space in sequence, including exact edge transfers.
 * @param states - Validated surfaces in consumption order.
 * @param delta - Signed displacement to distribute in layout units.
 * @param direction - Sign of the delta or release velocity, even at zero elapsed time.
 * @returns Updated offsets, unconsumed displacement and the next available surface.
 */
function distribute(
  states: readonly ScrollState[],
  delta: number,
  direction: number,
): ScrollResult {
  let remaining = delta
  let activeIndex = -1
  const next = states.map(({ offset, max }, index) => {
    const step = clamp(remaining, -offset, max - offset)

    remaining -= step
    const value = step === max - offset ? max : offset + step

    if (
      activeIndex < 0
      && (direction > 0 ? value < max : direction < 0 && value > 0)
    ) {
      activeIndex = index
    }

    return {
      offset: value,
      max,
    }
  })

  return {
    states: next,
    remaining,
    activeIndex,
  }
}

/**
 * Apply a single scroll delta, visiting the innermost surface first.
 * @param states - Inner to outer bounds and positions.
 * @param delta - Signed displacement, positive toward the end.
 * @returns New states, the signed remainder and the next surface index, or -1 if none can move.
 * @example
 * ```typescript
 * import { createScroll, scrollBy } from '@one-touch/scroll'
 * scrollBy([createScroll(50,40)],15).remaining // 5
 * ```
 */
export function scrollBy(
  states: readonly ScrollState[],
  delta: number,
): ScrollResult {
  if (!Number.isFinite(delta)) {
    throw new RangeError('Invalid delta')
  }

  return distribute(snapshot(states), delta, delta)
}

/**
 * Sample one decay across nested surfaces without restarting at boundaries.
 * @param states - Inner to outer release positions.
 * @param velocity - Signed layout units per millisecond.
 * @param options - Physics decay friction and rest speed.
 * @returns A sampler of elapsed milliseconds since release.
 * @example
 * ```typescript
 * import { createScroll, createScrollInertia } from '@one-touch/scroll'
 * const sample=createScrollInertia([createScroll(100,40)],1)
 * sample(1000).isDone // true
 * ```
 */
export function createScrollInertia(
  states: readonly ScrollState[],
  velocity: number,
  options?: DecayOptions,
) {
  const initial = snapshot(states)
  const decay = createDecay(0, velocity, options)

  return (elapsed: number) => {
    const motion = decay(elapsed)
    // Sample from release so a skipped frame may cross multiple boundaries.
    const result = distribute(initial, motion.value, velocity)
    const isDone = motion.isDone || result.activeIndex < 0

    return {
      ...result,
      velocity: isDone ? 0 : motion.velocity,
      isDone,
    }
  }
}
