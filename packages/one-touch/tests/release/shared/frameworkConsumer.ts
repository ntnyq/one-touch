import { createGesture } from 'one-touch'
import type { GestureFrame } from 'one-touch/core'
import { createManager, createRaceRule } from 'one-touch/manager'
import { definePlugin, event as declareEvent } from 'one-touch/plugin'
import { createCarouselPreset } from 'one-touch/presets'
import { useGesture, usePluginGesture as useReact } from 'one-touch/react'
import { createTap } from 'one-touch/recognizers'
import {
  useGesture as useVueGesture,
  usePluginGesture as useVue,
} from 'one-touch/vue'
import type {
  PluginGestureOptions as VuePluginOptions,
  UseGestureOptions as VueGestureOptions,
} from 'one-touch/vue'
import { shallowRef } from 'vue'

const plugins = [createTap()] as const

export function useTapOnly() {
  const doubleTap = {
    interval: 200,
  }
  const matching = {
    tap: {
      doubleTap,
    },
  }

  useGesture({
    doubleTap,
  }).gesture.updateOptions(matching)
  useReact({
    plugins,
    options: matching,
    onDoubleTap: frame => frame.center.x.toFixed(),
  }).gesture.updateOptions(matching)
  useVue({
    plugins,
    options: matching,
  })
    .gesture.getPluginOptions('tap')
    ?.resolved.doubleTap?.interval?.toFixed()
  useReact({
    plugins,
    options: {
      // @ts-expect-error Explicit bindings require the registered tap key.
      doubleTap,
    },
  })
  useReact({
    plugins,
    onTap(event) {
      const frame: GestureFrame = event

      // @ts-expect-error Tap has no pinch scale.
      const key: keyof typeof event = 'scale'

      return [frame, key]
    },
  })
  useVue({
    plugins,
    onTap(event) {
      const frame: GestureFrame = event

      // @ts-expect-error Tap has no pinch scale.
      const key: keyof typeof event = 'scale'

      return [frame, key]
    },
  })
  useReact({
    plugins,
    // @ts-expect-error No pinch recognizer.
    onPinch: () => {},
  })
  useVue({
    plugins,
    // @ts-expect-error No pinch recognizer.
    onPinch: () => {},
  })
  useReact({
    plugins,
    // @ts-expect-error No pan in this tuple.
    rules: [createRaceRule('tap', 'pan')],
  })
  useVue({
    plugins,
    // @ts-expect-error No pan in this tuple.
    rules: [createRaceRule('tap', 'pan')],
  })
}

const counter = definePlugin({
  name: 'counter',
  defaults: {
    initial: 1,
  },
  events: {
    increment: declareEvent<{ count: number }>(),
  },
  setup({ emit, options, debug }) {
    let count = options.initial

    return {
      extension: {
        read: () => count,
      },
      onStart() {
        debug('previous', count)
        emit('increment', {
          count: ++count,
        })
      },
    }
  },
})

const tap = createTap()

const mirror = definePlugin({
  name: 'mirror',
  requires: [counter],
  optional: [tap],
  events: [],
  setup({ getExtension, subscribe }) {
    const state = getExtension('counter')

    subscribe('increment', payload => {
      payload.count.toFixed()
      getExtension('tap')?.hasPendingTap()
      // @ts-expect-error Optional providers may be absent.
      getExtension('tap').hasPendingTap()
      // @ts-expect-error Local event fields retain their declared type.
      const text: string = payload.count

      return text
    })

    return {
      extension: {
        current: state.read,
      },
    }
  },
})

