import { createManager, createExclusiveRule } from '@one-touch/manager'
import { createTestClock, createGestureDriver } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import { createBasicGesture, createPan, createSwipe } from '../../src/index.ts'
import { createSingleContact } from '../singleContact.ts'

function createTapAndHoldFixture() {
  const onLongPress = vi.fn<() => void>()
  const onSingleTap = vi.fn<() => void>()
  const clock = createTestClock()
  const manager = createBasicGesture({
    clock,
    onLongPress,
    onSingleTap,
  })

  return {
    clock,
    manager,
    onLongPress,
    onSingleTap,
  }
}

it('waits for intent, locks the first axis and preserves both components', () => {
  const log: unknown[] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      pan: {
        threshold: 4,
        axisThreshold: 12,
        shouldLockAxis: true,
      },
      onPan(event) {
        log.push([
          event.axis,
          event.initialDirection,
          event.direction,
          event.isIntentional,
          event.movement.y,
        ])
      },
    }),
  )

  driver.press()
  driver.advance(5)
  driver.move({
    x: 0,
    y: 6,
  })
  driver.advance(5)
  driver.move({
    x: 12,
    y: 0,
  })
  driver.advance(10)
  driver.move({
    x: 8,
    y: 40,
  })
  driver.advance(10)
  driver.release()
  driver.advance(10)
  driver.press()
  driver.advance(10)
  driver.move({
    x: 0,
    y: -12,
  })
  expect(log).toStrictEqual([
    ['x', 'right', 'right', true, 0],
    ['x', 'right', 'left', true, 40],
    ['y', 'up', 'up', true, -12],
  ])
  driver.destroy()
})

it('updates an unlocked axis and keeps the initial direction before activation', () => {
  const log: string[] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      pan: {
        axisThreshold: 2,
      },
      onPan(event) {
        log.push(event.initialDirection, event.axis)
      },
    }),
  )

  driver.press()
  driver.advance(10)
  driver.move({
    x: -3,
    y: 0,
  })
  driver.advance(10)
  driver.move({
    x: 0,
    y: 9,
  })
  driver.advance(10)
  driver.move({
    x: 10,
    y: 9,
  })
  expect(log).toStrictEqual(['left', 'y', 'left', 'x'])
  driver.destroy()
})

it('withdraws on the wrong axis before activation and yields to swipe', () => {
  const log: string[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [
        createPan({
          axis: 'y',
          axisThreshold: 4,
        }),
        createSwipe(),
      ],
      rules: [createExclusiveRule('pan', 'swipe')],
      onPan() {
        log.push('pan')
      },
      onSwipe() {
        log.push('swipe')
      },
    }),
  )

  driver.press()
  driver.advance(10)
  driver.move({
    x: 5,
    y: 0,
  })
  driver.advance(10)
  driver.move({
    x: 5,
    y: 50,
  })
  driver.advance(10)
  driver.release()
  expect(log).toStrictEqual(['swipe'])
  driver.destroy()
})

it('distinguishes slow movement, a late flick, duplicate times and a reversal', () => {
  const log: number[][] = []
  const { feed } = createBasicGesture({
    onPan(event) {
      log.push([
        event.instantaneousVelocity.x,
        event.speed,
        event.releaseVelocity.x,
      ])
    },
    onPanEnd(event) {
      log.push([event.velocity.x, event.releaseVelocity.x])
    },
  })

  feed(createSingleContact('start', 0))
  feed(createSingleContact('move', 200, 20))
  feed(createSingleContact('move', 230, 80))
  feed(createSingleContact('move', 230, 80))
  feed(createSingleContact('move', 240, 50))
  feed(createSingleContact('end', 250, 50))
  expect(log).toStrictEqual([
    [0.1, 0.1, 0.1],
    [2, 2, 1.05],
    [0, 0, 1.05],
    [-3, 3, -3],
    [0.2, -2.5],
  ])
})

