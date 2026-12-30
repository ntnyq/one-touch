import { COMPOSITION } from './constants.ts'
import type { CompositionRule } from './types.ts'

/**
 * Run recognizers in parallel.
 * @param names - Distinct registered plugin names.
 * @returns A reusable manager rule.
 * @example
 * ```typescript
 * import { createManager, createSimultaneousRule } from 'one-touch/manager'
 * import { createPan, createSwipe } from 'one-touch/recognizers'
 * const manager = createManager({ plugins: [createPan(), createSwipe()], rules: [createSimultaneousRule('pan', 'swipe')] })
 * ```
 */
export function createSimultaneousRule<const TName extends string>(
  ...names: CompositionRule<TName>['names']
): CompositionRule<TName> {
  return {
    mode: COMPOSITION.simultaneous,
    names,
  }
}

/**
 * Prefer the first successful recognizer in priority order.
 * @param names - Distinct registered plugin names.
 * @returns A reusable manager rule.
 * @example
 * ```typescript
 * import { createManager, createExclusiveRule } from 'one-touch/manager'
 * import { createPan, createSwipe } from 'one-touch/recognizers'
 * const manager = createManager({ plugins: [createPan(), createSwipe()], rules: [createExclusiveRule('pan', 'swipe')] })
 * ```
 */
export function createExclusiveRule<const TName extends string>(
  ...names: CompositionRule<TName>['names']
): CompositionRule<TName> {
  return {
    mode: COMPOSITION.exclusive,
    names,
  }
}

/**
 * Select the first recognizer to emit in each session.
 * @param names - Distinct registered plugin names.
 * @returns A reusable manager rule.
 * @example
 * ```typescript
 * import { createManager, createRaceRule } from 'one-touch/manager'
 * import { createPan, createSwipe } from 'one-touch/recognizers'
 * const manager = createManager({ plugins: [createPan(), createSwipe()], rules: [createRaceRule('pan', 'swipe')] })
 * ```
 */
export function createRaceRule<const TName extends string>(
  ...names: CompositionRule<TName>['names']
): CompositionRule<TName> {
  return {
    mode: COMPOSITION.race,
    names,
  }
}

/**
 * Require recognizers to activate in the given order within a session.
 * @param names - Distinct registered plugin names.
 * @returns A reusable manager rule.
 * @example
 * ```typescript
 * import { createManager, createSequenceRule } from 'one-touch/manager'
 * import { createPan, createSwipe } from 'one-touch/recognizers'
 * const manager = createManager({ plugins: [createPan(), createSwipe()], rules: [createSequenceRule('pan', 'swipe')] })
 * ```
 */
export function createSequenceRule<const TName extends string>(
  ...names: CompositionRule<TName>['names']
): CompositionRule<TName> {
  return {
    mode: COMPOSITION.sequence,
    names,
  }
}
