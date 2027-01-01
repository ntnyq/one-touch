# Constants

## Module constants

- Place private implementation constants immediately after the last import and before types, functions and classes. In files without imports, place them at the top.
- Name limits, scheduling intervals, behavior thresholds, numeric tolerances and conversion factors in `UPPER_SNAKE_CASE`, even when used once. Include units where ambiguous, as in `MAX_FRAME_DELTA_MS`.
- Add multiline JSDoc directly above each constant. Explain what the value controls, its units and the reason for the chosen value when known. Keep validation limits independent of configurable defaults that happen to match.
- Keep ordinary initial values and self-explanatory arithmetic inline, such as dividing by two to find a midpoint or squaring a distance.

## String constants

- Give domain states, modes, commands, protocol identifiers and sentinel values descriptive names. Reuse existing constants when they represent the same concept. Keep unrelated protocols separate even if they use the same spelling.
- Name repeated selectors, protocol methods and symbol registry keys. Document which component or protocol owns the value. Preserve registered symbol keys across independently packaged adapters.
- Use explicit mappings for repeated native event names and handler names. Resolve values before passing them to a serialized browser callback, or pass them as arguments.
- Keep one-off native event names, language keywords, compiler directives, error messages and ordinary property checks inline. Tests may use literal expectations to verify the external contract independently.

## Shared values and defaults

- Define shared domain values and finite sets used at runtime in the owning package's `src/constants.ts`. Create the file when needed. Keep implementation details used by one module beside that implementation.
- Use an uppercase snake case name for each set and camelCase member names. Preserve the existing wire values. Use `as const` to retain literal types and mark members readonly in TypeScript.
- For finite sets of domain values, derive the union from the object's values in `src/types.ts` using a type-only import. Use the keys only when the API accepts keys.
- Reference members in comparisons, assignments, and function calls. Use `Object.values` when iterating the full set. Keep an explicit mapping when platform events differ from domain values.
- Keep constants private by default. Import package-local constants directly from their module. Use named exports in the owning package's `src/index.ts` only for constants consumed by another workspace package or by the public API.
- Import cross-package constants by workspace package name. In `packages/one-touch`, explicitly select public exports when a workspace entry also exposes internal constants or helper types. Avoid wildcard re-exports of constants. Test the published entry points for accidental exports.
- Group configurable defaults in the owning package's `src/constants.ts` by feature and option name, even when one module consumes them. For example, use `GESTURE_DEFAULTS.pan.threshold`. Document units, check the shape against the option types with `satisfies`, and preserve explicit overrides such as `0` and `false`. Keep independent settings separate when their values happen to match.

For example, `@one-touch/core` owns the input phases.

```ts
// src/constants.ts
export const INPUT_TYPE = {
  start: 'start',
  move: 'move',
  end: 'end',
  cancel: 'cancel',
} as const
```

```ts
// src/types.ts
import type { INPUT_TYPE } from './constants.ts'

export type InputType = (typeof INPUT_TYPE)[keyof typeof INPUT_TYPE]
```

Use `input.type !== INPUT_TYPE.start` in the session guard and `forward(INPUT_TYPE.start)` in the mini program adapter.
