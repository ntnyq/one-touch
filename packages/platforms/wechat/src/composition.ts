import {
  createExclusiveRule,
  createRaceRule,
  createSimultaneousRule,
} from '@one-touch/manager'
import type { CompositionRule } from '@one-touch/manager'
import {
  createLongPress,
  createPan,
  createPinch,
  createRotate,
  createSwipe,
  createTap,
} from '@one-touch/recognizers'
import { COMPOSITION } from './constants.ts'

/**
 * Native plugin variants keep callback inference independent of the consumer's module layout.
 */
type Recognizer = ReturnType<
  | typeof createTap
  | typeof createLongPress
  | typeof createSwipe
  | typeof createPan
  | typeof createPinch
  | typeof createRotate
>

/**
 * The tap recognizer owns both the single and double tap confirmation window.
 * Preserve caller order for exclusive rules and same-frame races.
 * @param gestures - Requested names, defaulting to tap, long press and swipe when none match.
 * @param mode - Optional race, exclusive or simultaneous composition policy.
 * @returns Unique recognizers in caller order and the applicable composition rule.
 */
export function selectRecognizers(
  gestures: readonly string[] = [],
  mode?: string,
): { plugins: Recognizer[]; rules: CompositionRule<Recognizer['name']>[] } {
  const defaults = [createTap(), createLongPress(), createSwipe()]
  const available = [...defaults, createPan(), createPinch(), createRotate()]
  const plugins = new Set<(typeof available)[number]>()

  for (const name of gestures) {
    const plugin = available.find(
      item =>
        item.name === name || (item.name === 'tap' && name === 'doubleTap'),
    )

    if (plugin) {
      plugins.add(plugin)
    }
  }

  const selected = plugins.size ? [...plugins] : defaults
  const [first, second, ...rest] = selected.map(plugin => plugin.name)
  const rules = []

  if (first && second) {
    if (mode === COMPOSITION.race) {
      rules.push(createRaceRule(first, second, ...rest))
    } else if (mode === COMPOSITION.exclusive) {
      rules.push(createExclusiveRule(first, second, ...rest))
    } else if (mode === COMPOSITION.simultaneous) {
      rules.push(createSimultaneousRule(first, second, ...rest))
    }
  }

  return {
    plugins: selected,
    rules,
  }
}
