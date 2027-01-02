import { expect, expectTypeOf, it, vi } from 'vitest'
import { createGesture } from '../../src/index.ts'
import { createManager } from '../../src/manager.ts'
import { definePlugin, event } from '../../src/plugin.ts'
import {
  createCanvasPreset,
  createCarouselPreset,
  createDragSortPreset,
} from '../../src/presets.ts'
import {
  createDefaultPlugins,
  createPan,
  createTap,
} from '../../src/recognizers.ts'

const provider = definePlugin({
  name: 'provider',
  events: {
    sample: event<{ value: number }>(),
  },
  setup() {
    return {
      extension: {
        read: () => 42,
      },
    }
  },
})
const observer = definePlugin({
  name: 'observer',
  requires: ['pan', provider],
  optional: ['tap'],
  events: [],
  setup({ getExtension, subscribe }) {
    subscribe('panEnd', frame =>
      expectTypeOf(frame.movement.x).toEqualTypeOf<number>(),
    )
    subscribe('doubleTap', frame =>
      expectTypeOf(frame.center.x).toEqualTypeOf<number>(),
    )

    return {
      extension: {
        read: getExtension('provider').read,
        tap: getExtension('tap'),
      },
    }
  },
})
const slides = {
  count: 2,
  width: 100,
  render: vi.fn<() => void>(),
}

it('checks extra plugins after the default tuple and preserves their extensions', () => {
  const direct = createGesture({
    plugins: [provider, observer],
    onSample({ value }) {
      expectTypeOf(value).toEqualTypeOf<number>()
    },
  })
  const plugins = createDefaultPlugins({
    plugins: [provider, observer],
  })
  const manual = createManager({
    plugins,
  })

  for (const manager of [direct, manual]) {
    expect(manager.extensions.observer.read()).toBe(42)
    expect(manager.extensions.observer.tap).toBe(manager.extensions.tap)
    manager.destroy()
  }
})

it('uses the actual scene recognizer as the first provider', () => {
  const carousel = createCarouselPreset(slides, {
    plugins: [provider, observer],
  })

  expect(carousel.extensions.observer.tap).toBeUndefined()
  expect(carousel.extensions.observer.read()).toBe(42)
  carousel.subscribe('sample', payload =>
    expectTypeOf(payload.value).toEqualTypeOf<number>(),
  )
  carousel.destroy()

  const sort = createDragSortPreset(
    {
      count: 2,
      rowHeight: 40,
      preview: vi.fn<() => void>(),
      commit: vi.fn<() => void>(),
    },
    {
      plugins: [
        definePlugin({
          name: 'sortObserver',
          requires: ['longPressPan'],
          events: [],
          setup() {
            return {
              onFrame: vi.fn<() => void>(),
            }
          },
        }),
      ],
    },
  )

  sort.refresh()
  sort.destroy()
})

it('validates widened lists and object identity at installation', () => {
  const reversed = [observer, provider]
  const foreign = definePlugin({
    name: 'foreign',
    requires: [createTap()],
    events: [],
    setup() {
      return {
        onFrame: vi.fn<() => void>(),
      }
    },
  })

  expect(() =>
    createGesture({
      plugins: reversed,
    }),
  ).toThrow('Install provider before observer')
  expect(() =>
    createCarouselPreset(slides, {
      plugins: reversed,
    }),
  ).toThrow('Install provider before observer')
  expect(() =>
    createGesture({
      plugins: [foreign],
    }),
  ).toThrow('Mismatched dependency')
})

it('rejects invalid literal registrations at public entry points', () => {
  const tap = createTap()

  function invalid() {
    // @ts-expect-error A declared plugin tuple must be installed.
    createCarouselPreset<readonly [typeof provider]>(slides)
    createGesture({
      // @ts-expect-error The preset does not provide provider.
      plugins: [observer],
    })
    createDefaultPlugins({
      // @ts-expect-error The required provider comes too late.
      plugins: [observer, provider],
    })
    createDefaultPlugins({
      // @ts-expect-error The default tuple already includes tap.
      plugins: [tap],
    })
    // @ts-expect-error Canvas owns transform, without pan.
    createCanvasPreset(vi.fn<() => void>(), {
      plugins: [provider, observer],
    })
    // @ts-expect-error The carousel already owns pan.
    createCarouselPreset(slides, {
      plugins: [createPan()],
    })
    // @ts-expect-error Optional tap must precede its consumer when installed.
    createCarouselPreset(slides, {
      plugins: [provider, observer, createTap()],
    })
  }

  expectTypeOf(invalid).toBeFunction()
})

it('composes the selected tuple in preset order and preserves custom providers', () => {
  const plugins = createDefaultPlugins({
    only: ['transform', 'pan', 'tap'],
    plugins: [provider, observer],
  })

  expect(plugins.map(plugin => plugin.name)).toStrictEqual([
    'tap',
    'pan',
    'transform',
    'provider',
    'observer',
  ])
  expect(plugins[3]).toBe(provider)
  expect(plugins[4]).toBe(observer)
  const gesture = createGesture({
    only: ['pan'],
    plugins: [provider, observer],
    onSample: payload => expectTypeOf(payload.value).toEqualTypeOf<number>(),
  })

  expect(gesture.getDependencyGraph().nodes).toStrictEqual([
    'pan',
    'provider',
    'observer',
  ])
  expect(gesture.extensions.observer.read()).toBe(42)
  expect(gesture.extensions.observer.tap).toBeUndefined()
  gesture.destroy()
})

it('allows an empty preset and appends explicitly configured plugins', () => {
  expect(
    createDefaultPlugins({
      only: [],
    }),
  ).toStrictEqual([])
  const gesture = createGesture({
    only: [],
    plugins: [provider],
  })

  expect(gesture.getDependencyGraph().nodes).toStrictEqual(['provider'])
  expect(gesture.extensions.provider.read()).toBe(42)
  gesture.destroy()
})

it.each([
  [
    {
      only: 'tap',
    },
    'array',
  ],
  [
    {
      only: null,
    },
    'array',
  ],
  [
    {
      only: ['tap', 'tap'],
    },
    'Duplicate',
  ],
  [
    {
      only: ['unknown'],
    },
    'Unknown',
  ],
  [
    {
      only: ['doubleTap'],
    },
    'Unknown',
  ],
  [
    {
      only: ['tap'],
      pan: {
        threshold: 0,
      },
    },
    'Unselected',
  ],
  [
    {
      only: ['pan'],
      doubleTap: {
        interval: 0,
      },
    },
    'requires tap',
  ],
  [
    {
      only: ['tap'],
      options: {
        pan: {},
      },
    },
    'preset shortcuts',
  ],
] as const)('rejects invalid runtime selection %j', (options, message) => {
  for (const create of [createGesture, createDefaultPlugins]) {
    expect(() => {
      Reflect.apply(create, undefined, [options])
    }).toThrow(message)
  }
})
