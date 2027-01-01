import { createTestClock } from '@one-touch/test-utils'
import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
import { vi, it, expect, expectTypeOf } from 'vitest'
import type { Point } from '../../src/index.ts'
import { createGesture } from '../../src/index.ts'
import { createCanvasMapper } from '../../src/math.ts'
import { createTouchHandlers, bindMiniGame } from '../../src/miniprogram.ts'
import type { MiniGameTarget } from '../../src/miniprogram.ts'

it('exposes global game binding and maps component events through public subpaths', () => {
  expectTypeOf(bindMiniGame).parameter(0).toEqualTypeOf<MiniGameTarget>()
  expect(typeof bindMiniGame).toBe('function')
  const gesture = createGesture({
    mapPoint: createCanvasMapper({
      left: 10,
      top: 20,
      pixelRatio: 2,
      matrix: [2, 0, 0, 2, 4, 8],
    }),
  })
  const point = {
    identifier: 0,
    clientX: 15,
    clientY: 30,
  }
  const raw = {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  }
  const frame = createTouchHandlers(gesture).onTouchStart(raw)

  expect(frame?.center).toStrictEqual({
    x: 3,
    y: 6,
  })
  expect(frame?.rawEvent).toBe(raw)
  gesture.destroy()
})

it('discards pending hold timers if the mapper fails during a drag', () => {
  const clock = createTestClock()
  const error = new Error('surface unavailable')
  const mapPoint = vi.fn<(point: Point) => Point>(value => value)
  const gesture = createGesture({
    clock,
    mapPoint,
    onLongPress: vi.fn<() => void>(),
  })

  const driver = createMiniProgramDriver(createTouchHandlers(gesture), clock)
  const point = {
    id: 0,
    x: 1,
    y: 2,
  }

  driver.press(point)
  expect(clock.getPendingCount()).toBeGreaterThan(0)
  mapPoint.mockImplementationOnce(() => {
    throw error
  })
  expect(() => driver.move(point)).toThrow(error)
  expect(gesture.getState()).toBeUndefined()
  expect(clock.getPendingCount()).toBe(0)
  driver.destroy()
  gesture.destroy()
})