export function useCounter() {
  useReact({
    plugins: [counter],
    options: {
      counter: {
        initial: 2,
      },
    },
    onIncrement({ count }) {
      return count.toFixed()
    },
  })
  const binding = useVue({
    plugins: [counter],
    onIncrement({ count }) {
      // @ts-expect-error The local count is numeric.
      const text: string = count

      return text
    },
  })

  binding.gesture.getPluginOptions('counter')?.resolved.initial?.toFixed()
  // @ts-expect-error Explicit bindings have no preset.
  binding.gesture.getPluginOptions('tap')
  // @ts-expect-error Queries can run before installation.
  binding.gesture.getPlugins().map(plugin => plugin.name)
  binding.gesture.disable('counter')
  binding.gesture.enable('counter')
  binding.gesture.updateOptions({
    counter: {
      initial: 4,
    },
  })
  // @ts-expect-error No tap in the explicit tuple.
  binding.gesture.disable('tap')
  binding.gesture.once('increment', payload => payload.count.toFixed())
  binding.gesture.extensions.counter?.read().toFixed()
  // @ts-expect-error No tap in the explicit tuple.
  binding.gesture.subscribe('tap', () => {})
  createManager({
    plugins: [counter, mirror],
  }).destroy()
  createManager({
    // @ts-expect-error The optional provider cannot follow its consumer.
    plugins: [counter, mirror, tap],
  })
  createManager({
    // @ts-expect-error The required provider is missing.
    plugins: [mirror],
  })
  const manager = createManager({
    plugins: [counter, tap, mirror],
  })

  manager.once('increment', payload => payload.count.toFixed())
  const count: number = manager.extensions.mirror.current()

  manager.destroy()

  return count
}

export function usePresetCounter() {
  const watch = definePlugin({
    name: 'watch',
    requires: ['pan', counter],
    optional: ['tap'],
    events: [],
    setup({ getExtension, subscribe }) {
      subscribe('panEnd', frame => frame.movement.x.toFixed())
      getExtension('tap')?.hasPendingTap()

      return {
        extension: getExtension('counter'),
      }
    },
  })

  const binding = useGesture({
    plugins: [counter, watch],
    onIncrement: payload => payload.count.toFixed(),
  })

  binding.gesture.updateOptions({
    pan: {
      threshold: 8,
    },
    counter: {
      initial: 3,
    },
  })
  binding.gesture.updateOptions({
    counter: {
      // @ts-expect-error Plugin options preserve scalar types.
      initial: false,
    },
  })
  binding.gesture.subscribe('increment', payload => payload.count.toFixed())
  binding.gesture.once('tap', frame => frame.center.x.toFixed())
  binding.gesture.getPluginOptions('pan')?.resolved.velocityWindow?.toFixed()
  const threshold =
    binding.gesture.getPluginOptions('pan')?.overrides?.threshold

  if (typeof threshold === 'number') {
    threshold.toFixed()
  }

  binding.gesture.getPluginOptions('counter')?.resolved.initial?.toFixed()
  // @ts-expect-error Only registered plugin names are available.
  binding.gesture.getPluginOptions('mirror')
  // @ts-expect-error The resolved counter option is numeric.
  const invalid: string | undefined =
    binding.gesture.getPluginOptions('counter')?.resolved.initial

  binding.gesture.extensions.watch?.read().toFixed()
  // @ts-expect-error No mirror extension in the preset.
  const missing: keyof typeof binding.gesture.extensions = 'mirror'

  useGesture({
    // @ts-expect-error The default preset does not include counter.
    plugins: [watch],
  })
  createGesture({
    // @ts-expect-error The provider must come first.
    plugins: [watch, counter],
  })
  const slides = createCarouselPreset(
    {
      count: 3,
      width: 300,
      render: console.log,
    },
    {
      plugins: [counter, watch],
      options: {
        counter: {
          initial: 5,
        },
      },
    },
  )

  slides.extensions.watch.read().toFixed()
  slides.destroy()

  return [missing, invalid]
}

function setup() {
  return {
    onFrame() {},
  }
}

export function useCheckedEvents() {
  const alias = definePlugin({
    name: 'alias',
    events: {
      Increment: declareEvent<number>(),
    },
    setup,
  })
  const observer = definePlugin({
    name: 'onIncrement',
    events: [],
    setup,
  })
  const customTap = definePlugin({
    name: 'customTap',
    events: ['tap'],
    setup,
  })

  useReact({
    // @ts-expect-error The explicit tuple would generate onIncrement twice.
    plugins: [counter, alias],
  })
  useVue({
    plugins: [observer, counter],
  })
  useGesture({
    // @ts-expect-error The default preset already supplies tap.
    plugins: [customTap],
  })
  useReact({
    plugins: [customTap, counter],
    onInput: (frame: GestureFrame<string>) => frame.rawEvent?.toUpperCase(),
    onTap: frame => frame.rawEvent?.toUpperCase(),
    onIncrement: payload => payload.count.toFixed(),
  })
    .gesture.extensions.counter?.read()
    .toFixed()
}

