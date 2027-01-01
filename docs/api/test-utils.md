---
outline: 2
pageClass: api-detail
---

# Test drivers {#overview}

## createGestureDriver() {#create-gesture-driver}

Own a fresh gesture session and synchronously feed normalized frames.

- **Import** `@one-touch/test-utils`

- **Type**

  ```ts
  function createGestureDriver<G extends GestureInstance>(
    create: (clock: TestClock) => G,
  ): SyncDriver & {
    gesture: G
  }
  ```

- **Parameters**

  - `create` — Factory forwarding the supplied clock to the gesture.

- **Returns**

  The concrete gesture and its input controls.

- **Example**

  ```ts
  import { createGestureDriver } from '@one-touch/test-utils'
  import { createGesture } from 'one-touch'
  const driver = createGestureDriver(clock =>
    createGesture({ clock, onTap: console.log }),
  )
  driver.tap()
  driver.destroy()
  ```

- **See also**

  [TestClock](./test-utils.md#test-clock) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/driver.ts)

## createInput() {#create-input}

Copy contact snapshots without validating session transitions.

- **Import** `@one-touch/test-utils`

- **Type**

  ```ts
  function createInput<TRaw = unknown>(
    type: InputType,
    options?: Partial<Omit<GestureInput<TRaw>, 'type'>>,
  ): GestureInput<TRaw>
  ```

- **Parameters**

  - `type` — Input phase.
  - `options` — Changed contacts default to the active list, time to zero.

- **Returns**

  An independent frame retaining raw event identity.

- **Example**

  ```ts
  import { createInput } from '@one-touch/test-utils'
  createInput('start', { points: [{ id: 1, x: 0, y: 0 }] }).timeStamp // 0
  ```

- **See also**

  [InputType](./core.md#input-type-union) · [GestureInput](./core.md#gesture-input) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/input.ts)

## createPluginTester() {#create-plugin-tester}

Install one plugin or an ordered tuple with a logical clock and observe declared events.

- **Import** `@one-touch/test-utils`

- **Type**

  ```ts
  function createPluginTester<
    const TPlugins extends readonly PluginRegistration[],
  >(
    plugins: CheckedPlugins<TPlugins>,
    options?: PluginSettings<NoInfer<TPlugins>>,
  ): PluginTester<TPlugins>
  function createPluginTester<const P extends PluginRegistration>(
    plugin: P
      & (readonly [P] extends CheckedPlugins<readonly [P]> ? unknown : never),
    options?: PluginSettings<NoInfer<readonly [P]>>,
  ): PluginTester<readonly [P]>
  function createPluginTester<
    const TPlugins extends readonly PluginRegistration[],
  >(config: TesterConfig<TPlugins>): PluginTester<TPlugins>

  interface TesterConfig<TPlugins extends readonly PluginRegistration[]> {
    readonly plugins: CheckedPlugins<TPlugins>
    readonly options?: PluginSettings<NoInfer<TPlugins>>
    readonly rules?: readonly CompositionRule<
      NoInfer<TPlugins[number]['name']>
    >[]
    readonly recordEvents?: readonly NoInfer<
      TPlugins[number]['events'][number]
    >[]
  }
  ```

- **Parameters**

  - `plugin` or `plugins` — The shortcuts take one descriptor or an ordered tuple. The optional second argument accepts only settings keyed by plugin name. Both shortcuts record all events.
  - `config.plugins` — The object form requires an ordered array, even for one plugin. All forms check dependencies, event names and generated callbacks, including the reserved `onInput`.
  - `config.options` — Initial overrides keyed by plugin name, including `tap.doubleTap` for matching limits.
  - `config.rules` — Composition rules for the registered recognizers.
  - `config.recordEvents` — A read-only list of declared event names. Omit to record all events. Pass `[]` to disable automatic subscriptions. Duplicate names subscribe once. Unknown names fail before setup.

  Arrays take precedence as plugin tuples. The object form takes one argument and allows an extra `setup` field. An object with both descriptor fields (`protocol`, a string `name` and a callable `setup`) and `plugins` fails before installation. Both shortcuts accept at most two arguments.

  All three forms read only own settings keyed by installed plugin names. The named form ignores inherited `options`, `rules` and `recordEvents`. Extra fields such as `onLongPress`, `onInput` and `mapPoint` on a settings variable are ignored. The driver supplies the logical clock and collects traces. For a plugin named `rules`, use `rules` in the shortcut settings or `options.rules` in the object form. Only the object form’s top-level `rules` sets composition rules.

- **Returns**

  A driver with typed assertions, live manager extensions and event and trace histories. Use `press(point)` to send a `start` frame and `release(id)` to send an `end` frame. Both methods default to contact ID `1` and accept arrays for simultaneous changes.

- **Example**

  ```ts
  import { createPluginTester } from '@one-touch/test-utils'
  import { createRaceRule } from 'one-touch/manager'
  import { createLongPress, createPan } from 'one-touch/recognizers'

  const tester = createPluginTester({
    plugins: [createPan(), createLongPress()],
    options: { pan: { threshold: 8 }, longPress: { delay: 300 } },
    rules: [createRaceRule('pan', 'longPress')],
    recordEvents: ['longPress'],
  })
  tester.press({ x: 5, y: 10 })
  tester.advance(300)
  tester.release()
  tester.assertEvents(['longPress'])
  tester.destroy()
  ```

- **See also**

  [Selective subscriptions](../packages/test-utils.md#record-events) · [PluginRegistration](./registrations.md#plugin-registration) · [CheckedPlugins](./registrations.md#checked-plugins) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/plugin.ts)

## createTestClock() {#create-test-clock}

Create an isolated, synchronous clock without replacing host timers.

- **Import** `@one-touch/test-utils`

- **Type**

  ```ts
  function createTestClock(): TestClock
  ```

- **Returns**

  A manager-compatible test clock.

- **Example**

  ```ts
  import { createTestClock } from '@one-touch/test-utils'
  const clock = createTestClock()
  clock.advance(50)
  clock.getTime() // 50
  ```

- **See also**

  [TestClock](./test-utils.md#test-clock) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/clock.ts)

## TestClock {#test-clock}

Isolated scheduler starting at zero milliseconds.

- **Import** `@one-touch/test-utils`

- **Type**

  ```ts
  interface TestClock extends GestureClock {
    advance(ms: number): void
    getPendingCount(): number
    clear(): void
  }
  ```

- **Members**

  - `advance` Run due tasks in registration order for equal deadlines.
  - `getPendingCount` Count outstanding tasks.
  - `clear` Cancel pending tasks without changing the time.

- **Example**

  ```ts
  import type { TestClock } from '@one-touch/test-utils'

  function flush(clock: TestClock) {
    clock.advance(300)
    return clock.getPendingCount()
  }
  ```

- **See also**

  [GestureClock](./manager.md#gesture-clock) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/types.ts)

## DriverPoint {#driver-point}

Omitted identifiers default to one and coordinates to zero.

- **Import** `@one-touch/test-utils`

- **Type**

  ```ts
  type DriverPoint = Partial<TouchPoint>
  ```

- **Example**

  ```ts
  import type { DriverPoint } from '@one-touch/test-utils'

  const start: DriverPoint = { x: 10, y: 20 }
  ```

- **See also**

  [TouchPoint](./core.md#touch-point) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/types.ts)

## DragOptions {#drag-options}

Linear motion of one contact.

- **Import** `@one-touch/test-utils`

- **Type**

  ```ts
  interface DragOptions {
    from: Point
    to: Point
    id?: number
    duration?: number
    steps?: number
  }
  ```

- **Members**

  - `from` Starting position in pixels.
  - `to` Final position in pixels.
  - `id` Contact identifier.
  - `duration` Total elapsed milliseconds.
  - `steps` Positive integer number of moves.

- **Example**

  ```ts
  import type { DragOptions } from '@one-touch/test-utils'

  const drag: DragOptions = {
    from: { x: 0, y: 0 },
    to: { x: 80, y: 0 },
    steps: 8,
  }
  ```

- **See also**

  [Point](./math-geometry.md#point) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/types.ts)

## TapOptions {#tap-options}

One press followed by release.

- **Import** `@one-touch/test-utils`

- **Type**

  ```ts
  interface TapOptions extends DriverPoint {
    duration?: number
  }
  ```

- **Members**

  - `duration` Hold time in milliseconds.

- **Example**

  ```ts
  import type { TapOptions } from '@one-touch/test-utils'

  const tap: TapOptions = { x: 20, y: 10, duration: 80 }
  ```

- **See also**

  [DriverPoint](./test-utils.md#driver-point) · [Package guide](../packages/test-utils.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/test-utils/src/types.ts)
