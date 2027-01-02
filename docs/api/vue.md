---
outline: 2
pageClass: api-detail
---

# Vue {#overview}

## useGesture() {#use-gesture}

Create a gesture binding that Vue disposes when its effect scope ends.

- **Import** `one-touch/vue`, `@one-touch/vue`

- **Type**

  ```ts
  function useGesture<TRaw = unknown>(): GestureBinding<TRaw>

  function useGesture<
    TRaw = unknown,
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends NonNullable<UseGestureOptions['only']> = NonNullable<
      UseGestureOptions['only']
    >,
  >(
    options: MaybeRefOrGetter<UseGestureOptions<TRaw, TPlugins, TOnly>>,
  ): GestureBinding<TRaw, TPlugins, true, TOnly>
  ```

- **Parameters**

  Pass an options object, ref or getter. Set `options.target` to an element, template ref or getter. To bind with default settings, use `useGesture({ target: surface })`. Calling without arguments selects the default recognizers.

- **Returns**

  A `GestureBinding` with a template callback `ref`, session controls on `gesture` and component event `handlers`.

- **Details**

  Call once per surface in `setup`. When omitting `target`, pass the returned callback to `:ref`. Replacing the element detaches the previous target. Passing `null` removes the binding.

  Select built-ins with `only: ['pan', 'tap']`. Omit `only` for all nine or pass `[]` for just the appended plugins. Select `tap` for single and double taps. Array order does not change dispatch order. An equivalent set of names preserves active contacts and timers. Adding or removing a name rebuilds the manager. Use an inline array or `as const` for precise event and option types.

- **Example**

  ```vue
  <script setup lang="ts">
  import { useGesture } from 'one-touch/vue'
  import { ref, shallowRef } from 'vue'

  const count = ref(0)
  const surface = shallowRef<HTMLElement | null>(null)
  useGesture({
    target: surface,
    onTap: () => count.value++,
  })
  </script>

  <template>
    <div ref="surface">{{ count }}</div>
  </template>
  ```

