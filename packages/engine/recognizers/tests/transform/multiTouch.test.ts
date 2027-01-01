import type { InputType, TouchPoint } from '@one-touch/core'
import type { GestureTrace } from '@one-touch/manager'
import {
  createInput as createGestureInput,
  createGestureDriver,
} from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import { createBasicGesture } from '../../src/index.ts'
import type { TransformEvent } from '../../src/index.ts'

function createPoint(id: number, x: number, y = 0) {
  return {
    id,
    x,
    y,
  }
}

function createInput(
  type: InputType,
  timeStamp: number,
  ...points: TouchPoint[]
) {
  return createGestureInput(type, {
    timeStamp,
    points,
    changedPoints: [],
  })
}

const a = createPoint(1, 0)
const b = createPoint(2, 10)

it('tracks one continuous mapping across addition, reordered input, replacement and lift', () => {
  const events: TransformEvent[] = []
  const onTransformStart = vi.fn<(event: unknown) => void>()
  const onTransformEnd = vi.fn<(event: unknown) => void>()
  const { feed } = createBasicGesture({
    onTransformStart,
    onTransformEnd,
    onTransform: event => events.push(event),
  })

  feed(createInput('start', 0, a))
  feed(createInput('move', 1, createPoint(1, 5)))
  feed(createInput('start', 2, createPoint(1, 5), createPoint(2, 15)))
  feed(createInput('move', 3, createPoint(2, 30), createPoint(1, 10)))
  feed(createInput('move', 4, createPoint(3, 100), createPoint(1, 10)))
  feed(createInput('end', 5, createPoint(3, 100)))
  feed(createInput('move', 6, createPoint(3, 101, 4)))
  feed(createInput('end', 7))
  expect(onTransformStart).toHaveBeenCalledOnce()
  expect(events.map(e => e.matrix)).toStrictEqual([
    [1, 0, 0, 1, 5, 0],
    [1, 0, 0, 1, 5, 0],
    [2, 0, 0, 2, 10, 0],
    [2, 0, 0, 2, 10, 0],
    [2, 0, 0, 2, 10, 0],
    [2, 0, 0, 2, 11, 4],
  ])
  expect(events[3]).toMatchObject({
    deltaScale: 1,
    deltaRotation: 0,
    delta: {
      x: 0,
      y: 0,
    },
  })
  expect(onTransformEnd).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      scale: 2,
      translation: {
        x: 16,
        y: 4,
      },
      matrix: [2, 0, 0, 2, 11, 4],
    }),
  )
})

it.each([1, -1])('unwraps multiple turns in direction %i', direction => {
  const turns: number[] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onRotate(event) {
        expect(event.deltaRotation).toBeCloseTo(45 * direction)
        turns.push(event.rotation)
      },
    }),
  )

  function getRotatedPoint(i: number) {
    const radians = ((170 + direction * i * 45) * Math.PI) / 180

    return createPoint(2, Math.cos(radians), Math.sin(radians))
  }

  driver.press([a, getRotatedPoint(0)])

  for (let i = 1; i <= 16; i++) {
    driver.advance(1)
    driver.move(getRotatedPoint(i))
  }

  expect(turns).toHaveLength(16)
  expect(turns.at(-1)).toBeCloseTo(720 * direction)
  driver.destroy()
})

it('rebases after overlap and near-zero separation without losing prior scale', () => {
  const scales: number[] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onTransform(event) {
        expect(event.matrix.every(Number.isFinite)).toBe(true)
        expect(event.rotation).toBe(0)
        scales.push(event.scale)
      },
    }),
  )

  driver.press([a, createPoint(2, 0)])
  driver.advance(1)

  for (const x of [10, 20, 0, 1e-9, -10, -15]) {
    driver.move(createPoint(2, x))
  }

  expect(scales).toStrictEqual([1, 2, 2, 2, 2, 3])
  driver.destroy()
})

