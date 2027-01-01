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
  return createCompositionRule(COMPOSITION.simultaneous, names)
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
  return createCompositionRule(COMPOSITION.exclusive, names)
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
  return createCompositionRule(COMPOSITION.race, names)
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
  return createCompositionRule(COMPOSITION.sequence, names)
}

/**
 * Preserve registration order and literal plugin names for each strategy.
 * @param mode - How the manager resolves competing recognizers.
 * @param names - At least two plugin names in priority or activation order.
 * @returns A rule for the selected strategy.
 */
function createCompositionRule<TName extends string>(
  mode: CompositionRule['mode'],
  names: CompositionRule<TName>['names'],
): CompositionRule<TName> {
  return {
    mode,
    names,
  }
}
