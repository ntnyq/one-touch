---
outline: 2
pageClass: api-detail
---

# Shared bindings {#overview}

## createBinding() {#create-binding}

Defer plugin setup until the component commits, including Strict Mode remounts.

- **Import** `@one-touch/bindings`

- **Type**

  ```ts
  function createBinding<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TOnly extends PresetSelection = PresetSelection,
  >(): BindingController<
    TRaw,
    | Record<string, never>
    | UseGestureOptions<TRaw, readonly [], TOnly>
    | UseGestureOptions<TRaw, TPlugins, TOnly>,
    TPlugins,
    true,
    TOnly
  >
  ```

- **Returns**

  Stable public controls and lifecycle operations for one surface. If validation, option resolution, plugin setup or browser attachment fails during a rebuild, `update(options)` rethrows the original error. The previous manager and pending timers stay active. Call `update` again to retry.

  Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers, including when switching between an omitted `only` and all nine names. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

- **Example**

  ```ts
  import { createBinding } from '@one-touch/bindings'
  const controller = createBinding()
  controller.update({ onTap: frame => console.log(frame.center) })
  controller.binding.ref(document.body)
  controller.dispose()
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [UseGestureOptions](./bindings.md#use-gesture-options) · [Package guide](../packages/bindings.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/bindings/src/core.ts)

## createPluginBinding() {#create-plugin-binding}

Bind exactly the supplied recognizers. No preset is installed.

- **Import** `@one-touch/bindings`

- **Type**

  ```ts
  function createPluginBinding<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(): BindingController<
    TRaw,
    PluginGestureOptions<TPlugins, TRaw>,
    TPlugins,
    false
  >
  ```

- **Returns**

  A controller that can be disposed and installed again. `update(options)` replaces the manager only after the new plugins install successfully. Failure preserves the previous extensions and subscriptions. A successful retry restores active subscriptions and pending `once` listeners.

- **Example**

  ```ts
  import { createPluginBinding } from '@one-touch/bindings'
  import { createTap } from '@one-touch/recognizers'
  const tap = createTap()
  const controller = createPluginBinding<readonly [typeof tap]>()
  controller.update({
    plugins: [tap],
    onTap: event => console.log(event.center),
  })
  controller.dispose()
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [PluginGestureOptions](./bindings.md#plugin-gesture-options) · [Package guide](../packages/bindings.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/bindings/src/controller.ts)

## UseGestureOptions {#use-gesture-options}

Configure preset recognizers, optional plugins and browser scrolling. Event and callback name checks include the preset recognizers.

- **Import** `@one-touch/bindings`, `one-touch/react`, `one-touch/solid`, `one-touch/svelte`, `one-touch/angular`, `@one-touch/react`, `@one-touch/solid`, `@one-touch/svelte`, `@one-touch/angular`

- **Type**

  ```ts
  type UseGestureOptions<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TOnly extends PresetSelection = PresetSelection,
  > = GestureOptions<TRaw, TPlugins, TOnly> & BindGestureOptions
  ```

- **Details**

  The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.

- **Example**

  ```ts
  import type { UseGestureOptions } from '@one-touch/bindings'

  const options: UseGestureOptions = {
    onTap: frame => console.log(frame.center),
  }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [BindGestureOptions](./dom-types.md#bind-gesture-options) · [Package guide](../packages/bindings.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/bindings/src/types.ts)

## PluginGestureOptions {#plugin-gesture-options}

Infer options and check event and callback names using only the supplied plugin tuple.

- **Import** `@one-touch/bindings`, `one-touch/react`, `one-touch/solid`, `one-touch/svelte`, `one-touch/angular`, `@one-touch/react`, `@one-touch/solid`, `@one-touch/svelte`, `@one-touch/angular`

- **Type**

  ```ts
  type PluginGestureOptions<
    TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  > = ManagerOptions<TPlugins, TRaw> & BindGestureOptions
  ```

- **Details**

  With an explicit `createTap()` registration, set matching limits in `options.tap.doubleTap`. Built-in presets keep the top-level `doubleTap` shortcut. Both accept `updateOptions({ tap: { doubleTap: { distance: 16 } } })` to change the distance while preserving the interval.

  Explicit bindings read plugin settings from `options[name]`. Browser policies stay at the top level. For example, `buttons: 1` filters pointer input while `options.buttons` configures a plugin named `buttons`. Equivalent settings and callback changes preserve active gestures.

- **Example**

  ```ts
  import type { PluginGestureOptions } from '@one-touch/bindings'

  const options: PluginGestureOptions<readonly []> = { plugins: [] }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [ManagerOptions](./manager.md#manager-options) · [BindGestureOptions](./dom-types.md#bind-gesture-options) · [Package guide](../packages/bindings.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/bindings/src/types.ts)

## GestureBinding {#gesture-binding}

Stable references for one component instance across updates.

- **Import** `@one-touch/bindings`, `one-touch/react`, `one-touch/solid`, `one-touch/angular`, `@one-touch/react`, `@one-touch/solid`, `@one-touch/angular`

- **Type**

  ```ts
  interface GestureBinding<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TPreset extends boolean = true,
    TOnly extends PresetSelection = PresetSelection,
  > {
    readonly gesture: Omit<GestureInstance<TRaw>, 'enable' | 'disable'>
      & Pick<
        GestureManager<BindingPlugins<TPlugins, TPreset, TOnly>, TRaw>,
        'subscribe' | 'once' | 'enable' | 'disable' | 'updateOptions'
      >
      & PluginInspection<
        BindingPlugins<TPlugins, TPreset, TOnly>[number],
        undefined
      > & {
        readonly extensions: Partial<
          GestureManager<
            BindingPlugins<TPlugins, TPreset, TOnly>,
            TRaw
          >['extensions']
        >
      }
    readonly handlers: ReturnType<typeof createTouchHandlers<TRaw>>
    readonly ref: (element: GestureTarget | null) => void
  }
  ```

  `gesture.getPlugins()`, `gesture.getDependencyGraph()` and `gesture.getPluginOptions(name)` implement [PluginInspection](./registrations.md#plugin-inspection). Each reads the current manager and returns `undefined` before mount and after disposal.

- **Members**

  - `gesture` Session controls and manual input. Enablement follows manager replacements. Option patches target the current installation only. The framework owns cleanup.
  - `handlers` Bind these callbacks to a mini program component.
  - `ref` Browser callback ref. Pass null to detach the current element.

- **Example**

  ```ts
  import type { GestureBinding } from '@one-touch/bindings'

  function cancel(binding: GestureBinding) {
    binding.gesture.cancel()
  }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [GestureTarget](./dom-types.md#gesture-target) · [Package guide](../packages/bindings.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/bindings/src/types.ts)