it('applies pinch limits to cumulative and frame scales and resets a replaced pair', () => {
  const values: number[][] = []
  const onPinchStart = vi.fn<(event: unknown) => void>()
  const onPinchCancel = vi.fn<(event: unknown) => void>()
  const onPinchEnd = vi.fn<(event: unknown) => void>()
  const { feed } = createBasicGesture({
    pinch: {
      minScale: 0.5,
      maxScale: 2,
    },
    onPinchStart,
    onPinchCancel,
    onPinchEnd,
    onPinch: event => values.push([event.scale, event.deltaScale]),
  })

  feed(createInput('start', 0, a, b))
  feed(createInput('move', 1, a, createPoint(2, 10.1)))
  feed(createInput('move', 2, a, createPoint(2, 30)))
  feed(createInput('move', 3, a, createPoint(2, 40)))
  feed(createInput('move', 4, a, createPoint(2, 2)))
  feed(createInput('move', 5, a, createPoint(3, 100)))
  feed(createInput('move', 6, a, createPoint(3, 150)))
  feed(createInput('end', 7, a))
  expect(onPinchStart).toHaveBeenCalledTimes(2)
  expect(onPinchCancel).toHaveBeenCalledOnce()
  expect(onPinchEnd).toHaveBeenCalledOnce()
  expect(values).toStrictEqual([
    [2, 2 / 1.01],
    [2, 1],
    [0.5, 0.25],
    [1.5, 1.5],
  ])
})

it('measures pan velocity from pair formation and starts independent gestures on their thresholds', () => {
  const order: string[] = []
  const { feed } = createBasicGesture({
    rotate: {
      threshold: 90,
    },
    onRotateStart: () => order.push('rotate start'),
    onRotate: () => order.push('rotate'),
    onRotateEnd: () => order.push('rotate end'),
    onTwoFingerPanStart: () => order.push('pan start'),
    onTwoFingerPan(event) {
      expect(event.velocity.x).toBe(2)
      expect(event.delta.x).toBe(6)
      order.push('pan')
    },
    onTwoFingerPanEnd: () => order.push('pan end'),
  })

  feed(createInput('start', 0, a))
  feed(createInput('start', 50, a, b))
  feed(createInput('move', 51, createPoint(1, 2), createPoint(2, 12)))
  feed(createInput('move', 54, createPoint(1, 13, -5), createPoint(2, 13, 5)))
  feed(createInput('end', 55, a))
  expect(order).toStrictEqual([
    'rotate start',
    'rotate',
    'pan start',
    'pan',
    'rotate end',
    'pan end',
  ])
})

it('cancels on a third contact and restarts within the specified range', () => {
  const order: string[] = []
  const gesture = createBasicGesture({
    transform: {
      minPointers: 2,
    },
    onTransformStart: () => order.push('start'),
    onTransformCancel: () => order.push('cancel'),
    onRotateCancel: () => order.push('rotate'),
    onTwoFingerPanCancel: () => order.push('pan'),
  })

  gesture.feed(createInput('start', 0, a))
  gesture.feed(createInput('start', 1, a, b))
  gesture.feed(createInput('move', 2, a, createPoint(2, 0, 30)))
  gesture.feed(createInput('start', 3, a, b, createPoint(3, 5)))
  gesture.feed(createInput('end', 4, a, b))
  gesture.disable()
  expect(order).toStrictEqual([
    'start',
    'rotate',
    'pan',
    'cancel',
    'start',
    'cancel',
  ])
})

it('restarts discontinuous transforms and silently clears state on reset and destroy', () => {
  const onTransformStart = vi.fn<(event: unknown) => void>()
  const onTransformCancel = vi.fn<(event: unknown) => void>()
  const onTransformEnd = vi.fn<(event: unknown) => void>()
  const gesture = createBasicGesture({
    transform: {
      shouldPreserveMotion: false,
    },
    onTransformStart,
    onTransformCancel,
    onTransformEnd,
  })

  gesture.feed(createInput('start', 0, a))
  gesture.feed(createInput('move', 1, createPoint(1, 30)))
  gesture.feed(createInput('start', 2, a, b))
  gesture.feed(createInput('end', 3, a))
  gesture.reset()
  gesture.feed(createInput('start', 4, a))
  gesture.destroy()
  expect(onTransformStart).toHaveBeenCalledTimes(4)
  expect(onTransformStart).toHaveBeenNthCalledWith(
    3,
    expect.objectContaining({
      matrix: [1, 0, 0, 1, 0, 0],
    }),
  )
  expect(onTransformCancel).toHaveBeenCalledOnce()
  expect(onTransformEnd).toHaveBeenCalledOnce()
})

