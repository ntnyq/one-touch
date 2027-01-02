import { createGestureDriver } from '@one-touch/test-utils'
import { expect, expectTypeOf, it, vi } from 'vitest'
import type { GestureFrame } from '../../src/core.ts'
import { createGesture } from '../../src/index.ts'
import type { GestureOptions } from '../../src/index.ts'
import { createManager } from '../../src/manager.ts'
import { definePlugin } from '../../src/plugin.ts'
import {
  createTap,
  createPan,
  createLongPress,
  createDefaultPlugins,
  createBasicGesture,
} from '../../src/recognizers.ts'

declare module 'one-touch/plugin' {
  interface GestureEventMap<TRaw = unknown> {
    edgeDrag: { dx: number; frame: GestureFrame<TRaw> }
  }
  interface GestureOptionsMap {
    edge: { width: number }
  }
  interface GestureExtensionMap {
    edge: { count: () => number }
  }
  interface GesturePluginMap {
    edge: 'edgeDrag'
  }
}

const edge = definePlugin({
  name: 'edge',
  events: ['edgeDrag'],
  setup({ emit, options }) {
    let count = 0

    return {
      extension: {
        count: () => count,
      },
      onFrame(frame) {
        if (frame.center.x <= (options?.width ?? 1)) {
          count++
          emit('edgeDrag', {
            dx: frame.center.x,
            frame,
          })
        }
      },
    }
  },
})

const point = {
  id: 1,
  x: 4,
  y: 0,
}
const start = {
  type: 'start',
  points: [point],
  changedPoints: [point],
  timeStamp: 0,
} as const

it('reserves callbacks for events declared through module augmentation', () => {
  const observer = definePlugin({
    name: 'onEdgeDrag',
    events: [],
    setup() {
      return {
        onFrame() {},
      }
    },
  })

  const onEdgeDrag = vi.fn<() => void>()
  const manager = createManager({
    plugins: [observer, edge],
    options: {
      edge: {
        width: 5,
      },
    },
    onEdgeDrag,
  })

  manager.feed(start)
  expect(onEdgeDrag).toHaveBeenCalledOnce()
  manager.destroy()
})

it('limits merged capabilities to installed plugins', () => {
  const manager = createManager({
    plugins: [edge, createTap()],
    options: {
      edge: {
        width: 5,
      },
    },
    onEdgeDrag(event) {
      expectTypeOf(event.dx).toEqualTypeOf<number>()
    },
  })
  const listen = vi.fn<() => void>()
  const stop = manager.subscribe('edgeDrag', listen)

  manager.feed(start)
  expect(manager.extensions.edge.count()).toBe(1)
  expect(listen).toHaveBeenCalledOnce()
  stop()
  stop()
  manager.feed({
    ...start,
    type: 'move',
  })
  expect(listen).toHaveBeenCalledOnce()
  const empty = createManager({
    plugins: [],
  })

  expectTypeOf(empty.extensions).not.toHaveProperty('edge')

  function invalidCalls() {
    // @ts-expect-error Unregistered event
    manager.subscribe('pinch', listen)
    // @ts-expect-error Empty tuple
    empty.subscribe('edgeDrag', listen)
    createManager({
      plugins: [createTap()],
      // @ts-expect-error Only registered callbacks
      onEdgeDrag: listen,
    })
    createManager({
      plugins: [createTap()],
      options: {
        // @ts-expect-error Configuration is scoped to the tuple
        edge: {
          width: 2,
        },
      },
    })
    // @ts-expect-error Payload mismatch
    manager.subscribe('edgeDrag', (value: string) => value)
    // @ts-expect-error Preset excludes third party plugins
    createBasicGesture().subscribe('edgeDrag', listen)
  }

  expect(invalidCalls).toBeTypeOf('function')
  manager.destroy()
})

it('registers every built-in through the same protocol', () => {
  const plugins = createDefaultPlugins()

  expect(plugins.map(plugin => plugin.name)).toStrictEqual([
    'tap',
    'longPress',
    'pan',
    'swipe',
    'pinch',
    'rotate',
    'twoFingerPan',
    'transform',
    'multiTouch',
  ])
  const manager = createManager({
    plugins,
  })

  expect(manager.feed(start)?.isFirst).toBe(true)
  manager.destroy()
})

it('installs every subset in default order without mutating the selection', () => {
  const names = createDefaultPlugins().map(plugin => plugin.name)

  for (let mask = 0; mask < 2 ** names.length; mask++) {
    const expected = names.filter((_, index) => (mask & (1 << index)) !== 0)
    const only = Object.freeze(expected.toReversed())
    const plugins = createDefaultPlugins({
      only,
    })
    const manager = createBasicGesture({
      only,
    })

    expect(plugins.map(plugin => plugin.name)).toStrictEqual(expected)
    expect(manager.getDependencyGraph().nodes).toStrictEqual(expected)
    expect(manager.feed(start)?.isFirst).toBe(true)
    manager.destroy()
  }
})

