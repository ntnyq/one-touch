import { PLUGIN_PROTOCOL, definePlugin, event } from '@one-touch/plugin'
import { createGestureDriver } from '@one-touch/test-utils'
import { createTap } from 'one-touch/recognizers'
import { assert, expect, expectTypeOf, it, vi } from 'vitest'
import { createManager } from '../src/index.ts'

it('reports ordered registrations and equivalent named and object dependencies', () => {
  const meta = {
    description: 'Count presses',
    version: '2.3.1',
    tags: ['press'],
  }
  const provider = definePlugin({
    name: 'counter',
    events: {
      count: event<number>(),
    },
    meta,
    enabled: false,
    setup() {
      return {
        onStart() {},
      }
    },
  })
  const tap = createTap()
  const missing = definePlugin({
    name: 'missing',
    events: [],
    setup() {
      return {
        onFrame() {},
      }
    },
  })
  const byObject = definePlugin({
    name: 'display',
    events: [],
    requires: [provider],
    optional: [tap, missing],
    setup() {
      return {
        onFrame() {},
      }
    },
  })
  const byName = definePlugin({
    name: 'display',
    events: [],
    requires: ['counter'],
    optional: ['tap', 'missing'],
    setup() {
      return {
        onFrame() {},
      }
    },
  })

  for (const consumer of [byObject, byName]) {
    const manager = createManager({
      plugins: [provider, tap, consumer],
    })
    const inventory = manager.getPlugins()
    const graph = manager.getDependencyGraph()

    expect(inventory.map(item => item.name)).toStrictEqual([
      'counter',
      'tap',
      'display',
    ])
    expect(inventory[0]).toStrictEqual({
      name: 'counter',
      protocol: PLUGIN_PROTOCOL,
      events: ['count'],
      meta,
    })
    expect(graph).toStrictEqual({
      nodes: ['counter', 'tap', 'display'],
      edges: [
        {
          consumer: 'display',
          provider: 'counter',
          required: true,
          installed: true,
        },
        {
          consumer: 'display',
          provider: 'tap',
          required: false,
          installed: true,
        },
        {
          consumer: 'display',
          provider: 'missing',
          required: false,
          installed: false,
        },
      ],
    })
    assert.isDefined(inventory[0]?.meta?.tags)
    assert.isDefined(graph.edges[0])
    Reflect.set(inventory[0].meta.tags, 0, 'changed')
    Reflect.set(inventory[0].events, 0, 'changed')
    Reflect.set(graph.edges[0], 'installed', false)
    expect(manager.getPlugins()[0]?.meta?.tags).toStrictEqual(['press'])
    expect(manager.getPlugins()[0]?.events).toStrictEqual(['count'])
    expect(manager.getDependencyGraph().edges[0]?.installed).toBe(true)
    expect(() => {
      // @ts-expect-error Absent optional dependencies are not registered.
      manager.getPluginOptions('missing')
    }).toThrow(/Unknown plugin: missing/)
    manager.destroy()
  }
})

