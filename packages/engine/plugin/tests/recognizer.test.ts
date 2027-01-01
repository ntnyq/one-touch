import { it, expect, expectTypeOf } from 'vitest'
import type {
  GestureCallbacks,
  GestureEventMap,
  GestureOptionsMap,
  MotionEvent,
  AdvancedOptions,
  Edge,
} from '../src/index.ts'
import { EDGE, event, definePlugin, PLUGIN_PROTOCOL } from '../src/index.ts'

const custom = definePlugin({
  name: 'custom',
  events: ['tap'],
  setup({ emit, fail }) {
    return {
      onFrame(frame) {
        if (frame.points.length > 1) {
          fail()

          return
        }

        if (frame.isLast) {
          emit('tap', frame)
        }
      },
    }
  },
})

it('preserves literal event names and protocol for event arrays', () => {
  expect(custom.protocol).toBe(PLUGIN_PROTOCOL)
  expect(custom.events).toStrictEqual(['tap'])
  expectTypeOf(custom.name).toEqualTypeOf<'custom'>()
  expectTypeOf(custom.events).toEqualTypeOf<readonly 'tap'[]>()
})

it('normalizes local event dictionaries and preserves observer dependencies', () => {
  const local = definePlugin({
    name: 'steps',
    events: {
      step: event<number>(),
      done: event<string>(),
    },
    setup({ emit }) {
      return {
        onStart: frame => emit('step', frame.center.x),
        onEnd: () => emit('done', 'complete'),
      }
    },
  })
  const observer = definePlugin({
    name: 'observer',
    requires: [local],
    events: [],
    setup({ subscribe }) {
      subscribe('step', value => expectTypeOf(value).toEqualTypeOf<number>())

      return {
        onFrame() {},
      }
    },
  })

  expect(local.events).toStrictEqual(['step', 'done'])
  expect(observer.events).toStrictEqual([])
  expect(observer.requires?.[0]).toBe(local)
  expect(local.protocol).toBe(PLUGIN_PROTOCOL)
  expect(observer.protocol).toBe(PLUGIN_PROTOCOL)
})

it('derives framework callback names and native payloads from the event map', () => {
  type Callbacks = GestureCallbacks<{
    surfaceDrag: { step: number }
  }>
  expectTypeOf<keyof Callbacks>().toEqualTypeOf<'onSurfaceDrag'>()
  expectTypeOf<NonNullable<Callbacks['onSurfaceDrag']>>()
    .parameter(0)
    .toEqualTypeOf<{ step: number }>()
})

it('accepts an optional failure reason in a plugin context', () => {
  type Context = Parameters<typeof custom.setup>[0]
  expectTypeOf<Context['fail']>().toEqualTypeOf<(reason?: string) => void>()
})

it('retains native payload types and option keys for advanced plugins', () => {
  expectTypeOf<GestureEventMap<string>['doubleTapPanEnd']>().toEqualTypeOf<
    MotionEvent<string>
  >()
  expectTypeOf<
    Pick<GestureOptionsMap, keyof AdvancedOptions>
  >().toEqualTypeOf<AdvancedOptions>()
  expectTypeOf<Edge>().toEqualTypeOf<'left' | 'right' | 'top' | 'bottom'>()
  expect(Object.values(EDGE)).toStrictEqual(['left', 'right', 'top', 'bottom'])
})

it('retains viewport metadata separately from mapped tap coordinates', () => {
  type Tap = GestureEventMap<{ clientX: number }>['tap']
  expectTypeOf<Tap['rawEvent']>().toEqualTypeOf<
    { clientX: number } | undefined
  >()
  expectTypeOf<Tap['center']['x']>().toEqualTypeOf<number>()
})

it('infers defaulted fields and passes the resolver result to setup', () => {
  const plugin = definePlugin({
    name: 'pinch',
    events: ['pinch'],
    defaults: {
      threshold: 0.1,
    },
    meta: {
      description: 'Zoom',
      version: '1.0.0',
      tags: ['scale'],
    },
    resolveOptions(options) {
      expectTypeOf(options.threshold).toEqualTypeOf<number>()
      expectTypeOf(options.maxScale).toEqualTypeOf<number | undefined>()

      return {
        sensitivity: 1 - options.threshold,
      }
    },
    setup({ options }) {
      expectTypeOf(options).toEqualTypeOf<{ sensitivity: number }>()

      return {
        onFrame() {},
      }
    },
  })

  expect(plugin.meta).toStrictEqual({
    description: 'Zoom',
    version: '1.0.0',
    tags: ['scale'],
  })
  expectTypeOf<Parameters<typeof plugin.setup>[0]['options']>().toEqualTypeOf<{
    sensitivity: number
  }>()
})

it('keeps optional settings when no defaults are declared', () => {
  const legacy = definePlugin({
    name: 'rotate',
    events: [],
    setup() {
      return {
        onFrame() {},
      }
    },
  })
  const configured = definePlugin({
    name: 'rotate',
    events: [],
    defaults: {
      threshold: 3,
    },
    setup() {
      return {
        onFrame() {},
      }
    },
  })

  expectTypeOf<Parameters<typeof legacy.setup>[0]['options']>().toEqualTypeOf<
    GestureOptionsMap['rotate'] | undefined
  >()
  expectTypeOf<
    Parameters<typeof configured.setup>[0]['options']['threshold']
  >().toEqualTypeOf<number>()
})
