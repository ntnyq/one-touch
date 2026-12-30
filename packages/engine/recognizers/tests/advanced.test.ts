import type { GestureInstance, InputType, TouchPoint } from '@one-touch/core'
import { createManager } from '@one-touch/manager'
import { createGestureDriver, createInput } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import {
  createMultiTap,
  createTwoFingerTap,
  createPressRepeat,
  createEdgeSwipe,
  createMultiFingerSwipe,
  createLongPressPan,
  createDoubleTapPan,
} from '../src/index.ts'

function createPoint(x = 0, id = 1, y = 0) {
  return {
    x,
    id,
    y,
  }
}

function createInputHandler(gesture: GestureInstance) {
  return (
    type: InputType,
    timeStamp: number,
    points: TouchPoint[],
    changedPoints: TouchPoint[] = points,
  ) =>
    gesture.feed(
      createInput(type, {
        timeStamp,
        points,
        changedPoints,
      }),
    )
}

it('matches non-overlapping tap runs and clears pending taps', () => {
  const onMultiTap = vi.fn<(event: unknown) => void>()
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createMultiTap()],
      onMultiTap,
    }),
  )

  function tap(time: number, x = 0) {
    driver.advance(time - driver.clock.getTime())
    driver.tap({
      x,
    })
  }

  tap(0)
  tap(100)
  tap(400)
  tap(500)
  expect(onMultiTap).toHaveBeenCalledTimes(1)
  driver.reset()
  tap(600)
  tap(700, 30)
  tap(800, 30)
  tap(1200, 30)
  expect(onMultiTap).toHaveBeenCalledTimes(1)
  driver.destroy()
})

it('matches the second down and reports motion from that contact only', () => {
  const events: string[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createDoubleTapPan()],
      onDoubleTapPanStart: () => events.push('start'),
      onDoubleTapPan: e => events.push(String(e.movement.y)),
      onDoubleTapPanEnd: () => events.push('end'),
      onDoubleTapPanCancel: () => events.push('cancel'),
    }),
  )

  function drag() {
    driver.tap({
      duration: 20,
    })
    driver.advance(300)
    driver.press({
      id: 2,
      y: 10,
    })
    driver.advance(10)
    driver.move({
      id: 2,
      y: 17,
    })
    driver.advance(20)
    driver.move({
      id: 2,
      y: 18,
    })
  }

  drag()
  driver.advance(50)
  driver.release(2)
  driver.advance(600)
  drag()
  driver.gesture.cancel()
  expect(events).toStrictEqual(['start', '8', 'end', 'start', '8', 'cancel'])
  driver.destroy()
})

it('rejects a first tap that leaves tolerance and comes back', () => {
  const onDoubleTapPan = vi.fn<(event: unknown) => void>()
  const feed = createInputHandler(
    createManager({
      plugins: [createDoubleTapPan()],
      onDoubleTapPan,
    }),
  )

  feed('start', 0, [createPoint()])
  feed('move', 10, [createPoint(12)])
  feed('end', 20, [], [createPoint()])
  feed('start', 30, [createPoint()])
  feed('move', 40, [createPoint(20)])
  expect(onDoubleTapPan).not.toHaveBeenCalled()
})

it('requires overlapping fingers and tracks each tap displacement separately', () => {
  const onTwoFingerTap = vi.fn<(event: unknown) => void>()
  const feed = createInputHandler(
    createManager({
      plugins: [createTwoFingerTap()],
      onTwoFingerTap,
    }),
  )

  for (const dx of [10, 11]) {
    feed('start', 0, [createPoint()])
    feed('start', 20, [createPoint(100, 2), createPoint()])
    feed('move', 30, [createPoint(dx), createPoint(100 - dx, 2)])
    feed('end', 100, [createPoint(100, 2)], [createPoint()])
    feed('end', 250, [], [createPoint(100, 2)])
  }

  expect(onTwoFingerTap).toHaveBeenCalledOnce()
})

it('preserves the full swipe centroid across staggered lifts and rejects opposition', () => {
  const onMultiFingerSwipe = vi.fn<(event: unknown) => void>()
  const feed = createInputHandler(
    createManager({
      plugins: [
        createMultiFingerSwipe({
          pointers: 3,
        }),
      ],
      onMultiFingerSwipe,
    }),
  )

  for (const dx of [40, -40]) {
    feed('start', 0, [createPoint(), createPoint(10, 2), createPoint(20, 3)])
    feed('end', 50, [createPoint(40, 3), createPoint(30, 2)], [createPoint(dx)])
    feed('end', 100, [], [createPoint(60, 3), createPoint(50, 2)])
  }

  expect(onMultiFingerSwipe).toHaveBeenCalledOnce()
  expect(onMultiFingerSwipe).toHaveBeenCalledWith(
    expect.objectContaining({
      center: {
        x: 50,
        y: 0,
      },
      movement: {
        x: 40,
        y: 0,
      },
      velocity: {
        x: 0.4,
        y: 0,
      },
    }),
  )
})

