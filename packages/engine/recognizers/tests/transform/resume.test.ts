import type { InputType, TouchPoint } from '@one-touch/core'
import { createManager } from '@one-touch/manager'
import { createTestClock } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import { createBasicGesture, createPan } from '../../src/index.ts'
import type { MotionEvent } from '../../src/index.ts'

function point(id: number, x: number, y = 0) {
  return {
    id,
    x,
    y,
  }
}

function input(
  type: InputType,
  timeStamp: number,
  points: TouchPoint[],
  changedPoints = points,
) {
  return {
    type,
    timeStamp,
    points,
    changedPoints,
  }
}

const a = point(1, 0)
const b = point(2, 100)
const c = point(3, 300)

it.each(['end', 'cancel'] as const)(
  'rebases pan motion, velocity and activation delay after %s',
  phase => {
    const log: string[] = []
    const moves: MotionEvent[] = []
    const clock = createTestClock()
    const unexpected = vi.fn<() => void>()
    const gesture = createBasicGesture({
      clock,
      pointerCancel: 'contact',
      pan: {
        resumeAfterMultiTouch: true,
        activationDelay: 20,
        threshold: 8,
      },
      onPinchEnd: () => log.push('end'),
      onPinchCancel: () => log.push('cancel'),
      onPanStart: () => log.push('panStart'),
      onPan: event => moves.push(event),
      onPanEnd: () => log.push('panEnd'),
      onTap: unexpected,
      onDoubleTap: unexpected,
      onLongPress: unexpected,
      onSwipe: unexpected,
    })

    gesture.feed(input('start', 0, [a]))
    gesture.feed(input('start', 10, [a, b], [b]))
    gesture.feed(input('move', 50, [a, point(2, 200)]))
    const transition = gesture.feed(input(phase, 100, [point(2, 210)], [a]))

    expect(transition?.isLast).toBe(false)
    expect(gesture.getState()).toBe(transition)
    expect(log).toStrictEqual([phase])
    gesture.feed(input('move', 110, [point(2, 220)]))
    expect(moves).toHaveLength(0)
    gesture.feed(input('move', 120, [point(2, 230)]))
    expect(moves).toHaveLength(1)
    expect(moves[0]).toMatchObject({
      duration: 20,
      movement: {
        x: 20,
        y: 0,
      },
      delta: {
        x: 10,
        y: 0,
      },
      velocity: {
        x: 1,
        y: 0,
      },
      releaseVelocity: {
        x: 1,
        y: 0,
      },
    })
    expect(gesture.getState()?.duration).toBe(120)
    gesture.feed(input('end', 130, [], [point(2, 280)]))
    expect(log).toStrictEqual([phase, 'panStart', 'panEnd'])
    clock.advance(1000)
    expect(unexpected).not.toHaveBeenCalled()
    gesture.destroy()
  },
)

it('keeps both opt-ins independent and never treats a surviving contact as a new press', () => {
  const unexpected = vi.fn<() => void>()
  const clock = createTestClock()
  const gesture = createBasicGesture({
    clock,
    pointerCancel: 'contact',
    onPanStart: unexpected,
    onTap: unexpected,
    onLongPress: unexpected,
  })

  gesture.feed(input('start', 0, [a, b]))
  gesture.feed(input('cancel', 10, [a], [b]))
  expect(gesture.getState()?.points).toStrictEqual([a])
  gesture.feed(input('move', 30, [point(1, 40)]))
  gesture.feed(input('end', 40, [], [point(1, 40)]))
  gesture.updateOptions({
    pan: {
      resumeAfterMultiTouch: true,
    },
  })
  gesture.feed(input('start', 50, [a, b]))
  gesture.feed(input('end', 60, [a], [b]))
  clock.advance(1000)
  gesture.feed(input('end', 70, [], [a]))
  expect(unexpected).not.toHaveBeenCalled()
  gesture.destroy()
})