it('drops stale inertia without changing average-speed swipe recognition', () => {
  const log: number[] = []
  const driver = createGestureDriver(clock =>
    createBasicGesture({
      clock,
      onSwipe(event) {
        log.push(event.velocity.x, event.releaseVelocity.x)
      },
    }),
  )

  driver.press()
  driver.advance(10)
  driver.move({
    x: 100,
    y: 0,
  })
  driver.advance(190)
  driver.release()
  expect(log).toStrictEqual([0.5, 0])
  driver.destroy()
})

it('cancels an active pan from a listener, then skips disabled competitors', () => {
  const log: string[] = []
  const manager = createManager({
    plugins: [createPan(), createSwipe()],
    rules: [createExclusiveRule('pan', 'swipe')],
    onPanStart() {
      log.push('start')
      manager.disable('pan')
    },
    onPan() {
      log.push('move')
    },
    onPanCancel() {
      log.push('cancel')
    },
    onSwipe() {
      log.push('swipe')
    },
  })

  manager.feed(createSingleContact('start', 0))
  manager.feed(createSingleContact('move', 10, 40))
  manager.feed(createSingleContact('start', 100))
  manager.disable('pan')
  manager.feed(createSingleContact('move', 110, 40))
  manager.feed(createSingleContact('end', 120, 40))
  manager.enable('pan')
  manager.feed(createSingleContact('start', 200))
  manager.feed(createSingleContact('move', 210, 40))
  expect(log).toStrictEqual(['start', 'cancel', 'swipe', 'start', 'cancel'])
  // @ts-expect-error Only registered plugin names are accepted.
  expect(() => manager.disable('tap')).toThrow('Unknown gesture plugin')
})

it('cancels an active pan once and requires a new press after enabling input', () => {
  const onPanCancel = vi.fn<() => void>()
  const onPanStart = vi.fn<() => void>()
  const manager = createManager({
    plugins: [createPan()],
    onPanStart,
    onPanCancel,
  })

  manager.feed(createSingleContact('start', 0))
  manager.feed(createSingleContact('move', 10, 40))
  expect(onPanStart).toHaveBeenCalledOnce()
  manager.disable()
  manager.disable()
  expect(onPanCancel).toHaveBeenCalledOnce()
  expect(manager.getState()).toBeUndefined()
  expect(manager.feed(createSingleContact('start', 20))).toBeUndefined()
  manager.enable()
  expect(manager.feed(createSingleContact('move', 30, 60))).toBeUndefined()
  manager.feed(createSingleContact('start', 40))
  manager.feed(createSingleContact('move', 50, 40))
  expect(onPanStart).toHaveBeenCalledTimes(2)
  manager.destroy()
})

it('clears pending timers and preserves plugin exclusions when input is re-enabled', () => {
  const { clock, manager, onLongPress, onSingleTap } = createTapAndHoldFixture()

  manager.feed(createSingleContact('start', clock.getTime()))
  clock.advance(10)
  manager.feed(createSingleContact('end', clock.getTime()))
  manager.disable('tap')
  clock.advance(10)
  manager.feed(createSingleContact('start', clock.getTime()))
  manager.disable()
  clock.advance(10)
  expect(
    manager.feed(createSingleContact('start', clock.getTime())),
  ).toBeUndefined()
  manager.enable()
  clock.advance(10)
  manager.feed(createSingleContact('start', clock.getTime()))
  clock.advance(10)
  manager.feed(createSingleContact('end', clock.getTime()))
  expect(clock.getPendingCount()).toBe(0)
  expect(onSingleTap).not.toHaveBeenCalled()
  expect(onLongPress).not.toHaveBeenCalled()
  manager.enable('tap')
  clock.advance(10)
  manager.feed(createSingleContact('start', clock.getTime()))
  clock.advance(10)
  manager.feed(createSingleContact('end', clock.getTime()))
  clock.advance(300)
  expect(onSingleTap).toHaveBeenCalledOnce()
  manager.destroy()
})

