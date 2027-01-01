import {
  createManager,
  createExclusiveRule,
  createRaceRule,
  createSequenceRule,
  createSimultaneousRule,
} from '@one-touch/manager'
import { createGestureDriver } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import {
  createPan,
  createSwipe,
  createLongPress,
  createTap,
  createPinch,
  createRotate,
} from '../../src/index.ts'

it.each([
  [createSimultaneousRule('swipe', 'pan'), ['start', 'pan', 'end', 'swipe']],
  [createExclusiveRule('swipe', 'pan'), ['swipe']],
  [createRaceRule('swipe', 'pan'), ['start', 'pan', 'end']],
  [createSequenceRule('pan', 'swipe'), ['start', 'pan', 'end', 'swipe']],
  [createSequenceRule('swipe', 'pan'), ['swipe']],
] as const)('resolves the same fast drag with %o', (rule, expected) => {
  const log: string[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createPan(), createSwipe()],
      rules: [rule],
    }),
  )

  driver.gesture.subscribe('panStart', () => log.push('start'))
  driver.gesture.subscribe('pan', () => log.push('pan'))
  driver.gesture.subscribe('panEnd', () => log.push('end'))
  driver.gesture.subscribe('swipe', () => log.push('swipe'))
  driver.press()
  driver.advance(50)
  driver.move({
    x: 40,
  })
  driver.advance(10)
  driver.release()
  expect(log).toStrictEqual(expected)
  driver.destroy()
})

it('drops buffered moves on cancellation and releases the next slow drag in order', () => {
  const log: number[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createSwipe(), createPan()],
      rules: [createExclusiveRule('swipe', 'pan')],
    }),
  )

  driver.gesture.subscribe('pan', event => log.push(event.center.x))
  driver.press()
  driver.advance(10)
  driver.move({
    x: 12,
  })
  driver.cancel()
  driver.press()
  driver.advance(20)
  driver.move({
    x: 14,
  })
  driver.advance(20)
  driver.move({
    x: 18,
  })
  expect(log).toStrictEqual([])
  driver.advance(60)
  driver.release()
  expect(log).toStrictEqual([14, 18])
  driver.destroy()
})

it('lets a timed hold unlock dragging and clears incomplete sequences', () => {
  const log: string[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createLongPress(), createPan()],
      rules: [createSequenceRule('longPress', 'pan')],
    }),
  )

  driver.gesture.subscribe('longPress', () => log.push('hold'))
  driver.gesture.subscribe('panStart', () => log.push('drag'))
  driver.press()
  driver.cancel()
  expect(driver.clock.getPendingCount()).toBe(0)
  driver.press()
  driver.advance(510)
  driver.move({
    x: 25,
  })
  expect(log).toStrictEqual(['hold', 'drag'])
  driver.reset()
  driver.press()
  driver.advance(10)
  driver.move({
    x: 25,
  })
  expect(log).toStrictEqual(['hold', 'drag'])
  driver.destroy()
})

it('stops losing timers and keeps the winner active for cancellation', () => {
  const cancel = vi.fn<() => void>()
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createLongPress(), createPan(), createTap()],
      rules: [createRaceRule('longPress', 'pan', 'tap')],
    }),
  )

  driver.gesture.subscribe('panCancel', cancel)
  driver.press()
  driver.advance(20)
  driver.move({
    x: 9,
  })
  expect(driver.clock.getPendingCount()).toBe(0)
  driver.gesture.disable()
  expect(cancel).toHaveBeenCalledOnce()
  driver.destroy()
})

it('breaks same-frame ties by registration and preserves the winning pair', () => {
  const log: string[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createRotate(), createPinch()],
      rules: [createRaceRule('pinch', 'rotate')],
    }),
  )

  driver.gesture.subscribe('pinchStart', () => log.push('pinch'))
  driver.gesture.subscribe('rotateStart', () => log.push('rotate'))
  driver.gesture.subscribe('rotateEnd', () => log.push('end'))
  driver.press([
    {
      id: 2,
    },
    {
      x: 10,
    },
  ])
  driver.move({
    y: 20,
  })
  driver.release([1, 2])
  expect(log).toStrictEqual(['rotate', 'end'])
  driver.destroy()
})

it('releases a drag as soon as the hold tolerance is exceeded', () => {
  const start = vi.fn<() => void>()
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createPan(), createLongPress()],
      rules: [createExclusiveRule('longPress', 'pan')],
    }),
  )

  driver.gesture.subscribe('panStart', start)
  driver.press()
  driver.advance(20)
  driver.move({
    x: 9,
  })
  expect(start).not.toHaveBeenCalled()
  driver.advance(10)
  driver.move({
    x: 12,
  })
  expect(start).toHaveBeenCalledOnce()
  expect(driver.clock.getPendingCount()).toBe(0)
  driver.destroy()
})

it('keeps an earlier single tap from winning a later hold competition', () => {
  const log: string[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createTap(), createLongPress()],
      rules: [createRaceRule('tap', 'longPress')],
    }),
  )

  driver.gesture.subscribe('singleTap', () => log.push('single'))
  driver.gesture.subscribe('longPress', () => log.push('hold'))
  driver.tap({
    duration: 40,
  })
  driver.advance(60)
  driver.press()
  driver.advance(500)
  expect(log).toStrictEqual(['single', 'hold'])
  driver.destroy()
})

