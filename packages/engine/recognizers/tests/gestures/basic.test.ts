import { createGestureDriver } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import { createBasicGesture } from '../../src/index.ts'
import { createSingleContact } from '../singleContact.ts'

it('emits immediate taps, suppresses singles for a pair and times the third independently', () => {
  const onTap = vi.fn<(event: unknown) => void>()
  const onSingleTap = vi.fn<(event: unknown) => void>()
  const onDoubleTap = vi.fn<(event: unknown) => void>()
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onTap,
      onSingleTap,
      onDoubleTap,
    }),
  )

  driver.tap({
    duration: 50,
  })
  driver.advance(50)
  driver.tap({
    duration: 50,
  })
  driver.advance(50)
  driver.tap({
    duration: 50,
  })
  expect(onTap).toHaveBeenCalledTimes(3)
  expect(onDoubleTap).toHaveBeenCalledOnce()
  driver.advance(299)
  expect(onSingleTap).not.toHaveBeenCalled()
  driver.advance(1)
  expect(onSingleTap).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      timeStamp: 250,
    }),
  )
  driver.destroy()
})

it.each([
  [301, 0],
  [150, 25],
])('rejects a double tap with gap %i and distance %i', (gap, x) => {
  const onSingleTap = vi.fn<(event: unknown) => void>()
  const onDoubleTap = vi.fn<(event: unknown) => void>()
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onSingleTap,
      onDoubleTap,
    }),
  )

  driver.tap({
    duration: 20,
  })
  driver.advance(gap - 20)
  driver.tap({
    x,
    duration: 20,
  })
  driver.advance(300)
  expect(onSingleTap).toHaveBeenCalledTimes(2)
  expect(onDoubleTap).not.toHaveBeenCalled()
  driver.destroy()
})

it.each(['cancel', 'disable', 'reset', 'destroy'] as const)(
  '%s clears both timers',
  method => {
    const callback = vi.fn<(event: unknown) => void>()
    const driver = createGestureDriver(clock =>
      createBasicGesture({
        clock,
        onSingleTap: callback,
        onLongPress: callback,
      }),
    )

    driver.tap()
    driver.advance(10)
    driver.press()
    expect(driver.clock.getPendingCount()).toBe(2)
    driver.gesture[method]()
    expect(driver.clock.getPendingCount()).toBe(0)
    driver.clock.advance(500)
    expect(callback).not.toHaveBeenCalled()
    driver.destroy()
  },
)
it('uses the latest hold frame and rejects a press that left its tolerance', () => {
  const onLongPress = vi.fn<(event: unknown) => void>()
  const onTap = vi.fn<(event: unknown) => void>()
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onLongPress,
      onTap,
      pan: {
        threshold: 20,
      },
    }),
  )

  driver.press()
  driver.advance(10)
  driver.move({
    x: 11,
  })
  driver.advance(10)
  driver.move({
    x: 0,
  })
  driver.advance(500)
  driver.release()
  expect(onLongPress).not.toHaveBeenCalled()
  driver.advance(80)
  driver.press()
  driver.advance(50)
  driver.move({
    x: 4,
  })
  driver.advance(449)
  expect(onLongPress).not.toHaveBeenCalled()
  driver.advance(1)
  expect(onLongPress).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      timeStamp: 650,
    }),
  )
  driver.advance(100)
  driver.release()
  expect(onTap).not.toHaveBeenCalled()
  driver.destroy()
})

it('tracks pan thresholds, per-frame movement and swipe speed', () => {
  const onPanStart = vi.fn<(event: unknown) => void>()
  const onPan = vi.fn<(event: unknown) => void>()
  const onPanEnd = vi.fn<(event: unknown) => void>()
  const onSwipe = vi.fn<(event: unknown) => void>()
  const { feed } = createBasicGesture({
    onPanStart,
    onPan,
    onPanEnd,
    onSwipe,
  })

  feed(createSingleContact('start', 0))
  feed(createSingleContact('move', 10, 7))
  expect(onPan).not.toHaveBeenCalled()
  feed(createSingleContact('move', 20, 8))
  expect(onPanStart).toHaveBeenCalledOnce()
  expect(onPan).toHaveBeenCalledWith(
    expect.objectContaining({
      delta: {
        x: 1,
        y: 0,
      },
      movement: {
        x: 8,
        y: 0,
      },
    }),
  )
  feed(createSingleContact('end', 100, 30))
  expect(onPanEnd).toHaveBeenCalledOnce()
  expect(onSwipe).toHaveBeenCalledWith(
    expect.objectContaining({
      velocity: {
        x: 0.3,
        y: 0,
      },
    }),
  )
})

