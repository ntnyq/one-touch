import { expectTypeOf, it } from 'vitest'
import type * as angularApi from '../../src/angular.ts'
import { definePlugin, event } from '../../src/plugin.ts'
import type * as nativeApi from '../../src/react-native.ts'
import type * as reactApi from '../../src/react.ts'
import { createTap } from '../../src/recognizers.ts'
import type * as solidApi from '../../src/solid.ts'
import type * as svelteApi from '../../src/svelte.ts'
import type * as vueApi from '../../src/vue.ts'

it('checks preset and explicit registrations through each adapter', () => {
  const source = definePlugin({
    name: 'source',
    defaults: {
      limit: 10,
    },
    events: {
      sample: event<{ value: number }>(),
    },
    setup() {
      return {
        extension: {
          read: (): number => 1,
        },
      }
    },
  })
  const observer = definePlugin({
    name: 'observer',
    requires: ['tap', source],
    optional: ['extra'],
    events: [],
    setup: () => ({}),
  })
  const extra = definePlugin({
    name: 'extra',
    events: [],
    setup: () => ({}),
  })

  function check(
    {
      react,
      vue,
      native,
      solid,
      angular,
      svelte,
    }: {
      react: typeof reactApi
      vue: typeof vueApi
      native: typeof nativeApi
      solid: typeof solidApi
      angular: typeof angularApi
      svelte: typeof svelteApi
    },
    node: Parameters<typeof svelteApi.gesture>[0],
  ) {
    const reactBinding = react.useGesture({
      plugins: [source, observer],
      onSample({ value }) {
        expectTypeOf(value).toEqualTypeOf<number>()
      },
    })
    const vueBinding = vue.useGesture(() => ({
      plugins: [source, observer],
    }))
    const nativeBinding = native.useNativeGesture({
      plugins: [source, observer],
    })
    const solidBinding = solid.createGesture(() => ({
      plugins: [source, observer],
    }))
    const angularBinding = angular.injectGesture(() => ({
      plugins: [source, observer],
    }))
    const action = svelte.gesture(node, {
      plugins: [source, observer],
    })

    for (const { gesture } of [
      reactBinding,
      vueBinding,
      solidBinding,
      angularBinding,
      action,
    ]) {
      gesture.disable('tap')
      gesture.enable('source')
      gesture.updateOptions({
        source: {
          limit: 1,
        },
        pan: {
          threshold: 4,
        },
      })
      // @ts-expect-error Unregistered plugin name.
      gesture.disable('extra')
      gesture.updateOptions({
        source: {
          // @ts-expect-error The local limit is numeric.
          limit: '1',
        },
      })
      gesture.subscribe('sample', payload =>
        expectTypeOf(payload.value).toEqualTypeOf<number>(),
      )
      gesture.once('tap', frame =>
        expectTypeOf(frame.center.x).toEqualTypeOf<number>(),
      )
      expectTypeOf(gesture.extensions.source?.read()).toEqualTypeOf<
        number | undefined
      >()
      // @ts-expect-error The observer has no extension.
      expectTypeOf(gesture.extensions.observer).toBeObject()
      // @ts-expect-error Unregistered event.
      gesture.once('missing', () => {})
    }

    nativeBinding.gesture.disable('source')
    nativeBinding.gesture.enable('tap')
    nativeBinding.gesture.updateOptions({
      source: {
        limit: 2,
      },
    })
    // @ts-expect-error Unregistered plugin.
    nativeBinding.gesture.enable('extra')
    nativeBinding.gesture.subscribe('sample', payload =>
      expectTypeOf(payload.value).toEqualTypeOf<number>(),
    )
    nativeBinding.gesture.once('tap', frame =>
      expectTypeOf(frame.rawEvent).toEqualTypeOf<
        nativeApi.NativeTouchEvent | undefined
      >(),
    )
    expectTypeOf(nativeBinding.gesture.extensions.source?.read()).toEqualTypeOf<
      number | undefined
    >()

    const options = {
      plugins: [source] as const,
    }

    for (const { gesture } of [
      react.usePluginGesture(options),
      vue.usePluginGesture(() => options),
      angular.injectPluginGesture(() => options),
      solid.createPluginGesture(() => options),
      svelte.pluginGesture(node, options),
    ]) {
      gesture.enable('source')
      gesture.disable('source')
      gesture.updateOptions({
        source: {
          limit: 3,
        },
      })
      // @ts-expect-error Explicit registrations exclude built-ins.
      gesture.enable('tap')
      gesture.updateOptions({
        // @ts-expect-error Only options of installed plugins can be patched.
        pan: {
          threshold: 2,
        },
      })
      gesture.once('sample', payload =>
        expectTypeOf(payload.value).toEqualTypeOf<number>(),
      )
      expectTypeOf(gesture.extensions.source?.read()).toEqualTypeOf<
        number | undefined
      >()
      // @ts-expect-error Explicit registrations exclude preset events.
      gesture.subscribe('tap', () => {})
      // @ts-expect-error Explicit registrations exclude preset extensions.
      expectTypeOf(gesture.extensions.tap).toBeObject()
      // @ts-expect-error Incorrect sample payload.
      gesture.subscribe('sample', (value: string) => value)
    }

    action.update({
      plugins: [source, observer],
    })
    action.update({
      // @ts-expect-error The update must preserve registration order.
      plugins: [observer, source],
    })
    react.useGesture({
      // @ts-expect-error Missing source.
      plugins: [observer],
    })
    // @ts-expect-error Optional provider follows the observer.
    vue.useGesture(() => ({
      plugins: [source, observer, extra],
    }))
    native.useNativeGesture({
      // @ts-expect-error Duplicate preset plugin.
      plugins: [createTap()],
    })
    // @ts-expect-error Missing source.
    solid.createGesture(() => ({
      plugins: [observer],
    }))
    // @ts-expect-error Required provider follows the observer.
    angular.injectGesture(() => ({
      plugins: [observer, source],
    }))
    svelte.gesture(node, {
      // @ts-expect-error Duplicate preset plugin.
      plugins: [createTap()],
    })
    react.usePluginGesture({
      // @ts-expect-error Explicit managers have no implicit tap.
      plugins: [source, observer],
    })
    vue.usePluginGesture({
      // @ts-expect-error Explicit managers have no implicit tap.
      plugins: [source, observer],
    })
    solid.createPluginGesture({
      // @ts-expect-error Explicit managers have no implicit tap.
      plugins: [source, observer],
    })
    angular.injectPluginGesture({
      // @ts-expect-error Explicit managers have no implicit tap.
      plugins: [source, observer],
    })
    svelte.pluginGesture(node, {
      // @ts-expect-error Explicit managers have no implicit tap.
      plugins: [source, observer],
    })
  }

  expectTypeOf(check).toBeFunction()
})
