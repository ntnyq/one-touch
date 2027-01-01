import type { PluginContext } from '@one-touch/plugin'
import { definePlugin, event } from '@one-touch/plugin'
import { createGestureDriver } from '@one-touch/test-utils'
import { expect, expectTypeOf, it, vi } from 'vitest'
import { createManager, createRaceRule } from '../src/index.ts'

const source = definePlugin({
  name: 'source',
  events: {
    value: event<number>(),
  },
  defaults: {
    initial: 0,
  },
  setup({ options, emit, isEventNeeded }) {
    let value = options.initial

    return {
      extension: {
        read: () => value,
        observed: () => isEventNeeded('value'),
      },
      onStart() {
        emit('value', ++value)
      },
    }
  },
})

it('validates the whole dependency list before setup', () => {
  const setup = vi.fn<() => { onFrame: () => void }>(() => ({
    onFrame() {},
  }))
  const first = definePlugin({
    name: 'first',
    events: [],
    setup,
  })
  const second = definePlugin({
    name: 'second',
    events: [],
    requires: [first],
    setup,
  })
  const install = (requires: string[]) =>
    createManager({
      plugins: [
        first,
        {
          ...second,
          requires,
        },
      ],
    })

  expect(() => install(['missing'])).toThrow(/second.*missing/)
  expect(() => install(['second'])).toThrow(/Invalid dependency/)
  expect(() => install(['first', 'first'])).toThrow(/Invalid dependency/)
  expect(() =>
    createManager({
      // @ts-expect-error The required provider follows its consumer.
      plugins: [second, first],
    }),
  ).toThrow(/first before second/)
  expect(() =>
    createManager({
      // @ts-expect-error Circular dependencies have no valid installation order.
      plugins: [
        {
          ...first,
          requires: ['second'],
        },
        second,
      ],
    }),
  ).toThrow(/circular/)
  expect(() =>
    createManager({
      plugins: [
        {
          ...first,
        },
        second,
      ],
    }),
  ).toThrow(/Mismatched/)
  expect(setup).not.toHaveBeenCalled()
})

function assertInitialValue(value: number) {
  if (value < 0) {
    throw new Error('negative')
  }
}

it('isolates derived subscriptions through reset, rollback and replacement', () => {
  const values: number[] = []
  const derived = definePlugin({
    name: 'derived',
    requires: [source],
    events: {
      label: event<string>(),
    },
    setup({ getExtension, subscribe, emit }) {
      const counter = getExtension('source')

      expectTypeOf(counter.read()).toEqualTypeOf<number>()
      const stop = subscribe('value', value => {
        expectTypeOf(value).toEqualTypeOf<number>()
        values.push(value)
        emit('label', String(counter.read()))
      })

      assertInitialValue(counter.read())

      return {
        extension: {
          stop,
        },
      }
    },
  })
  const labels: string[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      plugins: [source, derived],
      clock,
      onLabel: label => labels.push(label),
    }),
  )
  const manager = driver.gesture

  driver.press()
  driver.release()
  manager.reset()
  expect(() =>
    manager.updateOptions({
      source: {
        initial: -1,
      },
    }),
  ).toThrow('negative')
  driver.press()
  driver.release()
  const old = manager.extensions.derived

  manager.updateOptions({
    source: {
      initial: 10,
    },
  })
  old.stop()
  driver.press()
  driver.release()
  manager.extensions.derived.stop()
  manager.extensions.derived.stop()
  expect(manager.extensions.source.observed()).toBe(false)
  driver.press()
  expect(values).toStrictEqual([1, 2, 11])
  expect(labels).toStrictEqual(['1', '2', '11'])
  driver.destroy()

  function invalid(ctx: Parameters<typeof derived.setup>[0]) {
    // @ts-expect-error Only declared dependencies provide extensions.
    ctx.getExtension('derived')
    // @ts-expect-error Own events cannot be subscribed to.
    ctx.subscribe('label', () => {})
    // @ts-expect-error The source sends numbers.
    ctx.subscribe('value', (value: string) => labels.push(value))
  }

  expectTypeOf(invalid).toBeFunction()
})

it('skips disabled, filtered and eliminated consumers', () => {
  const listen = vi.fn<(value: number) => void>()
  const observer = definePlugin({
    name: 'observer',
    events: {
      observed: event<number>(),
    },
    requires: [source],
    apply: frame => frame.center.x > 0,
    setup({ subscribe }) {
      subscribe('value', listen)

      return {}
    },
  })
  const driver = createGestureDriver(clock =>
    createManager({
      plugins: [source, observer],
      clock,
    }),
  )

  driver.press({
    x: 0,
  })
  driver.release()
  driver.gesture.disable('observer')
  driver.press({
    x: 1,
  })
  driver.release()
  driver.gesture.enable('observer')
  driver.press({
    x: 1,
  })
  expect(listen).toHaveBeenCalledExactlyOnceWith(3)
  driver.destroy()

  const race = createGestureDriver(clock =>
    createManager({
      plugins: [source, observer],
      clock,
      rules: [createRaceRule('source', 'observer')],
    }),
  )

  race.press({
    x: 1,
  })
  expect(listen).toHaveBeenCalledOnce()
  race.destroy()
})