it('stops dispatching the current frame when a start handler resets the session', () => {
  const unexpected = vi.fn<(event: unknown) => void>()
  const gesture = createBasicGesture({
    onPinchStart: () => gesture.reset(),
    onPinch: unexpected,
    onRotate: unexpected,
    onTwoFingerPan: unexpected,
    onTransform: unexpected,
  })

  gesture.feed(createInput('start', 0, a, b))
  gesture.feed(createInput('move', 1, a, createPoint(2, 0, 30)))
  expect(unexpected).not.toHaveBeenCalled()
  expect(gesture.getState()).toBeUndefined()
})

it.each([1, -1])(
  'activates pinch at exactly 25 percent in direction %i and stays active on return',
  direction => {
    const starts: number[] = []
    const changes: number[][] = []
    const driver = createGestureDriver(clock =>
      createBasicGesture({
        clock,
        pinch: {
          threshold: 0.25,
        },
        onPinchStart: event => starts.push(event.scale),
        onPinch: event => changes.push([event.scale, event.deltaScale]),
      }),
    )
    const target = 1 + direction / 4

    driver.press([a, createPoint(2, 8)])
    driver.advance(1)
    driver.move(createPoint(2, 8 + direction))
    expect(changes).toHaveLength(0)
    driver.advance(1)
    driver.move(createPoint(2, 8 * target))
    driver.advance(1)
    driver.move(createPoint(2, 8))
    expect(starts).toStrictEqual([target])
    expect(changes).toStrictEqual([
      [target, target / (1 + direction / 8)],
      [1, 1 / target],
    ])
    driver.destroy()
  },
)

it('preserves signed half turns and ignores array order when the same contacts move', () => {
  const changes: number[][] = []
  const starts: number[] = []
  const { feed } = createBasicGesture({
    rotate: {
      threshold: 180,
    },
    onRotateStart: event => starts.push(event.rotation),
    onRotate: event => changes.push([event.rotation, event.deltaRotation]),
  })

  feed(createInput('start', 0, a, b))
  feed(createInput('move', 1, b, a))
  feed(createInput('move', 2, createPoint(2, -10), a))
  feed(createInput('move', 3, a, b))
  expect(starts).toStrictEqual([180])
  expect(changes).toStrictEqual([
    [180, 180],
    [0, -180],
  ])
})

it('uses diagonal pan distance, zero velocity at equal timestamps and signed return deltas', () => {
  const starts: number[] = []
  const samples: number[][] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      twoFingerPan: {
        threshold: 5,
      },
      onTwoFingerPanStart: event => starts.push(event.timeStamp),
      onTwoFingerPan({ movement, delta, velocity }) {
        samples.push([
          movement.x,
          movement.y,
          delta.x,
          delta.y,
          velocity.x,
          velocity.y,
        ])
      },
    }),
  )

  driver.advance(10)
  driver.press([a, b])
  driver.move([createPoint(1, 3, 3), createPoint(2, 13, 3)])
  expect(samples).toHaveLength(0)
  driver.move([createPoint(1, 3, 4), createPoint(2, 13, 4)])
  driver.advance(2)
  driver.move([createPoint(1, -1, -2), createPoint(2, 9, -2)])
  expect(starts).toStrictEqual([10])
  expect(samples).toStrictEqual([
    [3, 4, 0, 1, 0, 0],
    [-1, -2, -4, -6, -0.5, -1],
  ])
  driver.destroy()
})

it('ignores duplicate starts and measures the replacement pair from its own baseline', () => {
  const phases: string[] = []
  const velocity: number[] = []
  const { feed } = createBasicGesture({
    transform: {
      maxPointers: 1,
    },
    onTransformStart: () => phases.push('transform'),
    onTwoFingerPanStart: () => phases.push('start'),
    onTwoFingerPanCancel: () => phases.push('cancel'),
    onTwoFingerPanEnd: () => phases.push('end'),
    onTwoFingerPan(event) {
      velocity.push(event.velocity.x)
    },
  })

  feed(createInput('start', 0, a, b))
  feed(createInput('move', 2, createPoint(1, 10), createPoint(2, 20)))
  feed(createInput('start', 3, createPoint(2, 20), createPoint(1, 10)))
  feed(createInput('move', 4, createPoint(1, 10), createPoint(3, 100)))
  feed(createInput('move', 5, createPoint(1, 17), createPoint(3, 107)))
  feed(createInput('move', 8, createPoint(1, 18), createPoint(3, 108)))
  feed(createInput('end', 9))
  expect(phases).toStrictEqual(['start', 'cancel', 'start', 'end'])
  expect(velocity).toStrictEqual([5, 2])
})

