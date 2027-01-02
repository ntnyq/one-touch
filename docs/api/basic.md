---
outline: 2
pageClass: api-detail
---

# Basic gestures {#overview}

## createGesture() {#create-gesture}

Create a gesture manager with the built-in recognizers for one interaction surface.

- **Import** `one-touch`

- **Type**

  ```ts
  function createGesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options: GestureOptions<TRaw, TPlugins, TOnly> & { plugins: TPlugins },
  ): GestureManager<PresetPlugins<TPlugins, TOnly>, TRaw>
  function createGesture<
    TRaw = unknown,
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options?: GestureOptions<TRaw, readonly [], TOnly>,
  ): GestureManager<PresetPlugins<readonly [], TOnly>, TRaw>
  ```

- **Parameters**

  Use `options` for thresholds and callbacks, `mapPoint` to transform coordinates and `plugins` to append recognizers.

  Set `pointerCancel: 'contact'` at the top level and `resumeAfterMultiTouch: true` under `pan`. [Contact cancellation and continuous dragging](../guide/api.md#contact-cancellation)

- **Returns**

  The manager accepts snapshots through `feed()` and event subscriptions through `subscribe()`. Call `destroy()` when the surface is removed.

- **Details**

  The root entry exports `createBasicGesture` from `one-touch/recognizers` as `createGesture`. Built-in recognizers process input before additional plugins. For contact tracking alone, use [createSession() from one-touch/core](./core.md#create-session).

  Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order.

- **Example**

  ```ts
  import { createGesture, INPUT_TYPE } from 'one-touch'

  const gesture = createGesture({
    only: ['tap'],
    onTap: frame => console.log(frame.center),
  })
  const point = { id: 1, x: 24, y: 36 }
  gesture.feed({
    type: INPUT_TYPE.start,
    timeStamp: 0,
    points: [point],
    changedPoints: [point],
  })
  gesture.feed({
    type: INPUT_TYPE.end,
    timeStamp: 80,
    points: [],
    changedPoints: [point],
  })
  gesture.destroy()
  ```

- **See also**

  [createManager()](./manager.md#create-manager) · [GestureFrame](./core.md#gesture-frame) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/core.ts)

## createBasicGesture() {#create-basic-gesture}

Append user plugins to the built-in preset in declaration order. The root entry exports this function as `createGesture`.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  function createBasicGesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options: GestureOptions<TRaw, TPlugins, TOnly> & { plugins: TPlugins },
  ): GestureManager<PresetPlugins<TPlugins, TOnly>, TRaw>
  function createBasicGesture<
    TRaw = unknown,
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options?: GestureOptions<TRaw, readonly [], TOnly>,
  ): GestureManager<PresetPlugins<readonly [], TOnly>, TRaw>
  ```

- **Parameters**

  - `options` — Built-in thresholds, additional plugins and typed callbacks.

- **Returns**

  A manager exposing events and extensions from the complete tuple.

  Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order.

- **Example**

  ```ts
  import { INPUT_TYPE } from 'one-touch/core'
  import { definePlugin } from 'one-touch/plugin'
  import { createBasicGesture } from 'one-touch/recognizers'
  const trace = definePlugin({
    name: 'trace',
    events: [],
    setup: () => ({ onFrame: console.log }),
  })
  const gesture = createBasicGesture({
    plugins: [trace],
    onTap: frame => console.log(frame.center),
  })
  const point = { id: 0, x: 3, y: 4 }
  gesture.feed({
    type: INPUT_TYPE.start,
    points: [point],
    changedPoints: [point],
    timeStamp: 0,
  })
  gesture.feed({
    type: INPUT_TYPE.end,
    points: [],
    changedPoints: [point],
    timeStamp: 80,
  })
  gesture.destroy()
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureOptions](./basic.md#gesture-options) · [GestureManager](./manager.md#gesture-manager) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/core.ts)

## createDefaultPlugins() {#create-default-plugins}

Create a reusable tuple in preset dispatch order.

- **Import** `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  type PresetSelection = readonly (
    | 'tap'
    | 'longPress'
    | 'pan'
    | 'swipe'
    | 'pinch'
    | 'rotate'
    | 'twoFingerPan'
    | 'transform'
    | 'multiTouch'
  )[]

  function createDefaultPlugins<
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options: PresetOptions<TOnly> & {
      plugins: CheckedPlugins<
        TPlugins,
        PresetPlugins<readonly [], NoInfer<TOnly>>
      >
    },
  ): PresetPlugins<TPlugins, TOnly>
  function createDefaultPlugins<
    const TOnly extends PresetSelection = PresetSelection,
  >(
    options?: PresetOptions<TOnly> & { plugins?: readonly [] },
  ): PresetPlugins<readonly [], TOnly>
  ```

- **Parameters**

  - `options` — Thresholds and ordered plugins appended after the built-ins.

- **Returns**

  A reusable plugin tuple. TypeScript checks extra registrations for event and callback conflicts with the built-ins.

  Default dispatch order is `tap`, `longPress`, `pan`, `swipe`, `pinch`, `rotate`, `twoFingerPan`, `transform`, `multiTouch`. Pass `only` to select a subset or `[]` to skip all built-ins. Additional `plugins` always follow in declaration order. Duplicate or unknown names, non-array values and settings for excluded recognizers throw. The `tap` recognizer emits `singleTap` and `doubleTap`. Select `tap` and use the top-level `doubleTap` option to configure pair matching.

- **Example**

  ```ts
  import { createDefaultPlugins } from 'one-touch/recognizers'
  const plugins = createDefaultPlugins({ only: ['pan'], pan: { threshold: 5 } })
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [BuiltinOptions](./plugin-options.md#builtin-options) · [CheckedPlugins](./registrations.md#checked-plugins) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/core.ts)

## GestureOptions {#gesture-options}

Preserve top-level thresholds and derive callbacks, overrides and rules from the complete preset. A nonempty extension tuple requires actual registration.

- **Import** `one-touch`, `one-touch/recognizers`, `@one-touch/recognizers`

- **Type**

  ```ts
  type GestureOptions<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TOnly extends PresetSelection = readonly [...PresetSelection],
  > = PresetOptions<TOnly>
    & Omit<
      ManagerOptions<PresetPlugins<TPlugins, NoInfer<TOnly>>, TRaw>,
      'plugins' | 'options'
    > & {
      options?: ManagerOptions<NoInfer<TPlugins>, TRaw>['options'] & {
        [Name in Exclude<keyof BuiltinOptions, 'doubleTap'>]?: never
      }
    } & (TPlugins extends readonly []
      ? {
          plugins?: TPlugins
        }
      : {
          plugins: CheckedPlugins<
            TPlugins,
            PresetPlugins<readonly [], NoInfer<TOnly>>
          >
        })
  ```

- **Details**

  The [preset options](#create-default-plugins) reject nested `tap.doubleTap` even when supplied through a variable. The preset translates its top-level `doubleTap` shortcut into tap factory settings. Use `updateOptions({ tap: { doubleTap: { interval: 200 } } })` for updates. Only an additional plugin named `doubleTap` can use `options.doubleTap`.

  The tuple determines callbacks, option overrides and composition rules. Event and callback name checks include the preset plugins.

  The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

  Inline arrays and `as const` tuples narrow callbacks, subscriptions, composition rules, options and extensions. Dynamic arrays use their element type, with actual names checked at runtime. When specifying a native event type explicitly, use `GestureOptions<MyEvent, readonly [], readonly ['tap']>` to retain the selection.

- **Example**

  ```ts
  import type { GestureOptions } from 'one-touch'

  const options: GestureOptions = {
    pan: { threshold: 6 },
    onPan: event => console.log(event.movement),
  }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [BuiltinOptions](./plugin-options.md#builtin-options) · [ManagerOptions](./manager.md#manager-options) · [CheckedPlugins](./registrations.md#checked-plugins) · [Package guide](../packages/recognizers.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/recognizers/src/types.ts)