it.each([
  [101, 30],
  [501, 200],
  [0, 40],
  [10, 29],
])('rejects a swipe of %i ms and %i px', (duration, x) => {
  const onSwipe = vi.fn<(event: unknown) => void>()
  const { feed } = createBasicGesture({
    onSwipe,
  })

  feed(createSingleContact('start', 0))
  feed(createSingleContact('end', duration, x))
  expect(onSwipe).not.toHaveBeenCalled()
})

it('cancels a pan on a second contact while preserving multi-touch input', () => {
  const onPanCancel = vi.fn<(event: unknown) => void>()
  const onPanEnd = vi.fn<(event: unknown) => void>()
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onPanCancel,
      onPanEnd,
    }),
  )

  driver.press()
  driver.advance(10)
  driver.move({
    x: 10,
  })
  driver.advance(10)
  driver.press({
    id: 2,
    x: 30,
  })
  expect(driver.gesture.getState()?.points).toHaveLength(2)
  driver.advance(10)
  driver.release([1, 2])
  expect(onPanCancel).toHaveBeenCalledOnce()
  expect(onPanEnd).not.toHaveBeenCalled()
  driver.destroy()
})

it('clears a second pending tap when the first callback destroys the session', () => {
  const onSingleTap = vi.fn<() => void>(() => driver.gesture.destroy())
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onSingleTap,
    }),
  )

  driver.tap({
    duration: 50,
  })
  driver.advance(50)
  driver.tap({
    duration: 50,
    x: 100,
  })
  expect(driver.clock.getPendingCount()).toBe(0)
  expect(onSingleTap).toHaveBeenCalledOnce()
  driver.destroy()
})

it('honors custom tap duration and movement thresholds', () => {
  const onTap = vi.fn<(event: unknown) => void>()
  const { feed } = createBasicGesture({
    onTap,
    tap: {
      maxDuration: 60,
      tolerance: 3,
    },
  })

  feed(createSingleContact('start', 0))
  feed(createSingleContact('end', 60, 3))
  feed(createSingleContact('start', 100))
  feed(createSingleContact('end', 161, 3))
  feed(createSingleContact('start', 200))
  feed(createSingleContact('end', 250, 4))
  expect(onTap).toHaveBeenCalledOnce()
})

it('starts a new tap sequence after resetting a binding during a press', () => {
  const events: string[] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onSingleTap: () => events.push('single'),
      onDoubleTap: () => events.push('double'),
      onLongPress: () => events.push('hold'),
    }),
  )

  driver.tap({
    duration: 20,
  })
  driver.advance(10)
  driver.press()
  driver.reset()
  driver.advance(10)
  driver.tap()
  driver.advance(300)
  expect(events).toStrictEqual(['single'])
  driver.destroy()
})

it('accepts a tap at the default duration limit and rejects a longer tap', () => {
  const onTap = vi.fn<(event: unknown) => void>()
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onTap,
    }),
  )

  driver.tap({
    duration: 250,
  })
  expect(onTap).toHaveBeenCalledTimes(1)

  driver.advance(50)
  driver.tap({
    duration: 251,
  })
  expect(onTap).toHaveBeenCalledTimes(1)
  driver.destroy()
})

it('routes a pending confirmation to the replacement subscriber', () => {
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
    }),
  )
  const manager = driver.gesture
  const log: string[] = []
  const stop = manager.subscribe('singleTap', () => log.push('old'))

  driver.tap({
    duration: 30,
  })
  stop()
  manager.subscribe('singleTap', () => log.push('new'))
  driver.advance(300)
  expect(log).toStrictEqual(['new'])
  driver.destroy()
})

it('reports a tap threshold failure without scheduling unobserved gestures', () => {
  const entries: unknown[] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      trace: entry => entries.push(entry),
    }),
  )

  driver.press()
  driver.advance(5)
  driver.move({
    x: 20,
  })
  driver.advance(5)
  driver.release()
  expect(entries).toContainEqual({
    kind: 'failure',
    plugin: 'tap',
    reason: 'Tap movement exceeded tolerance',
    timeStamp: 5,
  })
  expect(driver.clock.getPendingCount()).toBe(0)

  driver.destroy()
})

it('measures thresholds and movement in scene units', () => {
  const moves: number[] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      mapPoint({ x, y }) {
        return {
          x: x / 2,
          y,
        }
      },
      pan: {
        threshold: 8,
      },
      onPan: event => moves.push(event.movement.x),
    }),
  )

  driver.press()
  driver.advance(8)
  driver.move({
    x: 12,
  })
  expect(moves).toStrictEqual([])
  driver.advance(8)
  driver.move({
    x: 16,
  })
  expect(moves).toStrictEqual([8])

  driver.destroy()
})