it('stops pan and transform updates when rotation cancels the session', () => {
  const phases: string[] = []
  const gesture = createBasicGesture({
    onRotate() {
      phases.push('rotate')
      gesture.cancel()
    },
    onRotateCancel: () => phases.push('rotate cancel'),
    onTwoFingerPan: () => phases.push('pan'),
    onTransform: () => phases.push('transform'),
    onTransformCancel: () => phases.push('transform cancel'),
  })

  gesture.feed(createInput('start', 0, a, b))
  gesture.feed(createInput('move', 1, a, createPoint(2, 0, 30)))
  expect(phases).toStrictEqual(['rotate', 'rotate cancel', 'transform cancel'])
  expect(gesture.getState()).toBeUndefined()
})

it('measures at the minimum separation and rebases below it without a spurious half turn', () => {
  const samples: number[][] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onTransform({ scale, deltaScale, rotation }) {
        samples.push([scale, deltaScale, rotation])
      },
    }),
  )

  driver.press([a, createPoint(2, 1e-6)])
  driver.advance(1)
  driver.move(createPoint(2, 2e-6))
  driver.advance(1)
  driver.move(createPoint(2, -0.99e-6))
  driver.advance(1)
  driver.move(createPoint(2, -1e-6))
  driver.advance(1)
  driver.move(createPoint(2, -3e-6))
  expect(samples).toStrictEqual([
    [2, 2, 0],
    [2, 1, 0],
    [2, 1, 0],
    [6, 3, 0],
  ])
  driver.destroy()
})

it('restarts discontinuous transforms on identifier replacement even when the count stays at two', () => {
  const phases: string[] = []
  const { feed } = createBasicGesture({
    transform: {
      shouldPreserveMotion: false,
    },
    onTransformStart(event) {
      expect(event.matrix).toStrictEqual([1, 0, 0, 1, 0, 0])
      phases.push('start')
    },
    onTransformCancel(event) {
      expect(event.scale).toBe(2)
      phases.push('cancel')
    },
    onTransform: event => phases.push(`scale ${event.scale}`),
  })

  feed(createInput('start', 0, a, b))
  feed(createInput('move', 1, createPoint(2, 20), a))
  feed(createInput('move', 2, a, createPoint(3, 100)))
  feed(createInput('move', 3, a, createPoint(3, 50)))
  expect(phases).toStrictEqual([
    'start',
    'scale 2',
    'cancel',
    'start',
    'scale 0.5',
  ])
})

it('preserves motion when a lone transform listener replaces itself', () => {
  const events: TransformEvent[] = []
  const next = vi.fn<(event: TransformEvent) => void>()
  const gesture = createBasicGesture()
  const stop = gesture.subscribe('transform', event => {
    events.push(event)
    stop()
    gesture.subscribe('transform', next)
  })

  gesture.feed(createInput('start', 0, a))
  gesture.feed(createInput('move', 10, createPoint(1, 5)))
  expect(next).not.toHaveBeenCalled()
  gesture.feed(createInput('move', 20, createPoint(1, 15)))
  expect(events).toHaveLength(1)
  expect(next).toHaveBeenCalledOnce()
  expect(next.mock.calls[0]?.[0]).toMatchObject({
    movement: {
      x: 15,
      y: 0,
    },
    delta: {
      x: 10,
      y: 0,
    },
    matrix: [1, 0, 0, 1, 15, 0],
  })
  gesture.destroy()
})

function observeSecondTransform(subscribe: () => void) {
  return (entry: GestureTrace) => {
    if (
      entry.kind === 'event'
      && entry.event === 'transform'
      && entry.timeStamp === 20
    ) {
      subscribe()
    }
  }
}

it('allows trace to subscribe to the current transform after unobserved moves', () => {
  const events: TransformEvent[] = []
  const gesture = createBasicGesture({
    trace: observeSecondTransform(() => {
      gesture.subscribe('transform', event => events.push(event))
    }),
  })

  gesture.feed(createInput('start', 0, a))
  gesture.feed(createInput('move', 10, createPoint(1, 5)))
  gesture.feed(createInput('move', 20, createPoint(1, 15)))
  expect(events).toHaveLength(1)
  expect(events[0]).toMatchObject({
    delta: {
      x: 10,
      y: 0,
    },
    velocity: {
      x: 0.75,
      y: 0,
    },
    matrix: [1, 0, 0, 1, 15, 0],
  })
  gesture.destroy()
})