- **See also**

  [UseGestureOptions](#use-gesture-options) · [vGesture](#v-gesture) · [Vue integration](../packages/vue.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/core.ts)

## UseGestureOptions {#use-gesture-options}

Configure the Vue gesture preset and its optional browser target.

- **Import** `one-touch/vue`, `@one-touch/vue`

- **Type**

  ```ts
  type UseGestureOptions<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TOnly extends NonNullable<
      import('@one-touch/bindings').UseGestureOptions['only']
    > = NonNullable<import('@one-touch/bindings').UseGestureOptions['only']>,
  > = import('@one-touch/bindings').UseGestureOptions<TRaw, TPlugins, TOnly> & {
    target?: MaybeRefOrGetter<GestureTarget | null | undefined>
  }
  ```

- **Details**

  Vue follows target changes after rendering. Replacing the element detaches its listeners. A null or undefined target detaches the current element. Omit the field to use the returned callback ref or component handlers.

- **Example**

  ```ts
  import type { UseGestureOptions } from 'one-touch/vue'
  import { shallowRef } from 'vue'

  const surface = shallowRef<HTMLElement | null>(null)
  const options: UseGestureOptions = {
    target: () => surface.value,
  }
  ```

- **See also**

  [useGesture()](#use-gesture) · [GestureTarget](./dom-types.md#gesture-target) · [Vue integration](../packages/vue.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/types.ts)

## usePluginGesture() {#use-plugin-gesture}

Install only the given recognizers for this component.

- **Import** `one-touch/vue`, `@one-touch/vue`

- **Type**

  ```ts
  function usePluginGesture<
    const TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  >(
    options: MaybeRefOrGetter<PluginGestureOptions<TPlugins, TRaw>>,
  ): GestureBinding<TRaw, TPlugins, false>
  ```

- **Parameters**

  - `options` — Stable plugins and their settings and callbacks.
  - `options.target` — Optional element, template ref or getter. The options object also accepts a ref or getter.

- **Returns**

  Component handlers, session controls and browser ref.

- **Example**

  ```ts
  import { createTap } from 'one-touch/recognizers'
  import { usePluginGesture } from 'one-touch/vue'
  const plugins = [createTap()] as const
  function useTap(surface: HTMLElement) {
    return usePluginGesture({
      target: surface,
      plugins,
      onTap: event => console.log(event.center),
    })
  }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [PluginGestureOptions](#plugin-gesture-options) · [GestureTarget](./dom-types.md#gesture-target) · [GestureBinding](./vue.md#gesture-binding) · [Package guide](../packages/vue.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/controller.ts)

## PluginGestureOptions {#plugin-gesture-options}

Configure the explicit Vue plugin tuple and its optional browser target.

- **Import** `one-touch/vue`, `@one-touch/vue`

- **Type**

  ```ts
  type PluginGestureOptions<
    TPlugins extends readonly PluginRegistration[],
    TRaw = unknown,
  > = import('@one-touch/bindings').PluginGestureOptions<TPlugins, TRaw> & {
    target?: MaybeRefOrGetter<GestureTarget | null | undefined>
  }
  ```

- **Details**

  The top-level `target` selects the element. Use `options.target` for a plugin named `target`. Vue follows target changes after rendering. Replacing the element detaches its listeners. A null or undefined target detaches the current element. Omit the field to use the returned callback ref or component handlers.

- **Example**

  ```ts
  import { createTap } from 'one-touch/recognizers'
  import type { PluginGestureOptions } from 'one-touch/vue'
  import { shallowRef } from 'vue'

  const surface = shallowRef<HTMLElement | null>(null)
  const plugins = [createTap()] as const
  const options: PluginGestureOptions<typeof plugins> = {
    plugins,
    target: () => surface.value,
  }
  ```

- **See also**

  [usePluginGesture()](#use-plugin-gesture) · [GestureTarget](./dom-types.md#gesture-target) · [Vue integration](../packages/vue.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/types.ts)

## vGesture {#v-gesture}

Bind gestures to an element with a Vue custom directive.

- **Import** `one-touch/vue`, `@one-touch/vue`

- **Type**

  ```ts
  const vGesture: ObjectDirective<
    GestureTarget,
    import('@one-touch/bindings').UseGestureOptions | undefined
  >
  ```

- **Directive value**

  Pass shared gesture settings to set callbacks and thresholds. The directive binds its own element. The named `target` field belongs to `useGesture` and `usePluginGesture`. Omit the value to use the defaults.

- **Details**

  Import `vGesture` in `<script setup>` to use `v-gesture` in the template. Elements sharing options track contacts independently. Unmounting an element stops its listeners and disposes its controller.

- **Example**

  ```vue
  <script setup lang="ts">
  import { vGesture } from 'one-touch/vue'
  import type { UseGestureOptions } from 'one-touch/vue'

  const options: UseGestureOptions = {
    onTap: frame => console.log(frame.center),
  }
  </script>

  <template>
    <div v-gesture="options">A</div>
    <div v-gesture="options">B</div>
  </template>
  ```

- **See also**

  [useGesture()](#use-gesture) · [Vue integration](../packages/vue.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/directive.ts)

## GestureBinding {#gesture-binding}

Vue session controls and a template-compatible browser ref.

- **Import** `one-touch/vue`, `@one-touch/vue`

- **Type**

  ```ts
  type GestureBinding<
    TRaw = unknown,
    TPlugins extends readonly PluginRegistration[] = readonly [],
    TPreset extends boolean = true,
    TOnly extends NonNullable<
      import('@one-touch/bindings').UseGestureOptions['only']
    > = NonNullable<import('@one-touch/bindings').UseGestureOptions['only']>,
  > = Omit<
    import('@one-touch/bindings').GestureBinding<
      TRaw,
      TPlugins,
      TPreset,
      TOnly
    >,
    'ref'
  > & {
    readonly ref: (target: TemplateTarget | GestureTarget) => void
  }
  ```

- **Example**

  ```ts
  import type { GestureBinding } from 'one-touch/vue'

  function detach(binding: GestureBinding) {
    binding.ref(null)
  }
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureTarget](./dom-types.md#gesture-target) · [Package guide](../packages/vue.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/vue/src/types.ts)