export function checkSettingsOwnership() {
  const settings = {
    counter: {
      initial: 3,
    },
  }
  const preset = createGesture({
    plugins: [counter],
    pan: {
      threshold: 2,
    },
    options: settings,
  })

  preset.extensions.counter.read().toFixed()
  preset.updateOptions({
    pan: {
      threshold: 3,
    },
    ...settings,
  })
  preset.destroy()
  createManager({
    plugins: [counter],
    // @ts-expect-error Explicit manager overrides belong in options.
    counter: settings.counter,
  })
  useReact({
    plugins,
    // @ts-expect-error Explicit bindings require nested tap overrides.
    tap: {},
  })
  useVue({
    plugins,
    options: {
      // @ts-expect-error An override cannot register a missing plugin.
      counter: settings.counter,
    },
  })
  const duplicate = {
    plugins: [counter],
    pan: {
      threshold: 2,
    },
    options: {
      ...settings,
      pan: {
        threshold: 3,
      },
    },
  } as const

  // @ts-expect-error Built-ins have a single configuration source in the preset.
  createGesture(duplicate)
  // @ts-expect-error Preset binding maps only contain additional plugin settings.
  useGesture(duplicate)
}

export function useVueTarget() {
  const surface = shallowRef<HTMLElement | null>(null)
  const config: VueGestureOptions = {
    target: surface,
  }

  useVueGesture()
  useVueGesture(config)
  useVueGesture(() => ({
    target: () => surface.value,
    plugins: [counter],
    onIncrement: payload => payload.count.toFixed(),
  })).gesture.extensions.counter?.read()
  useVueGesture(shallowRef(config))
  // @ts-expect-error Vue preset targets must be supplied by name.
  useVueGesture({}, surface)
  useVueGesture({
    // @ts-expect-error Selector strings are not element targets.
    target: '#surface',
  })
  useGesture({
    // @ts-expect-error React preset settings do not expose the Vue target.
    target: surface,
  })
  const explicit: VuePluginOptions<typeof plugins> = {
    plugins,
    target: surface,
  }

  useVue(shallowRef(explicit))
  useVue(() => ({
    plugins: [counter],
    target: () => surface.value,
    onIncrement: payload => payload.count.toFixed(),
  })).gesture.extensions.counter?.read()
  // @ts-expect-error Vue plugin targets must be supplied by name.
  useVue(explicit, surface)
  useVue({
    plugins,
    // @ts-expect-error Selector strings are not element targets.
    target: '#surface',
  })
  useReact({
    plugins,
    // @ts-expect-error The named target is specific to Vue.
    target: surface,
  })
}

export function useSelectedPreset() {
  const react = useGesture({
    only: ['pan'],
    onPan: frame => frame.movement.x.toFixed(),
  })
  const vue = useVueGesture(() => ({
    only: ['tap'] as const,
    onTap: frame => frame.center.x.toFixed(),
  }))

  react.gesture.subscribe('panEnd', frame => frame.movement.x.toFixed())
  vue.gesture.subscribe('doubleTap', frame => frame.center.x.toFixed())
  // @ts-expect-error React only selected pan.
  react.gesture.subscribe('tap', () => {})

  vue.gesture.updateOptions({
    // @ts-expect-error Vue only selected tap.
    pan: {
      threshold: 8,
    },
  })

  useGesture({
    only: ['pan'],
    // @ts-expect-error React did not select tap.
    onTap: () => {},
  })

  useVueGesture({
    only: ['tap'],
    // @ts-expect-error Vue did not select pan.
    pan: {
      threshold: 8,
    },
  })
}
