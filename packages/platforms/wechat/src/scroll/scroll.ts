import { SCROLL_STRATEGY } from '../constants.ts'

/**
 * Measured native content followed by a chain of bounded ancestor offsets.
 * Ranges and positions are in pixels, ordered from outside to inside.
 */
export type ScrollState = {
  limits: number[]
  positions: number[]
}

/**
 * Normalize layout changes without resetting layers that remain in range.
 * @param state - Layer limits and offsets updated in place.
 * @param extents - Outer layer travel limits in pixels, ordered from outside to inside.
 * @param range - Scrollable range of the innermost native list in pixels.
 */
export function resizeScroll(
  state: ScrollState,
  extents: readonly number[],
  range: number,
) {
  const limits = [...extents, range].map(value =>
    Number.isFinite(value) ? Math.max(0, value) : 0,
  )
  const previous = state.positions
  const last = previous.length - 1

  const positions = limits.map((limit, index) => {
    const value = index === extents.length ? previous[last] : previous[index]

    if (index === last && index < extents.length) {
      return 0
    }

    return Math.min(limit, Math.max(0, value ?? 0))
  })

  Object.assign(state, {
    limits,
    positions,
  })
}

/**
 * Consume a signed finger delta once. Reversals drain inner layers first in
 * bidirectional mode. Return any residual in the original finger coordinates.
 * @param state - Layer limits and offsets updated in place.
 * @param delta - Signed finger displacement in pixels.
 * @param strategy - Policy selecting the order in which layers consume movement.
 * @returns Signed displacement in pixels left after all eligible layers reach their limits.
 */
export function distributeScroll(
  state: ScrollState,
  delta: number,
  strategy: string,
) {
  const { positions, limits } = state
  const outerFirst =
    strategy === SCROLL_STRATEGY.parentFirst
    || (strategy === SCROLL_STRATEGY.bidirectional && delta < 0)
  let remaining = delta

  for (let i = 0; i < limits.length && remaining !== 0; i++) {
    const index = outerFirst ? i : limits.length - 1 - i
    const before = positions[index] ?? 0
    const target = before - remaining
    const after = Math.max(0, Math.min(limits[index] ?? 0, target))

    positions[index] = after
    remaining = after - target
  }

  return remaining
}