it('restarts axis selection on repeated transitions and ends on explicit cancel', () => {
  const log: string[] = []
  const gesture = createManager({
    plugins: [
      createPan({
        resumeAfterMultiTouch: true,
        shouldLockAxis: true,
      }),
    ],
    onPanStart: event => log.push(event.axis),
    onPanCancel: () => log.push('cancel'),
  })

  gesture.feed(input('start', 0, [a]))
  gesture.feed(input('move', 10, [point(1, 30)]))
  gesture.feed(input('start', 20, [a, b], [b]))
  gesture.feed(input('start', 30, [a, b, c], [c]))
  gesture.feed(input('end', 40, [b, c], [a]))
  gesture.feed(input('end', 50, [c], [b]))
  gesture.feed(input('move', 60, [point(3, 300, 12)]))
  gesture.feed(input('start', 70, [c, a], [a]))
  gesture.feed(input('end', 80, [a], [c]))
  gesture.feed(input('move', 90, [point(1, 10)]))
  gesture.cancel()
  expect(log).toStrictEqual(['x', 'cancel', 'y', 'cancel', 'x', 'cancel'])
  expect(gesture.getState()).toBeUndefined()
  gesture.destroy()
})

it('keeps the allowed primary drag and rebases only when that primary leaves', () => {
  const moves: number[] = []
  const onPanCancel = vi.fn<() => void>()
  const gesture = createBasicGesture({
    pointerCancel: 'contact',
    pan: {
      maxPointers: 2,
      resumeAfterMultiTouch: true,
    },
    onPan: event => moves.push(event.movement.x),
    onPanCancel,
  })

  gesture.feed(input('start', 0, [a]))
  const moved = point(1, 20)

  gesture.feed(input('move', 10, [moved]))
  gesture.feed(input('start', 20, [moved, b], [b]))
  gesture.feed(input('cancel', 30, [moved], [b]))
  gesture.feed(input('move', 40, [point(1, 30)]))
  expect(onPanCancel).not.toHaveBeenCalled()
  gesture.feed(input('start', 50, [point(1, 30), c], [c]))
  gesture.feed(input('cancel', 60, [c], [point(1, 30)]))
  gesture.feed(input('move', 70, [point(3, 310)]))
  expect(moves).toStrictEqual([20, 30, 10])
  expect(onPanCancel).toHaveBeenCalledOnce()
  gesture.destroy()
})

it('requires an explicit resume option after a normal lift and a scoped policy after cancellation', () => {
  const onPan = vi.fn<() => void>()
  const gesture = createBasicGesture({
    onPan,
  })

  gesture.feed(input('start', 0, [a, b]))
  gesture.feed(input('end', 5, [b], [a]))
  gesture.feed(input('move', 10, [point(2, 140)]))
  gesture.feed(input('end', 15, [], [point(2, 140)]))
  gesture.updateOptions({
    pan: {
      resumeAfterMultiTouch: true,
    },
  })
  gesture.feed(input('start', 20, [a, b]))
  gesture.feed(input('cancel', 25, [b], [a]))
  expect(gesture.getState()).toBeUndefined()
  gesture.feed(input('move', 30, [point(2, 140)]))
  expect(onPan).not.toHaveBeenCalled()
  gesture.destroy()
})

it('ignores a replacement identifier and honors a fresh drag threshold after a genuine lift', () => {
  const moves: number[] = []
  const gesture = createBasicGesture({
    pan: {
      resumeAfterMultiTouch: true,
      threshold: 8,
    },
    onPan: event => moves.push(event.movement.x),
  })

  gesture.feed(input('start', 0, [a, b]))
  gesture.feed(input('end', 10, [c], [a, b]))
  gesture.feed(input('move', 20, [point(3, 400)]))
  gesture.feed(input('end', 30, [], [c]))
  gesture.feed(input('start', 40, [a, b]))
  gesture.feed(input('end', 50, [b], [a]))
  gesture.feed(input('move', 60, [point(2, 107)]))
  gesture.feed(input('move', 70, [point(2, 108)]))
  expect(moves).toStrictEqual([8])
  gesture.destroy()
})

it('rejects non-boolean pan continuation options at installation', () => {
  expect(() =>
    createBasicGesture({
      pan: {
        // @ts-expect-error Verify callers without TypeScript validation.
        resumeAfterMultiTouch: 1,
      },
    }),
  ).toThrow(TypeError)
})