it('isolates settings and keeps the active press and last successful setup', () => {
  const resolve = vi.fn<(value: number) => void>()
  const setup = vi.fn<() => void>()
  const end = vi.fn<(value: number | undefined) => void>()
  const defaults = {
    limits: [1],
    offset: 2,
    scale: 3,
  }
  const plugin = definePlugin({
    name: 'meter',
    events: [],
    defaults,
    options: {
      scale: 4,
    },
    resolveOptions(settings) {
      resolve(settings.offset)

      return {
        limits: settings.limits,
        total: settings.offset * settings.scale,
      }
    },
    setup({ options }) {
      setup()

      return {
        onEnd() {
          end(options.limits[0])
        },
      }
    },
  })
  const driver = createGestureDriver(clock =>
    createManager({
      plugins: [plugin],
      clock,
      options: {
        meter: {
          offset: 0,
        },
      },
    }),
  )
  const manager = driver.gesture

  driver.press()
  const first = manager.getPluginOptions('meter')

  expectTypeOf(first.resolved.total).toEqualTypeOf<number | undefined>()
  expectTypeOf(first.resolved.limits).toEqualTypeOf<
    readonly (number | undefined)[] | undefined
  >()
  expect(first).toStrictEqual({
    defaults,
    factory: {
      scale: 4,
    },
    overrides: {
      offset: 0,
    },
    resolved: {
      limits: [1],
      total: 0,
    },
  })
  assert.isDefined(first.resolved.limits)
  Reflect.set(first.resolved.limits, 0, 99)
  assert.isDefined(first.defaults?.limits)
  Reflect.set(first.defaults.limits, 0, 98)
  manager.getPlugins()
  manager.getDependencyGraph()
  expect(manager.getPluginOptions('meter').resolved.limits).toStrictEqual([1])
  expect(resolve).toHaveBeenCalledTimes(1)
  expect(setup).toHaveBeenCalledTimes(1)
  driver.release()
  expect(end).toHaveBeenCalledWith(1)
  manager.updateOptions({
    meter: {
      limits: [7],
    },
  })
  manager.updateOptions({
    meter: {
      offset: 2,
    },
  })
  const current = manager.getPluginOptions('meter')

  expect(current.overrides).toStrictEqual({
    offset: 2,
    limits: [7],
  })
  expect(current.resolved).toStrictEqual({
    limits: [7],
    total: 8,
  })
  expect(first.resolved.total).toBe(0)
  setup.mockImplementationOnce(() => {
    throw new Error('invalid total')
  })
  expect(() =>
    manager.updateOptions({
      meter: {
        offset: -1,
      },
    }),
  ).toThrow('invalid total')
  expect(manager.getPluginOptions('meter')).toStrictEqual(current)
  manager.destroy()
})

it('keeps double tap overrides separate from factory matching limits', () => {
  const manager = createManager({
    plugins: [
      createTap({
        doubleTap: {
          interval: 200,
        },
      }),
    ],
    options: {
      tap: {
        maxDuration: 250,
        doubleTap: {
          distance: 12,
        },
      },
    },
  })

  manager.updateOptions({
    tap: {
      doubleTap: {
        distance: 16,
      },
    },
  })
  const settings = manager.getPluginOptions('tap')

  expect(settings.factory?.doubleTap).toStrictEqual({
    interval: 200,
  })
  expect(settings.overrides?.doubleTap).toStrictEqual({
    distance: 16,
  })
  expect(settings.resolved.doubleTap).toStrictEqual({
    interval: 200,
    distance: 16,
  })
  manager.destroy()
})

