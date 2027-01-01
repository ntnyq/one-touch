import { createSession } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import { createBasicGesture } from '@one-touch/recognizers'
import { expect, it, vi } from 'vitest'
import {
  createGestureDriver,
  createInput,
  createTestClock,
} from '../src/index.ts'

it('orders nested deadlines before input and limits runaway schedules', () => {
  const clock = createTestClock()
  const events: number[] = []
  const cancel = clock.schedule(1, () => events.push(-1))

  clock.schedule(2, () => {
    events.push(clock.getTime())
    clock.schedule(0, () => events.push(4))
  })
  clock.schedule(2, () => events.push(3))
  cancel()
  cancel()
  clock.advance(5)
  expect(events).toStrictEqual([2, 3, 4])
  expect(clock.getTime()).toBe(5)

  for (const delay of [-1, Infinity, NaN]) {
    expect(() => clock.advance(delay)).toThrow(RangeError)
    expect(() => clock.schedule(delay, () => {})).toThrow(RangeError)
  }

  function rescheduleImmediately() {
    clock.schedule(0, rescheduleImmediately)
  }

  rescheduleImmediately()
  expect(() => clock.advance(0)).toThrow(/limit/)
  clock.clear()
  expect(clock.getPendingCount()).toBe(0)
})

it('copies arbitrary low-level snapshots and retains raw events', () => {
  const point = {
    id: 0,
    x: 2,
    y: 3,
  }
  const rawEvent = {}
  const input = createInput('move', {
    points: [point, point],
    rawEvent,
  })

  point.x = 4
  expect(input.changedPoints[0]?.x).toBe(2)
  expect(input.points).toHaveLength(2)
  expect(input.rawEvent).toBe(rawEvent)
})

it('validates batches atomically and preserves earlier snapshots', () => {
  const frames: GestureFrame[] = []
  const driver = createGestureDriver(() =>
    createSession({
      onInput: frame => frames.push(frame),
    }),
  )

  driver.press([
    {
      id: 0,
      pressure: 0,
    },
    {
      id: 2,
    },
  ])
  const initial = driver.points

  expect(() =>
    driver.move([
      {
        id: 0,
        x: 9,
      },
      {
        id: 1,
      },
    ]),
  ).toThrow(RangeError)
  expect(() =>
    driver.press([
      {
        id: 3,
      },
      {
        id: 3,
      },
    ]),
  ).toThrow(RangeError)
  expect(() =>
    driver.press({
      id: 2,
    }),
  ).toThrow(RangeError)
  expect(() => driver.release()).toThrow(RangeError)
  expect(driver.points).toStrictEqual(initial)
  driver.move({
    id: 0,
    x: 5,
    pressure: 0.8,
  })
  driver.release(2)
  expect(frames[2]?.points).toStrictEqual([
    {
      id: 0,
      x: 5,
      y: 0,
      pressure: 0.8,
    },
  ])
  expect(frames[2]?.changedPoints).toStrictEqual([
    {
      id: 2,
      x: 0,
      y: 0,
    },
  ])
  driver.press({
    id: 3,
  })
  driver.cancel()
  expect(frames.at(-1)?.changedPoints.map(p => p.id)).toStrictEqual([0, 3])
  expect(initial[0]?.pressure).toBe(0)
  expect(driver.points).toStrictEqual([])
  driver.destroy()
})

it('executes hold thresholds, double taps, resets and teardown synchronously', () => {
  const log: string[] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      longPress: {
        delay: 500,
      },
      onLongPress: () => log.push('hold'),
      onTap: () => log.push('tap'),
      onDoubleTap: () => log.push('double'),
    }),
  )

  driver.press()
  driver.advance(499)
  expect(log).toStrictEqual([])
  driver.advance(1)
  driver.release()
  expect(log).toStrictEqual(['hold'])
  driver.tap()
  driver.advance(100)
  driver.tap()
  expect(log).toContain('double')
  driver.press()
  driver.reset()
  expect(driver.clock.getTime()).toBe(620)
  expect(driver.gesture.getState()).toBeUndefined()
  expect(driver.clock.getPendingCount()).toBe(0)
  driver.press()
  driver.destroy()
  driver.destroy()
  expect(driver.clock.getPendingCount()).toBe(0)
  expect(() => driver.tap()).toThrow(/destroyed/)
})

it('interpolates drag coordinates and runs same-time tasks before the next frame', () => {
  const log: unknown[] = []
  const driver = createGestureDriver(() =>
    createSession({
      onInput: frame => log.push([frame.type, frame.timeStamp, frame.center.x]),
    }),
  )

  driver.clock.schedule(0, () => log.push('before'))
  const drag = {
    from: {
      x: 0,
      y: 0,
    },
    to: {
      x: 30,
      y: 10,
    },
    steps: 2,
  }

  expect(() =>
    driver.drag({
      ...drag,
      steps: 0,
    }),
  ).toThrow(RangeError)
  expect(() =>
    driver.tap({
      duration: -1,
    }),
  ).toThrow(RangeError)
  driver.drag(drag)
  expect(log).toStrictEqual([
    'before',
    ['start', 0, 0],
    ['move', 100, 15],
    ['move', 200, 30],
    ['end', 200, 30],
  ])
  driver.destroy()
})

it('feeds simultaneous contacts to pinch', () => {
  const onPinch = vi.fn<() => void>()
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onPinch,
    }),
  )

  driver.press([
    {
      x: 0,
    },
    {
      id: 2,
      x: 100,
    },
  ])
  driver.move([
    {
      x: -50,
    },
    {
      id: 2,
      x: 150,
    },
  ])
  expect(onPinch).toHaveBeenCalledOnce()
  driver.release([1, 2])
  driver.destroy()
})