it('cancels later stages immediately when the prerequisite fails', () => {
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [
        createLongPress({
          tolerance: 50,
        }),
        createTap(),
      ],
      rules: [createSequenceRule('tap', 'longPress')],
    }),
  )

  driver.press()
  expect(driver.clock.getPendingCount()).toBe(1)
  driver.advance(20)
  driver.move({
    x: 15,
  })
  expect(driver.clock.getPendingCount()).toBe(0)
  driver.destroy()
})

it('commits pending pan events before release when the swipe deadline passes', () => {
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [
        createPan(),
        createSwipe({
          maxDuration: 100,
        }),
      ],
      rules: [createExclusiveRule('swipe', 'pan')],
    }),
  )
  const log: number[] = []

  driver.gesture.subscribe('pan', event => log.push(event.timeStamp))
  driver.press()
  driver.advance(100)
  driver.move({
    x: 20,
  })
  expect(log).toStrictEqual([])
  driver.advance(1)
  driver.move({
    x: 30,
  })
  expect(log).toStrictEqual([100, 101])
  driver.destroy()
})

it('lets explicitly simultaneous recognizers use independent thresholds', () => {
  const log: string[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createPan(), createTap()],
      rules: [createSimultaneousRule('pan', 'tap')],
    }),
  )

  driver.gesture.subscribe('panStart', () => log.push('drag'))
  driver.gesture.subscribe('tap', () => log.push('tap'))
  driver.press()
  driver.advance(20)
  driver.move({
    x: 9,
  })
  driver.advance(10)
  driver.release()
  expect(log).toStrictEqual(['drag', 'tap'])
  driver.destroy()
})

it.each([undefined, 'pan'] as const)(
  'keeps disable(%s) effective after a cancel listener replaces the runtime',
  name => {
    const start = vi.fn<() => void>()
    const driver = createGestureDriver(clock =>
      createManager({
        clock,
        plugins: [createPan()],
        onPanStart: start,
      }),
    )
    const manager = driver.gesture

    manager.once('panCancel', () =>
      manager.updateOptions({
        pan: {
          threshold: 12,
        },
      }),
    )
    driver.press()
    driver.move({
      x: 20,
    })
    manager.disable(name)
    driver.release()
    driver.press()
    driver.move({
      x: 20,
    })
    driver.release()
    expect(start).toHaveBeenCalledOnce()
    manager.enable(name)
    driver.press()
    driver.move({
      x: 10,
    })
    expect(start).toHaveBeenCalledOnce()
    driver.move({
      x: 20,
    })
    expect(start).toHaveBeenCalledTimes(2)
    driver.destroy()
  },
)

it.each([createRaceRule('tap', 'pan'), createExclusiveRule('tap', 'pan')])(
  'confirms a winning tap even after the next drag wins under %o',
  rule => {
    const log: string[] = []
    const driver = createGestureDriver(clock =>
      createManager({
        clock,
        plugins: [createTap(), createPan()],
        rules: [rule],
        onSingleTap: frame => log.push(`single at ${frame.timeStamp}`),
        onPanStart: () => log.push('pan'),
      }),
    )

    driver.tap({
      duration: 20,
    })
    driver.advance(20)
    driver.press()
    driver.advance(10)
    driver.move({
      x: 35,
    })
    driver.advance(10)
    driver.release()
    expect(log).toStrictEqual(['pan'])
    driver.advance(300)
    expect(log).toStrictEqual(['pan', 'single at 20'])
    driver.destroy()
  },
)

it.each(['reset', 'cancel', 'destroy'] as const)(
  'clears a previous confirmation on explicit %s after a lost competition',
  action => {
    const single = vi.fn<() => void>()
    const driver = createGestureDriver(clock =>
      createManager({
        clock,
        plugins: [createTap(), createPan()],
        rules: [createRaceRule('pan', 'tap')],
        onSingleTap: single,
      }),
    )

    driver.tap({
      duration: 20,
    })
    driver.press()
    driver.move({
      x: 35,
    })
    expect(driver.clock.getPendingCount()).toBe(1)
    driver.gesture[action]()
    expect(driver.clock.getPendingCount()).toBe(0)
    driver.clock.advance(400)
    expect(single).not.toHaveBeenCalled()
    driver.destroy()
  },
)

it('cancels the previous confirmation when a second tap wins the competition', () => {
  const single = vi.fn<() => void>()
  const double = vi.fn<() => void>()
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createTap(), createPan()],
      rules: [createExclusiveRule('tap', 'pan')],
      onSingleTap: single,
      onDoubleTap: double,
    }),
  )

  driver.tap({
    duration: 20,
  })
  driver.advance(20)
  driver.tap({
    duration: 20,
  })
  driver.advance(400)
  expect(single).not.toHaveBeenCalled()
  expect(double).toHaveBeenCalledOnce()
  driver.destroy()
})