it('copies cycles without invoking accessors or exposing callbacks', () => {
  const read = vi.fn<() => number>(() => 1)
  const data: Record<string, unknown> = {
    read,
  }

  data['self'] = data
  Object.defineProperty(data, 'value', {
    get: read,
    enumerable: true,
  })
  const plugin = definePlugin({
    name: 'probe',
    events: [],
    resolveOptions: () => data,
    setup() {
      return {
        onFrame() {},
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
  })
  const { resolved } = manager.getPluginOptions('probe')

  expect(resolved === data).toBe(false)
  expect(resolved['self']).toBe(resolved)
  expect(resolved['read']).toBeUndefined()
  expect(resolved['value']).toBeUndefined()
  expect(read).not.toHaveBeenCalled()
  manager.destroy()
})

it('copies deeply nested settings at installation without overflowing the stack', () => {
  type Node = { next?: Node }
  const depth = 20000
  const root: Node = {}
  let current = root

  for (let i = 0; i < depth; i++) {
    current.next = {}
    current = current.next
  }

  current.next = root
  const plugin = definePlugin({
    name: 'deep',
    events: [],
    resolveOptions: () => root,
    setup({ options }) {
      expect(options).toBe(root)
      delete root.next

      return {
        onFrame() {},
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
  })
  const { resolved } = manager.getPluginOptions('deep')
  let cursor: Node | undefined = resolved

  for (let i = 0; i <= depth; i++) {
    cursor = cursor?.next
  }

  expect(cursor === resolved).toBe(true)
  expect(resolved === root).toBe(false)
  manager.destroy()
})

it('skips binary views and preserves scalar fields without reading accessors', () => {
  const read = vi.fn<() => number>(() => 8)
  const data = {
    bytes: new Uint8Array(65536),
    view: new DataView(new ArrayBuffer(4)),
    count: 10n,
    table: new Map([['a', 1]]),
    get limit() {
      return read()
    },
  }
  const plugin = definePlugin({
    name: 'binary',
    events: {},
    options: data,
    resolveOptions: () => data,
    setup({ options }) {
      expect(options).toBe(data)

      return {
        onFrame() {},
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
  })
  const { resolved, factory } = manager.getPluginOptions('binary')

  expectTypeOf(resolved.limit).toEqualTypeOf<number | undefined>()
  expectTypeOf(resolved.table?.size).toEqualTypeOf<number | undefined>()
  expectTypeOf(resolved.bytes).toEqualTypeOf<undefined>()
  expect(resolved.bytes).toBeUndefined()
  expect(resolved.view).toBeUndefined()
  expect(factory?.bytes).toBeUndefined()
  expect(resolved.count).toBe(10n)
  expect(resolved.limit).toBeUndefined()
  expect(resolved.table?.size).toBeUndefined()
  expect(read).not.toHaveBeenCalled()
  manager.destroy()
})

it('retains a pending single tap after equivalent and invalid pair updates', () => {
  const single = vi.fn<() => void>()
  const driver = createGestureDriver(clock =>
    createManager({
      plugins: [
        createTap({
          doubleTap: {
            distance: 12,
          },
        }),
      ],
      options: {
        tap: {
          doubleTap: {
            interval: 200,
          },
        },
      },
      clock,
      onSingleTap: single,
    }),
  )
  const manager = driver.gesture

  manager.updateOptions({
    tap: {
      doubleTap: {
        interval: 80,
      },
    },
  })
  const before = manager.getPluginOptions('tap')

  expect(before.resolved.doubleTap).toStrictEqual({
    interval: 80,
    distance: 12,
  })
  expect(before.overrides).toStrictEqual({
    doubleTap: {
      interval: 80,
    },
  })
  driver.tap()
  driver.advance(40)
  manager.updateOptions({
    tap: {
      doubleTap: {
        interval: 80,
      },
    },
  })
  manager.updateOptions({
    tap: {
      doubleTap: {},
    },
  })

  for (const doubleTap of [
    {
      interval: Infinity,
    },
    {
      distance: -1,
    },
  ]) {
    expect(() =>
      manager.updateOptions({
        tap: {
          doubleTap,
        },
      }),
    ).toThrow(RangeError)
  }

  expect(manager.getPluginOptions('tap')).toStrictEqual(before)
  expect(manager.extensions.tap.hasPendingTap()).toBe(true)
  driver.advance(40)
  expect(single).toHaveBeenCalledOnce()
  manager.updateOptions({
    tap: {
      doubleTap: {
        distance: 0,
      },
    },
  })
  expect(manager.getPluginOptions('tap').overrides?.doubleTap).toStrictEqual({
    interval: 80,
    distance: 0,
  })
  driver.destroy()
})

it('requires a registration for doubleTap settings independently of the event', () => {
  const tap = createTap()
  const legacy = {
    doubleTap: {
      interval: 10,
    },
  }

  expect(() =>
    createManager({
      plugins: [tap],
      // @ts-expect-error The event does not own a setting.
      options: legacy,
    }),
  ).toThrow('Unknown gesture option: doubleTap')
  const manager = createManager({
    plugins: [tap],
  })

  // @ts-expect-error The tap registration accepts only tap patches.
  expect(() => manager.updateOptions(legacy)).toThrow(
    'Unknown gesture option: doubleTap',
  )
  manager.destroy()
  const custom = definePlugin({
    name: 'doubleTap',
    events: [],
    defaults: {
      count: 1,
    },
    setup() {
      return {
        onFrame() {},
      }
    },
  })
  const both = createManager({
    plugins: [tap, custom],
    options: {
      doubleTap: {
        count: 2,
      },
      tap: {
        doubleTap: {
          interval: 200,
        },
      },
    },
  })

  both.updateOptions({
    doubleTap: {
      count: 3,
    },
  })
  expect(both.getPluginOptions('doubleTap').resolved.count).toBe(3)
  expect(both.getPluginOptions('tap').resolved.doubleTap).toStrictEqual({
    interval: 200,
    distance: 24,
  })
  both.destroy()
})