it('rejects contact replacement, extra fingers and cancellation', () => {
  const onTwoFingerTap = vi.fn<(event: unknown) => void>()
  const onMultiFingerSwipe = vi.fn<(event: unknown) => void>()
  const feed = createInputHandler(
    createManager({
      plugins: [
        createTwoFingerTap(),
        createMultiFingerSwipe({
          distance: 0,
          velocity: 0,
        }),
      ],
      onTwoFingerTap,
      onMultiFingerSwipe,
    }),
  )

  for (const points of [
    [createPoint(), createPoint(1, 3)],
    [createPoint(), createPoint(1, 2), createPoint(1, 3)],
  ]) {
    feed('start', 0, [createPoint(), createPoint(1, 2)])
    feed('move', 10, points)
    feed('end', 20, [], points)
  }

  feed('start', 0, [createPoint(), createPoint(1, 2)])
  feed('cancel', 10, [])
  expect(onTwoFingerTap).not.toHaveBeenCalled()
  expect(onMultiFingerSwipe).not.toHaveBeenCalled()
})

it.each([
  ['left', [0, 0, 40, 0]],
  ['right', [100, 0, 60, 0]],
  ['top', [0, 0, 0, 40]],
  ['bottom', [0, 100, 0, 60]],
] as const)(
  'requires inward motion from the %s edge',
  (edge, [x, y, endX, endY]) => {
    const onEdgeSwipe = vi.fn<(event: unknown) => void>()
    const feed = createInputHandler(
      createManager({
        plugins: [
          createEdgeSwipe({
            edge,
            boundary: x + y,
            inset: 0,
          }),
        ],
        onEdgeSwipe,
      }),
    )

    for (const [a, b] of [
      [createPoint(x, 1, y), createPoint(endX, 1, endY)],
      [createPoint(endX, 1, endY), createPoint(x, 1, y)],
      [createPoint(x, 1, y), createPoint(2 * x - endX, 1, 2 * y - endY)],
    ] as const) {
      feed('start', 0, [a])
      feed('end', 100, [], [b])
    }

    expect(onEdgeSwipe).toHaveBeenCalledOnce()
  },
)

it('starts dragging on timeout and cancels on an additional finger', () => {
  const events: string[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createLongPressPan()],
      onLongPressPanStart: () => events.push('start'),
      onLongPressPan: e => events.push(String(e.movement.x)),
      onLongPressPanCancel: () => events.push('cancel'),
      onLongPressPanEnd: () => events.push('end'),
    }),
  )

  driver.press()
  driver.advance(10)
  driver.move({
    x: 12,
  })
  driver.advance(500)
  driver.release()
  driver.advance(90)
  driver.press()
  driver.advance(510)
  driver.move({
    x: 42,
  })
  driver.advance(10)
  driver.press({
    id: 2,
  })
  driver.advance(10)
  driver.release([1, 2])
  driver.destroy()
  expect(events).toStrictEqual(['start', '42', 'cancel'])
})

it.each(['cancel', 'reset', 'destroy'] as const)(
  'clears all repeating timers on %s',
  method => {
    const onPressRepeat = vi.fn<(event: unknown) => void>()
    const driver = createGestureDriver(clock =>
      createManager({
        clock,
        plugins: [
          createPressRepeat({
            delay: 0,
            interval: 20,
          }),
        ],
        onPressRepeat,
      }),
    )

    driver.press()
    driver.advance(41)
    driver.gesture[method]()
    driver.advance(100)
    expect(onPressRepeat).toHaveBeenCalledTimes(3)
    expect(driver.clock.getPendingCount()).toBe(0)
    driver.destroy()
  },
)

it('rejects invalid counts and repeat periods at setup', () => {
  for (const plugin of [
    createMultiTap({
      count: 0,
    }),
    createMultiFingerSwipe({
      pointers: 1,
    }),
    createPressRepeat({
      interval: 0,
    }),
  ]) {
    expect(() =>
      createManager({
        plugins: [plugin],
      }),
    ).toThrow(RangeError)
  }
})
