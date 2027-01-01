import { expect, expectTypeOf, it, vi } from 'vitest'
import { createSession } from '../../src/core.ts'
import type {
  GestureFrame,
  CoreGestureOptions as SessionOptions,
} from '../../src/core.ts'
import type {
  CoreGestureOptions,
  GestureOptions,
  PinchEvent,
  RotateEvent,
  TwoFingerPanEvent,
  TransformEvent,
} from '../../src/index.ts'
import { createGesture, INPUT_TYPE, normalizeTouch } from '../../src/index.ts'
import type { Matrix, Point } from '../../src/math.ts'
import { getDistance } from '../../src/math.ts'
import { createBasicGesture } from '../../src/recognizers.ts'

it('keeps core options and geometry types compatible across entries', () => {
  expectTypeOf<SessionOptions<string>>().toEqualTypeOf<
    CoreGestureOptions<string>
  >()
  expectTypeOf<SessionOptions<string>>().not.toHaveProperty('onTap')
  expectTypeOf<GestureOptions<string>>().toExtend<SessionOptions<string>>()
  expectTypeOf<GestureFrame['center']>().toEqualTypeOf<Point>()
  expectTypeOf<TransformEvent['matrix']>().toEqualTypeOf<Matrix>()
})

it('preserves native event types and the session contract across public entries', () => {
  const point = {
    identifier: 2,
    clientX: 3,
    clientY: 4,
  }
  const raw = {
    touches: [point],
    changedTouches: [point],
    timeStamp: 0,
    detail: 'demo',
  }
  const onTap = vi.fn<(event: unknown) => void>()
  const gesture = createGesture<typeof raw>({
    onTap,
    onPan(event) {
      expectTypeOf(event.rawEvent).toEqualTypeOf<typeof raw | undefined>()
    },
  })
  const input = normalizeTouch(INPUT_TYPE.start, raw)

  expectTypeOf(gesture.feed(input)).toEqualTypeOf<
    GestureFrame<typeof raw> | undefined
  >()
  expect(createSession().feed(input)?.center).toStrictEqual({
    x: 3,
    y: 4,
  })
  expect(createBasicGesture().feed(input)?.isFirst).toBe(true)
  expect(
    getDistance(
      {
        x: 0,
        y: 0,
      },
      {
        x: 3,
        y: 4,
      },
    ),
  ).toBe(5)
  gesture.feed(
    normalizeTouch(INPUT_TYPE.end, {
      ...raw,
      touches: [],
      timeStamp: 50,
    }),
  )
  expect(onTap).toHaveBeenCalledOnce()
})

it('exposes typed multi-touch events through both factories', () => {
  const values: number[] = []
  const options: GestureOptions<string> = {
    onPinch(event) {
      expectTypeOf(event).toEqualTypeOf<PinchEvent<string>>()
      expectTypeOf(event).not.toHaveProperty('rotation')
      values.push(event.scale)
    },
    onRotate(event) {
      expectTypeOf(event).toEqualTypeOf<RotateEvent<string>>()
      values.push(event.rotation)
    },
    onTwoFingerPan(event) {
      expectTypeOf(event).toEqualTypeOf<TwoFingerPanEvent<string>>()
      values.push(event.movement.x)
    },
    onTransform(event) {
      expectTypeOf(event).toEqualTypeOf<TransformEvent<string>>()
      expectTypeOf(event.rawEvent).toEqualTypeOf<string | undefined>()
      values.push(event.matrix[4])
    },
  }

  for (const factory of [createGesture, createBasicGesture]) {
    const gesture = factory(options)

    gesture.feed({
      type: INPUT_TYPE.start,
      points: [
        {
          id: 1,
          x: 0,
          y: 0,
        },
        {
          id: 2,
          x: 10,
          y: 0,
        },
      ],
      changedPoints: [],
      timeStamp: 0,
    })
    gesture.feed({
      type: 'move',
      points: [
        {
          id: 1,
          x: 20,
          y: 0,
        },
        {
          id: 2,
          x: 20,
          y: 20,
        },
      ],
      changedPoints: [],
      timeStamp: 1,
    })
    gesture.destroy()
  }

  expect(values).toStrictEqual([2, 90, 15, 20, 2, 90, 15, 20])
})

it('keeps implementation helpers out of public entry points', async () => {
  const core = await import('../../src/core.ts')
  const manager = await import('../../src/manager.ts')
  const math = await import('../../src/math.ts')
  const plugin = await import('../../src/plugin.ts')
  const recognizers = await import('../../src/recognizers.ts')

  expect(core).not.toHaveProperty('nextFrame')
  expect(manager).not.toHaveProperty('createComposition')
  expect(manager).not.toHaveProperty('Runtime')
  expect(recognizers).not.toHaveProperty('createContact')
  expect(plugin).toHaveProperty('PLUGIN_PROTOCOL')
  expect(plugin).not.toHaveProperty('CALLBACK_PREFIX')
  expect(plugin).not.toHaveProperty('POINTER_COUNT')
  expect(plugin).not.toHaveProperty('EDGE')
  expect(plugin).not.toHaveProperty('AXIS')
  expect(plugin).not.toHaveProperty('DIRECTION')
  expect(recognizers).not.toHaveProperty('ADVANCED_DEFAULTS')
  expect(manager).not.toHaveProperty('COMPOSITION')
  expect(math).not.toHaveProperty('TURN_DEGREES')
  expect(recognizers).not.toHaveProperty('GESTURE_EVENTS')
  expect(recognizers).not.toHaveProperty('GESTURE_DEFAULTS')
  expect(recognizers).not.toHaveProperty('PHASE_INDEX')
})
