import { createPluginTester, createInput } from '@one-touch/test-utils'
import { expectTypeOf, it, expect } from 'vitest'
import { createGesture } from '../../src/index.ts'
import { createManager } from '../../src/manager.ts'
import { definePlugin, event } from '../../src/plugin.ts'

const steps = definePlugin({
  name: 'steps',
  defaults: {
    width: 24,
    active: true,
  },
  options: {
    width: 10,
  },
  events: {
    step: event<{ dx: number }>(),
    total: event<number>(),
  },
  resolveOptions(options) {
    expectTypeOf(options.width).toEqualTypeOf<number>()

    return {
      limit: options.active ? options.width : 0,
    }
  },
  enabled(frame, options) {
    return frame.center.x <= options.limit
  },
  setup({ options, emit }) {
    expectTypeOf(options.limit).toEqualTypeOf<number>()
    let count = 0

    return {
      extension: {
        getCount: () => count,
      },
      onStart(frame) {
        count++
        emit('step', {
          dx: frame.center.x,
        })
        emit('total', count)
      },
    }
  },
})

it('infers local settings, payloads and extensions', () => {
  expect(steps.events).toStrictEqual(['step', 'total'])
  const values: number[] = []
  const start = createInput('start', {
    points: [
      {
        id: 1,
        x: 11,
        y: 0,
      },
    ],
  })
  const manager = createManager({
    plugins: [steps],
    options: {
      steps: {
        width: 12,
      },
    },
    onStep(value) {
      expectTypeOf(value.dx).toEqualTypeOf<number>()
      values.push(value.dx)
    },
  })

  manager.once('total', value => {
    expectTypeOf(value).toEqualTypeOf<number>()
    values.push(value)
  })
  manager.feed(start)
  expect(values).toStrictEqual([11, 1])
  const previous = manager.extensions.steps

  manager.updateOptions({
    steps: {
      active: false,
    },
  })
  manager.feed(start)
  expect(values).toStrictEqual([11, 1])
  expect(previous.getCount()).toBe(1)
  expect(manager.extensions.steps).not.toBe(previous)
  expect(manager.extensions.steps.getCount()).toBe(0)
  manager.destroy()
  const preset = createGesture({
    plugins: [steps],
    onStep(value) {
      expectTypeOf(value.dx).toEqualTypeOf<number>()
    },
  })

  preset.feed(start)
  expect(preset.extensions.steps.getCount()).toBe(0)
  preset.destroy()
  const tester = createPluginTester(steps)

  tester.press({
    x: 5,
  })
  expect(tester.events).toStrictEqual([
    {
      name: 'step',
      payload: {
        dx: 5,
      },
    },
    {
      name: 'total',
      payload: 1,
    },
  ])
  type Step = Extract<(typeof tester.events)[number], { name: 'step' }>
  expectTypeOf<Step['payload']>().toEqualTypeOf<{ dx: number }>()
  expect(tester.gesture.extensions.steps.getCount()).toBe(1)
  tester.destroy()
})

it('isolates local declarations from other managers', () => {
  const other = definePlugin({
    name: 'steps',
    events: {
      step: event<string>(),
    },
    options: {
      label: 'test',
    },
    setup({ emit, options }) {
      return {
        onStart() {
          emit('step', String(options?.label))
        },
        extension: {
          label: options?.label,
        },
      }
    },
  })
  const manager = createManager({
    plugins: [other],
    options: {
      steps: {
        label: 'value',
      },
    },
    onStep(value) {
      expectTypeOf(value).toEqualTypeOf<string>()
    },
  })

  expect(manager.extensions.steps.label).toBe('value')
  manager.destroy()

  function invalidCalls(ctx: Parameters<typeof steps.setup>[0]) {
    // @ts-expect-error Local payload must contain dx.
    ctx.emit('step', 1)
    // @ts-expect-error Only declared events are available.
    ctx.emit('tap', {})
    const distance = {
      dx: 1,
    }

    // @ts-expect-error Cannot emit a payload belonging to the other plugin.
    ctx.emit('total', distance)
    expectTypeOf(manager.extensions.steps).not.toHaveProperty('getCount')
    manager.updateOptions({
      steps: {
        // @ts-expect-error Local fields are scoped to this registration.
        width: 5,
      },
    })
    // @ts-expect-error Only installed events are available.
    manager.subscribe('total', () => {})
    createManager({
      plugins: [steps],
      options: {
        steps: {
          // @ts-expect-error Defaults determine the type of width.
          width: 'bad',
        },
      },
    })
    createManager({
      plugins: [],
      // @ts-expect-error A callback cannot register a plugin.
      onStep: () => {},
    })
    createGesture().updateOptions({
      // @ts-expect-error Unregistered settings.
      steps: {
        active: true,
      },
    })
  }

  expectTypeOf(invalidCalls).toBeFunction()
})

it('retains array payloads and infers local observer capabilities', () => {
  const observer = definePlugin({
    name: 'monitor',
    defaults: {
      prefix: 'trace',
    },
    events: [],
    setup({ options }) {
      return {
        onFrame() {},
        extension: {
          prefix: options.prefix,
        },
      }
    },
  })
  const manager = createManager({
    plugins: [observer],
    options: {
      monitor: {
        prefix: 'input',
      },
    },
  })

  expect(manager.extensions.monitor.prefix).toBe('input')
  manager.destroy()
})
