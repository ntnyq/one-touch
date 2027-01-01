---
outline: 2
pageClass: api-detail
---

# Composition rules {#overview}

## createExclusiveRule() {#create-exclusive-rule}

Prefer the first successful recognizer in priority order.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  function createExclusiveRule<const TName extends string>(
    ...names: CompositionRule<TName>['names']
  ): CompositionRule<TName>
  ```

- **Parameters**

  - `names` — Distinct registered plugin names.

- **Returns**

  A reusable manager rule.

- **Example**

  ```ts
  import { createManager, createExclusiveRule } from 'one-touch/manager'
  import { createPan, createSwipe } from 'one-touch/recognizers'
  const manager = createManager({
    plugins: [createPan(), createSwipe()],
    rules: [createExclusiveRule('pan', 'swipe')],
  })
  ```

- **See also**

  [CompositionRule](./composition.md#composition-rule) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/rules.ts)

## createRaceRule() {#create-race-rule}

Select the first recognizer to emit in each session.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  function createRaceRule<const TName extends string>(
    ...names: CompositionRule<TName>['names']
  ): CompositionRule<TName>
  ```

- **Parameters**

  - `names` — Distinct registered plugin names.

- **Returns**

  A reusable manager rule.

- **Example**

  ```ts
  import { createManager, createRaceRule } from 'one-touch/manager'
  import { createPan, createSwipe } from 'one-touch/recognizers'
  const manager = createManager({
    plugins: [createPan(), createSwipe()],
    rules: [createRaceRule('pan', 'swipe')],
  })
  ```

- **See also**

  [CompositionRule](./composition.md#composition-rule) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/rules.ts)

## createSequenceRule() {#create-sequence-rule}

Require recognizers to activate in the given order within a session.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  function createSequenceRule<const TName extends string>(
    ...names: CompositionRule<TName>['names']
  ): CompositionRule<TName>
  ```

- **Parameters**

  - `names` — Distinct registered plugin names.

- **Returns**

  A reusable manager rule.

- **Example**

  ```ts
  import { createManager, createSequenceRule } from 'one-touch/manager'
  import { createPan, createSwipe } from 'one-touch/recognizers'
  const manager = createManager({
    plugins: [createPan(), createSwipe()],
    rules: [createSequenceRule('pan', 'swipe')],
  })
  ```

- **See also**

  [CompositionRule](./composition.md#composition-rule) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/rules.ts)

## createSimultaneousRule() {#create-simultaneous-rule}

Run recognizers in parallel.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  function createSimultaneousRule<const TName extends string>(
    ...names: CompositionRule<TName>['names']
  ): CompositionRule<TName>
  ```

- **Parameters**

  - `names` — Distinct registered plugin names.

- **Returns**

  A reusable manager rule.

- **Example**

  ```ts
  import { createManager, createSimultaneousRule } from 'one-touch/manager'
  import { createPan, createSwipe } from 'one-touch/recognizers'
  const manager = createManager({
    plugins: [createPan(), createSwipe()],
    rules: [createSimultaneousRule('pan', 'swipe')],
  })
  ```

- **See also**

  [CompositionRule](./composition.md#composition-rule) · [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/rules.ts)

## CompositionRule {#composition-rule}

Names refer to plugins, including plugins that own several events.

- **Import** `one-touch/manager`, `@one-touch/manager`

- **Type**

  ```ts
  interface CompositionRule<Name extends string = string> {
    readonly mode: CompositionMode
    readonly names: readonly [Name, Name, ...Name[]]
  }
  ```

- **Members**

  - `mode` Conflict resolution strategy.
  - `names` Priority or activation order, highest priority first.

- **Example**

  ```ts
  import type { CompositionRule } from 'one-touch/manager'

  const rule: CompositionRule = { mode: 'race', names: ['pan', 'longPress'] }
  ```

- **See also**

  [Package guide](../packages/manager.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)