it('merges factory fields, skips unchanged settings and interrupts active dispatch', () => {
  const log: string[] = []
  const manager = createManager({
    plugins: [
      createPan({
        axis: 'x',
        threshold: 4,
      }),
    ],
    onPanStart() {
      log.push('start')
      manager.updateOptions({
        pan: {
          threshold: 12,
        },
      })
    },
    onPanCancel() {
      log.push('cancel')
    },
  })
  const { feed, getState, updateOptions } = manager
  const stop = manager.subscribe('pan', () => log.push('move'))
  const frame = feed(createSingleContact('start', 0))

  updateOptions({})
  updateOptions({
    pan: {
      threshold: 4,
    },
  })
  expect(getState()).toBe(frame)
  feed(createSingleContact('move', 1, 5))
  expect(getState()).toBeUndefined()
  expect(feed(createSingleContact('move', 2, 20))).toBeUndefined()
  feed(createSingleContact('start', 3))
  feed(createSingleContact('move', 4, 0, 15))
  feed(createSingleContact('end', 5, 0, 15))
  feed(createSingleContact('start', 6))
  feed(createSingleContact('move', 7, 5))
  expect(log).toStrictEqual(['start', 'cancel'])
  feed(createSingleContact('move', 8, 12))
  stop()
  feed(createSingleContact('move', 9, 14))
  expect(log).toStrictEqual(['start', 'cancel', 'start', 'move'])
  manager.destroy()
})

it('clears pending timers and applies new matching and hold delays on the next press', () => {
  const { clock, manager, onLongPress, onSingleTap } = createTapAndHoldFixture()

  manager.feed(createSingleContact('start', clock.getTime()))
  clock.advance(10)
  manager.feed(createSingleContact('end', clock.getTime()))
  clock.advance(10)
  manager.feed(createSingleContact('start', clock.getTime()))
  manager.updateOptions({
    tap: {
      doubleTap: {
        interval: 40,
      },
    },
    longPress: {
      delay: 15,
    },
  })
  expect(clock.getPendingCount()).toBe(0)
  expect(onSingleTap).not.toHaveBeenCalled()
  expect(onLongPress).not.toHaveBeenCalled()
  clock.advance(10)
  manager.feed(createSingleContact('start', clock.getTime()))
  clock.advance(5)
  manager.feed(createSingleContact('end', clock.getTime()))
  clock.advance(39)
  expect(onSingleTap).not.toHaveBeenCalled()
  clock.advance(1)
  expect(onSingleTap).toHaveBeenCalledOnce()
  clock.advance(5)
  manager.feed(createSingleContact('start', clock.getTime()))
  clock.advance(15)
  expect(onLongPress).toHaveBeenCalledOnce()
  manager.destroy()
})

it('retains global and named controls and rejects unregistered settings atomically', () => {
  const onPan = vi.fn<() => void>()
  const manager = createManager({
    plugins: [createPan()],
    onPan,
  })
  const frame = manager.feed(createSingleContact('start', 0))

  expect(() =>
    manager.updateOptions({
      pan: {
        threshold: 50,
      },
      // @ts-expect-error The tap plugin is absent.
      tap: {
        doubleTap: {},
      },
    }),
  ).toThrow('Unknown gesture option')
  expect(manager.getState()).toBe(frame)
  manager.feed(createSingleContact('move', 1, 10))
  expect(onPan).toHaveBeenCalledOnce()
  manager.disable('pan')
  manager.disable()
  manager.updateOptions({
    pan: {
      threshold: 0,
      shouldLockAxis: false,
    },
  })
  expect(manager.feed(createSingleContact('start', 2))).toBeUndefined()
  manager.enable()
  manager.feed(createSingleContact('start', 3))
  manager.feed(createSingleContact('move', 4, 10))
  expect(onPan).toHaveBeenCalledOnce()
  manager.enable('pan')
  manager.feed(createSingleContact('start', 5))
  manager.feed(createSingleContact('move', 6, 1))
  expect(onPan).toHaveBeenCalledTimes(2)
  manager.destroy()
  manager.updateOptions({
    pan: {
      threshold: 1,
    },
  })
  expect(manager.feed(createSingleContact('start', 7))).toBeUndefined()
})