it('rejects undeclared reads and subscriptions at runtime', () => {
  const reads = [
    (ctx: PluginContext<'observer', never, unknown>) => {
      // @ts-expect-error Simulate a JavaScript caller.
      ctx.getExtension('source')
    },
    (ctx: PluginContext<'observer', never, unknown>) => {
      // @ts-expect-error Simulate a JavaScript caller.
      ctx.subscribe('value', () => {})
    },
  ]

  for (const read of reads) {
    const observer = definePlugin({
      name: 'observer',
      events: [],
      setup(ctx) {
        read(ctx)

        return {}
      },
    })

    expect(() =>
      createManager({
        plugins: [source, observer],
      }),
    ).toThrow(/observer cannot/)
  }
})

it('infers optional extensions and observes only installed providers', () => {
  const values: number[] = []
  const listener = definePlugin({
    name: 'listener',
    events: [],
    optional: [source],
    setup({ getExtension, subscribe }) {
      const counter = getExtension('source')

      expectTypeOf(counter).toEqualTypeOf<
        ReturnType<typeof source.setup>['extension'] | undefined
      >()
      const stop = subscribe('value', value => {
        expectTypeOf(value).toEqualTypeOf<number>()
        values.push(value)
      })

      return {
        extension: {
          counter,
          stop,
        },
      }
    },
  })
  const absent = createManager({
    plugins: [listener],
  })

  expect(absent.extensions.listener.counter).toBeUndefined()
  absent.extensions.listener.stop()
  absent.extensions.listener.stop()
  absent.destroy()

  const driver = createGestureDriver(clock =>
    createManager({
      plugins: [source, listener],
      clock,
    }),
  )

  expect(driver.gesture.extensions.listener.counter).toBe(
    driver.gesture.extensions.source,
  )
  driver.press()
  expect(values).toStrictEqual([1])
  driver.destroy()

  expect(() =>
    createManager({
      // @ts-expect-error Installed optional dependencies must come first.
      plugins: [listener, source],
    }),
  ).toThrow(/source before listener/)
  expect(() =>
    createManager({
      // @ts-expect-error Names and references cannot declare the same dependency twice.
      plugins: [
        source,
        {
          ...listener,
          requires: ['source'],
        },
      ],
    }),
  ).toThrow(/Invalid dependency/)
  expect(() =>
    createManager({
      // @ts-expect-error A required reference must be installed.
      plugins: [
        {
          ...listener,
          optional: [],
          requires: [source],
        },
      ],
    }),
  ).toThrow(/Missing dependency/)
  expect(() =>
    createManager({
      plugins: [
        {
          ...source,
        },
        listener,
      ],
    }),
  ).toThrow(/Mismatched dependency/)
})

it('allows an absent named event as the sole subscription', () => {
  const listener = definePlugin({
    name: 'listener',
    optional: ['tap'],
    events: {
      observed: event<boolean>(),
    },
    setup({ subscribe, emit }) {
      subscribe('tap', frame => emit('observed', frame.isLast))

      return {}
    },
  })

  expect(() =>
    createManager({
      plugins: [listener],
    }).destroy(),
  ).not.toThrow()
})

it('checks optional dependencies before setup even for dynamic arrays', () => {
  const setup = vi.fn<() => { onFrame: () => void }>(() => ({
    onFrame() {},
  }))
  const provider = definePlugin({
    name: 'provider',
    events: [],
    setup,
  })
  const consumer = definePlugin({
    name: 'consumer',
    optional: ['provider'],
    events: [],
    setup,
  })
  const plugins = [consumer, provider]

  expect(() =>
    createManager({
      plugins,
    }),
  ).toThrow(/provider before consumer/)
  expect(() =>
    createManager({
      // @ts-expect-error A literal name follows the same order rules as a reference.
      plugins: [consumer, provider],
    }),
  ).toThrow(/provider before consumer/)
  expect(() =>
    createManager({
      // @ts-expect-error A plugin cannot optionally depend on itself.
      plugins: [
        {
          ...consumer,
          optional: ['consumer'],
        },
      ],
    }),
  ).toThrow(/Invalid dependency/)
  expect(() =>
    createManager({
      // @ts-expect-error The same missing provider cannot be declared twice.
      plugins: [
        {
          ...consumer,
          optional: [provider, 'provider'],
        },
      ],
    }),
  ).toThrow(/Invalid dependency/)
  expect(setup).not.toHaveBeenCalled()
})

it('keeps absent optional subscriptions isolated from unrelated event owners', () => {
  const observe = vi.fn<(value: number) => void>()
  const consumer = definePlugin({
    name: 'consumer',
    events: [],
    optional: [source],
    setup({ subscribe }) {
      subscribe('value', observe)

      return {}
    },
  })
  const driver = createGestureDriver(clock =>
    createManager({
      plugins: [
        {
          ...source,
          name: 'unrelated',
        },
        consumer,
      ],
      clock,
    }),
  )

  driver.press()
  expect(observe).not.toHaveBeenCalled()
  driver.destroy()
})