it('shares exclusions independently of registration order', () => {
  const onTap = vi.fn<() => void>()
  const onLongPress = vi.fn<() => void>()
  const plugins = [
    createLongPress({
      delay: 5,
    }),
    createPan({
      threshold: 2,
    }),
    createTap(),
  ] as const
  const a = createGestureDriver(clock =>
    createManager({
      clock,
      plugins,
      onTap,
      onLongPress,
    }),
  )
  const b = createGestureDriver(clock =>
    createManager({
      clock,
      plugins,
      onTap,
    }),
  )

  a.press(point)
  b.tap(point)
  a.advance(10)
  a.release()
  expect(onLongPress).toHaveBeenCalledOnce()
  expect(onTap).toHaveBeenCalledOnce()
  a.press(point)
  a.move({
    x: 8,
  })
  a.advance(10)
  a.release()
  expect(onLongPress).toHaveBeenCalledOnce()
  expect(onTap).toHaveBeenCalledOnce()
  a.destroy()
  b.destroy()
})

it('contextually types custom plugins', () => {
  const plugin = definePlugin({
    name: 'other',
    events: ['tap'],
    setup({ emit }) {
      return {
        onFrame(frame) {
          emit('tap', frame)
        },
      }
    },
  })

  expect(plugin.events).toStrictEqual(['tap'])
})

it('keeps subscriptions independent and preserves native event inference', () => {
  const listener = vi.fn<() => void>()
  const manager = createManager({
    plugins: [edge],
    onInput(frame: GestureFrame<string>) {
      expect(frame.rawEvent).toBe('native')
    },
    options: {
      edge: {
        width: 5,
      },
    },
    onEdgeDrag: listener,
  })
  const stop = manager.subscribe('edgeDrag', listener)

  manager.subscribe('edgeDrag', event => {
    expectTypeOf(event.frame.rawEvent).toEqualTypeOf<string | undefined>()
  })
  stop()
  manager.feed({
    ...start,
    rawEvent: 'native',
  })
  expect(listener).toHaveBeenCalledOnce()
  manager.destroy()
})

it('preserves extended tap duration when the preset has no hold listener', () => {
  const onTap = vi.fn<() => void>()
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      tap: {
        maxDuration: 800,
      },
      onTap,
    }),
  )

  driver.tap({
    duration: 600,
  })
  expect(onTap).toHaveBeenCalledOnce()
  expect(driver.clock.getPendingCount()).toBe(0)
  driver.destroy()
})

it('appends plugins to the root preset with scoped callbacks and configuration', () => {
  const logs: string[] = []
  const gesture = createGesture({
    plugins: [edge],
    options: {
      edge: {
        width: 5,
      },
    },
    tap: {
      maxDuration: 50,
    },
    onInput(frame: GestureFrame<string>) {
      logs.push(frame.type)
    },
    onEdgeDrag(event) {
      expectTypeOf(event.dx).toEqualTypeOf<number>()
      expectTypeOf(event.frame.rawEvent).toEqualTypeOf<string | undefined>()
      logs.push('edge')
    },
    onTap(event) {
      expectTypeOf(event.rawEvent).toEqualTypeOf<string | undefined>()
      logs.push('tap')
    },
  })

  gesture.subscribe('edgeDrag', event => logs.push(String(event.dx)))
  gesture.subscribe('pinch', event =>
    expectTypeOf(event.scale).toEqualTypeOf<number>(),
  )
  gesture.feed(start)
  gesture.feed({
    ...start,
    type: 'end',
    timeStamp: 20,
    points: [],
  })
  expect(gesture.extensions.edge.count()).toBe(2)
  expect(logs).toStrictEqual(['edge', '4', 'start', 'tap', 'edge', '4', 'end'])
  gesture.destroy()
})

it('keeps preset-only instances isolated and rejects duplicate registrations', () => {
  const defaults = createGesture()
  const empty = createGesture({
    plugins: [],
  })

  expectTypeOf(empty.extensions).not.toHaveProperty('edge')
  expectTypeOf(defaults.extensions).not.toHaveProperty('edge')
  expectTypeOf<{ onEdgeDrag: () => void }>().not.toExtend<GestureOptions>()
  expectTypeOf<{
    edge: { width: number }
  }>().not.toExtend<GestureOptions>()
  expectTypeOf<{
    plugins: readonly [typeof edge]
    options: { edge: { width: string } }
  }>().not.toExtend<GestureOptions<unknown, readonly [typeof edge]>>()
  expectTypeOf(empty).toEqualTypeOf(defaults)
  expect(() =>
    createGesture({
      // @ts-expect-error Duplicate names are rejected before setup.
      plugins: [createTap()],
    }),
  ).toThrow('tap')
  expect(() =>
    createGesture({
      // @ts-expect-error Duplicate names are rejected before setup.
      plugins: [edge, edge],
    }),
  ).toThrow('edge')
  defaults.destroy()
  empty.destroy()
})

