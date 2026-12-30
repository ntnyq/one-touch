import { it, expect, expectTypeOf } from 'vitest'
import type {
  GestureCallbacks,
  GestureEventMap,
  GestureOptionsMap,
  MotionEvent,
  AdvancedOptions,
  Edge,
} from '../src/index.ts'
import {
  EDGE,
  defineRecognizer,
  definePlugin,
  PLUGIN_PROTOCOL,
} from '../src/index.ts'

const custom = defineRecognizer({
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

it('keeps literal names and the same protocol for custom recognizers and observers', () => {
  expect(custom.protocol).toBe(PLUGIN_PROTOCOL)
  expect(defineRecognizer).toBe(definePlugin)
  expectTypeOf(custom.name).toEqualTypeOf<'custom'>()
  expectTypeOf(custom.events).toEqualTypeOf<readonly 'tap'[]>()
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