it('supports reusable typed options and the recognizers entry', () => {
  const plugins = [edge] as const
  const config: GestureOptions<string, typeof plugins> = {
    plugins,
    options: {
      edge: {
        width: 6,
      },
    },
    onEdgeDrag(event) {
      expectTypeOf(event.frame.rawEvent).toEqualTypeOf<string | undefined>()
    },
  }
  const first = createGesture(config)
  const second = createBasicGesture<string, typeof plugins>(config)

  first.feed({
    ...start,
    rawEvent: 'first',
  })
  expect(first.extensions.edge.count()).toBe(1)
  expect(second.extensions.edge.count()).toBe(0)
  first.destroy()
  second.destroy()
})

it('uses factory defaults unless a plugin override is supplied', () => {
  const configured = definePlugin({
    ...edge,
    options: {
      width: 5,
    },
  })
  const plugins = [configured] as const
  const defaults = createGesture({
    plugins,
  })
  const override = createGesture({
    plugins,
    options: {
      edge: {
        width: 1,
      },
    },
  })

  for (const gesture of [defaults, override]) {
    gesture.feed(start)
    gesture.destroy()
  }

  expect(defaults.extensions.edge.count()).toBe(1)
  expect(override.extensions.edge.count()).toBe(0)
})

it('rejects flat plugin settings and ignores them at runtime', () => {
  const manager = createManager({
    plugins: [edge],
    // @ts-expect-error Explicit overrides belong in options.
    edge: {
      width: 5,
    },
  })

  manager.feed(start)
  expect(manager.extensions.edge.count()).toBe(0)
  manager.destroy()
})

it('exposes only the registered configuration fields', () => {
  type Options = GestureOptions<unknown, readonly [typeof edge]>
  expectTypeOf<NonNullable<Options['options']>['edge']>().toEqualTypeOf<
    { width: number } | undefined
  >()
  expectTypeOf<GestureOptions>().not.toHaveProperty('edge')
  expectTypeOf<Options>().not.toHaveProperty('edge')
  const manager = createManager({
    plugins: [createPan()],
    options: {
      pan: {
        threshold: 0,
      },
    },
  })
  const listener = vi.fn<() => void>()

  manager.subscribe('pan', listener)
  manager.feed(start)
  manager.feed({
    ...start,
    type: 'move',
  })
  expect(listener).toHaveBeenCalledOnce()
  manager.destroy()
})

it('updates only installed options and exposes fresh extensions through the root manager', () => {
  const manager = createGesture({
    plugins: [edge],
  })
  const listen = vi.fn<() => void>()
  const stop = manager.subscribe('edgeDrag', listen)

  manager.feed(start)
  expect(manager.extensions.edge.count()).toBe(0)
  manager.updateOptions({
    edge: {
      width: 6,
    },
  })
  manager.feed(start)
  expect(manager.extensions.edge.count()).toBe(1)
  expect(listen).toHaveBeenCalledOnce()
  stop()
  manager.destroy()

  function invalidUpdates() {
    manager.updateOptions({
      // @ts-expect-error Registration is fixed.
      plugins: [],
    })
    manager.updateOptions({
      // @ts-expect-error Callbacks are managed separately.
      onTap: listen,
    })
    createGesture().updateOptions({
      // @ts-expect-error Unregistered plugin.
      edge: {
        width: 2,
      },
    })
    createManager({
      plugins: [],
    }).updateOptions({
      // @ts-expect-error No plugins installed.
      pan: {},
    })
  }

  expectTypeOf(invalidUpdates).toBeFunction()
})

it('resolves named dependencies through the augmented registries', () => {
  const observed: number[] = []
  const observer = definePlugin({
    name: 'edgeObserver',
    requires: ['edge'],
    events: [],
    setup({ getExtension, subscribe }) {
      const extension = getExtension('edge')

      subscribe('edgeDrag', payload => {
        expectTypeOf(payload.dx).toEqualTypeOf<number>()
        observed.push(payload.dx, extension.count())
      })

      return {}
    },
  })
  const manager = createManager({
    plugins: [edge, observer],
    options: {
      edge: {
        width: 5,
      },
    },
  })

  manager.feed(start)
  expect(observed).toStrictEqual([4, 1])
  manager.destroy()
})

it('lets tap accept a nine-unit move only when pan does not compete', () => {
  const log: string[] = []

  for (const only of [['tap'], ['pan', 'tap']] as const) {
    const driver = createGestureDriver(clock =>
      createBasicGesture({
        clock,
        only,
        onTap: () => log.push('tap'),
        onPanStart: () => log.push('pan'),
      }),
    )

    driver.press({
      x: 0,
      y: 0,
    })
    driver.move({
      x: 9,
      y: 0,
    })
    driver.release()
    driver.destroy()
  }

  expect(log).toStrictEqual(['tap', 'pan'])
})

it('keeps double tap inside the selected tap recognizer', () => {
  const log: string[] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      only: ['tap'],
      doubleTap: {
        interval: 200,
      },
      onSingleTap: () => log.push('single'),
      onDoubleTap: () => log.push('pair'),
    }),
  )

  driver.tap()
  driver.advance(100)
  driver.tap()
  driver.advance(201)
  expect(log).toStrictEqual(['pair'])
  driver.destroy()
})
