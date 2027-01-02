import type { GestureInstance, InputType, TouchPoint } from '@one-touch/core'
import {
  createManager,
  createRaceRule,
  createExclusiveRule,
} from '@one-touch/manager'
import { createGestureDriver, createInput } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import {
  createMultiTap,
  createLongPress,
  createSwipe,
  createMultiFingerMultiTap,
  createEdgePan,
  createPanHold,
  createForcePress,
  createFlick,
  createTwoFingerTap,
  createTwoFingerPan,
  createPressRepeat,
  createEdgeSwipe,
  createMultiFingerLongPress,
  createMultiFingerPan,
  createMultiFingerTap,
  createMultiFingerSwipe,
  createLongPressPan,
  createDoubleTapPan,
} from '../../src/index.ts'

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

  function tapAtTime(time: number, x = 0) {
    driver.advance(time - driver.clock.getTime())
    driver.tap({
      x,
    })
  }

  tapAtTime(0)
  tapAtTime(100)
  tapAtTime(400)
  tapAtTime(500)
  expect(onMultiTap).toHaveBeenCalledTimes(1)
  driver.reset()
  tapAtTime(600)
  tapAtTime(700, 30)
  tapAtTime(800, 30)
  tapAtTime(1200, 30)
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

  function simulateDoubleTapDrag() {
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

  simulateDoubleTapDrag()
  driver.advance(50)
  driver.release(2)
  driver.advance(600)
  simulateDoubleTapDrag()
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

function createTouchGroup(offset = 0, count = 3) {
  return Array.from(
    {
      length: count,
    },
    (_, i) => createPoint(i * 30 + offset, i + 1),
  )
}

it('requires overlapping tap contacts and checks every release against its origin', () => {
  const onMultiFingerTap = vi.fn<() => void>()
  const gesture = createManager({
    plugins: [createMultiFingerTap()],
    options: {
      multiFingerTap: {
        pointers: 3,
        tolerance: 4,
        maxDuration: 100,
      },
    },
    onMultiFingerTap,
  })
  const feed = createInputHandler(gesture)

  feed('start', 0, createTouchGroup(0, 2))
  feed('end', 10, [], createTouchGroup(0, 2))
  feed('start', 20, createTouchGroup(0, 4))
  feed('end', 30, [], createTouchGroup(0, 4))
  feed('start', 40, createTouchGroup())
  feed('end', 50, [], [createPoint(5), ...createTouchGroup().slice(1)])
  feed('start', 60, createTouchGroup())
  feed('end', 161, [], createTouchGroup())
  feed('start', 170, createTouchGroup())
  feed('cancel', 180, [])
  feed('start', 200, createTouchGroup(0, 2))
  feed('start', 220, createTouchGroup().toReversed())
  feed('end', 250, createTouchGroup(4, 2), createTouchGroup(4).slice(2))
  expect(onMultiFingerTap).not.toHaveBeenCalled()
  feed('end', 300, [], createTouchGroup(4, 2))
  expect(onMultiFingerTap).toHaveBeenCalledOnce()
  gesture.destroy()
})

it('measures a pan from full overlap through the first staggered release', () => {
  const samples: number[][] = []
  const gesture = createManager({
    plugins: [
      createMultiFingerPan({
        pointers: 3,
      }),
    ],
    onMultiFingerPanStart: event => samples.push([event.movement.x]),
    onMultiFingerPan(event) {
      return samples.push([event.movement.x, event.delta.x, event.velocity.x])
    },
    onMultiFingerPanEnd(event) {
      return samples.push([event.movement.x, event.delta.x])
    },
  })
  const feed = createInputHandler(gesture)

  feed('start', 0, createTouchGroup(0, 2))
  feed('move', 10, createTouchGroup(50, 2))
  feed('start', 20, createTouchGroup(50))
  feed('move', 25, createTouchGroup(57))
  expect(samples).toStrictEqual([])
  feed('move', 30, createTouchGroup(58).toReversed())
  feed('move', 40, createTouchGroup(60))
  feed('end', 50, createTouchGroup(60, 2), createTouchGroup(66).slice(2))
  feed('move', 60, createTouchGroup(100, 2))
  feed('end', 70, [], createTouchGroup(100, 2))
  expect(samples).toStrictEqual([[8], [8, 1, 0.8], [10, 2, 0.5], [12, 2]])
  gesture.destroy()
})

it('cancels a four-finger pan once on interruption, extra contacts or substitution', () => {
  const cancelled: number[] = []
  const onMultiFingerPanEnd = vi.fn<() => void>()
  const gesture = createManager({
    plugins: [createMultiFingerPan()],
    options: {
      multiFingerPan: {
        pointers: 4,
        threshold: 0,
      },
    },
    onMultiFingerPanCancel: event => cancelled.push(event.movement.x),
    onMultiFingerPanEnd,
  })
  const feed = createInputHandler(gesture)

  function startFourFingerPan(time: number) {
    feed('start', time, createTouchGroup(0, 4))
    feed('move', time + 10, createTouchGroup(2, 4))
  }

  startFourFingerPan(0)
  gesture.cancel()
  startFourFingerPan(100)
  feed('start', 120, createTouchGroup(2, 5))
  feed('end', 130, [], createTouchGroup(2, 5))
  startFourFingerPan(200)
  feed('move', 220, createTouchGroup(2, 5).slice(1))
  feed('end', 230, [], createTouchGroup(2, 5).slice(1))
  startFourFingerPan(300)
  feed('end', 330, [], createTouchGroup(2, 4))
  expect(cancelled).toStrictEqual([2, 2, 2])
  expect(onMultiFingerPanEnd).toHaveBeenCalledOnce()
  gesture.destroy()
})

it('updates multi-finger counts without changing the two-finger recognizers', () => {
  const log: string[] = []
  const gesture = createManager({
    plugins: [
      createTwoFingerTap(),
      createMultiFingerTap(),
      createTwoFingerPan(),
      createMultiFingerPan(),
    ],
    onTwoFingerTap: () => log.push('pair tap'),
    onMultiFingerTap: () => log.push('group tap'),
    onTwoFingerPanEnd: () => log.push('pair pan'),
    onMultiFingerPanEnd: () => log.push('group pan'),
    onMultiFingerPanCancel: () => log.push('cancel'),
  })
  const feed = createInputHandler(gesture)

  function simulateTapAndPan(time: number, count: number) {
    feed('start', time, createTouchGroup(0, count))
    feed('end', time + 10, [], createTouchGroup(0, count))
    feed('start', time + 20, createTouchGroup(0, count))
    feed('move', time + 30, createTouchGroup(20, count))
    feed('end', time + 40, [], createTouchGroup(20, count))
  }

  simulateTapAndPan(0, 2)
  expect(log).toStrictEqual(['pair tap', 'group tap', 'pair pan', 'group pan'])
  log.length = 0
  feed('start', 50, createTouchGroup(0, 2))
  feed('move', 60, createTouchGroup(20, 2))
  gesture.updateOptions({
    multiFingerTap: {
      pointers: 3,
    },
    multiFingerPan: {
      pointers: 3,
    },
  })
  expect(log).toStrictEqual(['cancel'])
  simulateTapAndPan(100, 2)
  expect(log).toStrictEqual(['cancel', 'pair tap', 'pair pan'])
  simulateTapAndPan(200, 3)
  expect(log).toStrictEqual([
    'cancel',
    'pair tap',
    'pair pan',
    'group tap',
    'group pan',
  ])
  gesture.destroy()
})

it.each([
  [
    createRaceRule('multiFingerTap', 'multiFingerPan'),
    ['start', 'move'],
    ['start', 'move', 'end'],
  ],
  [createExclusiveRule('multiFingerTap', 'multiFingerPan'), [], ['tap']],
] as const)(
  'resolves overlapping three-finger tap and pan thresholds with %o',
  (rule, pending, result) => {
    const log: string[] = []
    const gesture = createManager({
      plugins: [
        createMultiFingerPan({
          pointers: 3,
        }),
        createMultiFingerTap({
          pointers: 3,
        }),
      ],
      rules: [rule],
      onMultiFingerTap: () => log.push('tap'),
      onMultiFingerPanStart: () => log.push('start'),
      onMultiFingerPan: () => log.push('move'),
      onMultiFingerPanEnd: () => log.push('end'),
    })
    const feed = createInputHandler(gesture)

    feed('start', 0, createTouchGroup())
    feed('move', 10, createTouchGroup(9))
    expect(log).toStrictEqual(pending)
    feed('end', 20, [], createTouchGroup(9))
    expect(log).toStrictEqual(result)

    log.length = 0
    feed('start', 30, createTouchGroup())
    feed('move', 40, createTouchGroup(9))
    feed('move', 50, createTouchGroup(11))
    expect(log).toStrictEqual(['start', 'move', 'move'])
    feed('end', 60, [], createTouchGroup(11))
    expect(log).toStrictEqual(['start', 'move', 'move', 'end'])
    gesture.destroy()
  },
)

it('times a hold from full overlap and emits the latest frame once', () => {
  const onMultiFingerLongPress = vi.fn<() => void>()
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [createMultiFingerLongPress()],
      options: {
        multiFingerLongPress: {
          pointers: 3,
        },
      },
      onMultiFingerLongPress,
    }),
  )
  const feed = createInputHandler(driver.gesture)

  feed('start', 0, createTouchGroup(0, 2))
  driver.advance(600)
  feed('start', 600, createTouchGroup())
  driver.advance(499)
  const latest = feed('move', 1099, createTouchGroup(10).toReversed())

  expect(onMultiFingerLongPress).not.toHaveBeenCalled()
  driver.advance(1)
  expect(onMultiFingerLongPress).toHaveBeenCalledWith(latest)
  feed('move', 1100, createTouchGroup())
  driver.advance(600)
  feed('end', 1700, [], createTouchGroup())
  expect(onMultiFingerLongPress).toHaveBeenCalledOnce()
  driver.destroy()
})

it('suppresses both tap names through staggered releases only for the held session', () => {
  const log: string[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [
        createMultiFingerTap(),
        createTwoFingerTap(),
        createMultiFingerLongPress({
          delay: 50,
        }),
      ],
      onMultiFingerTap: () => log.push('tap'),
      onTwoFingerTap: () => log.push('pair'),
      onMultiFingerLongPress: () => log.push('hold'),
    }),
  )
  const feed = createInputHandler(driver.gesture)
  const pair = createTouchGroup(0, 2)

  feed('start', 0, pair)
  driver.advance(50)
  feed('end', 50, pair.slice(1), pair.slice(0, 1))
  feed('end', 60, [], pair.slice(1))
  expect(log).toStrictEqual(['hold'])
  feed('start', 70, pair)
  feed('end', 80, [], pair)
  driver.advance(100)
  expect(log).toStrictEqual(['hold', 'tap', 'pair'])
  driver.destroy()
})

it('abandons interrupted holds and clears pending timers', () => {
  const onMultiFingerLongPress = vi.fn<() => void>()
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [
        createMultiFingerLongPress({
          pointers: 3,
          tolerance: 0,
        }),
      ],
      onMultiFingerLongPress,
    }),
  )
  const feed = createInputHandler(driver.gesture)

  feed('start', 0, createTouchGroup())
  feed('end', 1, createTouchGroup(0, 2), createTouchGroup().slice(2))
  driver.advance(500)
  driver.reset()
  feed('start', 500, createTouchGroup())
  feed('move', 501, [createPoint(1), ...createTouchGroup().slice(1)])
  feed('move', 502, createTouchGroup())
  driver.advance(500)
  driver.reset()
  feed('start', 1000, createTouchGroup())
  feed('start', 1001, createTouchGroup(0, 4))
  driver.advance(500)
  driver.reset()
  feed('start', 1500, createTouchGroup())
  feed('move', 1501, createTouchGroup(0, 4).slice(1))
  driver.advance(500)
  driver.reset()
  feed('start', 2000, createTouchGroup())
  driver.gesture.cancel()
  driver.advance(500)
  feed('start', 2500, createTouchGroup())
  driver.reset()
  driver.advance(500)
  expect(onMultiFingerLongPress).not.toHaveBeenCalled()
  driver.destroy()
})

it.each([
  [createMultiFingerPan(), createMultiFingerTap()],
  [createMultiFingerTap(), createMultiFingerPan()],
] as const)(
  'keeps a queued pan after the first lift (registration order %#)',
  (first, second) => {
    const log: string[] = []
    const gesture = createManager({
      plugins: [first, second],
      rules: [createExclusiveRule('multiFingerTap', 'multiFingerPan')],
      onMultiFingerTap: () => log.push('tap'),
      onMultiFingerPanStart: () => log.push('start'),
      onMultiFingerPan: () => log.push('move'),
      onMultiFingerPanEnd: () => log.push('end'),
      onMultiFingerPanCancel: () => log.push('cancel'),
    })
    const feed = createInputHandler(gesture)

    feed('start', 0, createTouchGroup(0, 2))
    feed('move', 10, createTouchGroup(9, 2))
    feed('end', 20, [createPoint(39, 2)], [createPoint(9)])
    expect(log).toStrictEqual([])
    feed('start', 30, createTouchGroup(9).slice(1), [createPoint(69, 3)])
    expect(log).toStrictEqual(['start', 'move', 'end'])
    feed('end', 40, [], createTouchGroup(9).slice(1))
    feed('start', 50, createTouchGroup(0, 2))
    feed('move', 60, createTouchGroup(12, 2))
    feed('end', 70, [], createTouchGroup(12, 2))
    expect(log).toStrictEqual(['start', 'move', 'end', 'start', 'move', 'end'])
    gesture.destroy()
  },
)

it.each([
  [[createRaceRule('multiFingerTap', 'multiFingerPan')], ['pan 9']],
  [[], ['tap', 'pan 9']],
] as const)(
  'uses separate tap and pan origins for staggered starts with %o',
  (rules, expected) => {
    const log: string[] = []
    const gesture = createManager({
      plugins: [
        createMultiFingerTap({
          tolerance: 6,
        }),
        createMultiFingerPan(),
      ],
      rules,
      onMultiFingerTap: () => log.push('tap'),
      onMultiFingerPanEnd: event => log.push(`pan ${event.movement.x}`),
    })
    const feed = createInputHandler(gesture)

    feed('start', 0, [createPoint()])
    feed('move', 10, [createPoint(-6)])
    feed(
      'start',
      20,
      [createPoint(-6), createPoint(30, 2)],
      [createPoint(30, 2)],
    )
    feed('move', 30, createTouchGroup(6, 2))
    feed('end', 40, [], createTouchGroup(6, 2))
    expect(log).toStrictEqual(expected)
    gesture.destroy()
  },
)

it.each([
  [
    createRaceRule('multiFingerTap', 'multiFingerPan', 'multiFingerLongPress'),
    ['hold'],
  ],
  [createRaceRule('multiFingerTap', 'multiFingerPan'), ['hold', 'tap']],
] as const)('isolates hold suppression with %o', (rule, expected) => {
  const log: string[] = []
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [
        createMultiFingerTap(),
        createMultiFingerPan(),
        createMultiFingerLongPress({
          delay: 50,
        }),
      ],
      rules: [rule],
      onMultiFingerLongPress: () => log.push('hold'),
      onMultiFingerTap: () => log.push('tap'),
    }),
  )
  const feed = createInputHandler(driver.gesture)

  feed('start', 0, createTouchGroup(0, 2))
  driver.advance(50)
  feed('end', 50, [], createTouchGroup(0, 2))
  expect(log).toStrictEqual(expected)
  driver.destroy()
})

it('filters swipe by total displacement even if the final delta reverses', () => {
  const onSwipe = vi.fn<(event: unknown) => void>()
  const feed = createInputHandler(
    createManager({
      plugins: [
        createSwipe({
          direction: 'left',
          axis: 'x',
          maxAngle: 10,
          minDuration: 40,
        }),
      ],
      onSwipe,
    }),
  )

  for (const [x, y, time] of [
    [-40, 7, 40],
    [-40, 8, 40],
    [40, 0, 40],
    [-40, 0, 39],
  ] as const) {
    feed('start', 0, [createPoint()])
    feed('move', 20, [createPoint(-50)])
    feed('end', time, [], [createPoint(x, 1, y)])
  }

  expect(onSwipe).toHaveBeenCalledTimes(1)
})

it('bounds arrivals and staggered releases independently and counts nearby group taps', () => {
  const taps = vi.fn<(event: unknown) => void>()
  const repeated = vi.fn<(event: unknown) => void>()
  const timing = {
    maxPressInterval: 10,
    maxReleaseInterval: 5,
  }
  const feed = createInputHandler(
    createManager({
      plugins: [
        createMultiFingerTap(timing),
        createMultiFingerMultiTap(timing),
      ],
      onMultiFingerTap: taps,
      onMultiFingerMultiTap: repeated,
    }),
  )

  function simulateGroupTap(start: number, press = 10, lift = 5) {
    const a = createPoint()
    const b = createPoint(100, 2)

    feed('start', start, [a])
    feed('start', start + press, [a, b], [b])
    feed('end', start + 20, [a], [b])
    feed('end', start + 20 + lift, [], [a])
  }

  simulateGroupTap(0)
  simulateGroupTap(50, 11)
  simulateGroupTap(100)
  simulateGroupTap(150, 10, 6)
  simulateGroupTap(200)
  simulateGroupTap(250)
  expect(taps).toHaveBeenCalledTimes(4)
  expect(repeated).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      center: {
        x: 50,
        y: 0,
      },
    }),
  )
})

it('distinguishes short flicks from stale motion and reports force only once', () => {
  const onFlick = vi.fn<(event: unknown) => void>()
  const onForcePress = vi.fn<(event: unknown) => void>()
  const feed = createInputHandler(
    createManager({
      plugins: [createFlick(), createForcePress()],
      onFlick,
      onForcePress,
    }),
  )

  for (const delay of [1, 100]) {
    const point = {
      ...createPoint(6),
      pressure: 0.8,
    }

    feed('start', 0, [createPoint()])
    feed('move', 6, [point])
    feed('move', 7, [point])
    feed('end', 7 + delay, [], [point])
  }

  expect(onFlick).toHaveBeenCalledTimes(1)
  expect(onForcePress).toHaveBeenCalledTimes(2)
})

it('tracks inward right-edge pans until release or cancellation', () => {
  const events: string[] = []
  const feed = createInputHandler(
    createManager({
      plugins: [
        createEdgePan({
          edge: 'right',
          boundary: 100,
        }),
      ],
      onEdgePanStart: () => events.push('start'),
      onEdgePan: () => events.push('move'),
      onEdgePanEnd: () => events.push('end'),
      onEdgePanCancel: () => events.push('cancel'),
    }),
  )

  for (const [x, phase] of [
    [70, 'end'],
    [95, 'end'],
    [100, 'cancel'],
  ] as const) {
    feed('start', 0, [createPoint(x)])
    feed('move', 10, [createPoint(x - 10)])
    feed(phase, 20, [], [createPoint(x - 20)])
  }

  expect(events).toStrictEqual([
    'start',
    'move',
    'end',
    'start',
    'move',
    'cancel',
  ])
})

it('restarts the stationary deadline and disposes pending holds', () => {
  const onPanHold = vi.fn<(event: unknown) => void>()
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [
        createPanHold({
          delay: 100,
        }),
      ],
      onPanHold,
    }),
  )

  driver.press()
  driver.move({
    x: 10,
  })
  driver.advance(80)
  driver.move({
    x: 20,
  })
  driver.advance(99)
  expect(onPanHold).not.toHaveBeenCalled()
  driver.advance(1)
  driver.release()
  driver.press()
  driver.move({
    x: 20,
  })
  driver.gesture.cancel()
  driver.advance(101)
  expect(onPanHold).toHaveBeenCalledTimes(1)
  driver.destroy()
})

it('interrupts a multi-tap sequence on an optional long press without application listeners', () => {
  const onMultiTap = vi.fn<() => void>()
  const driver = createGestureDriver(clock =>
    createManager({
      clock,
      plugins: [
        createLongPress({
          delay: 100,
        }),
        createMultiTap({
          count: 2,
        }),
      ],
      onMultiTap,
    }),
  )

  driver.tap()
  driver.press()
  driver.advance(100)
  driver.release()
  driver.tap()
  expect(onMultiTap).not.toHaveBeenCalled()
  driver.tap()
  expect(onMultiTap).toHaveBeenCalledOnce()
  driver.destroy()
})

it('rejects flick and force press after a second contact until the next gesture', () => {
  const onFlick = vi.fn<() => void>()
  const onForcePress = vi.fn<() => void>()
  const manager = createManager({
    plugins: [
      createFlick(),
      createForcePress({
        pressure: 0.8,
      }),
    ],
    onFlick,
    onForcePress,
  })
  const feed = createInputHandler(manager)
  const first = {
    ...createPoint(),
    pressure: 0.79,
  }
  const second = {
    ...createPoint(30),
    id: first.id + 1,
  }
  const moved = {
    ...createPoint(20),
    pressure: 0.8,
  }

  feed('start', 0, [first])
  feed('start', 1, [first, second], [second])
  feed('end', 2, [first], [second])
  feed('move', 10, [moved])
  feed('end', 11, [], [moved])
  expect(onFlick).not.toHaveBeenCalled()
  expect(onForcePress).not.toHaveBeenCalled()
  feed('start', 20, [first])
  feed('move', 30, [moved])
  feed('end', 31, [], [moved])
  expect(onFlick).toHaveBeenCalledOnce()
  expect(onForcePress).toHaveBeenCalledOnce()
  manager.destroy()
})

it.each([
  [0, 40],
  [101, 50],
  [100, 39],
  [50, 19],
] as const)(
  'rejects a three-finger swipe lasting %i ms with one finger moving %i px and recovers at the limits',
  (duration, travel) => {
    const onMultiFingerSwipe = vi.fn<() => void>()
    const manager = createManager({
      plugins: [
        createMultiFingerSwipe({
          pointers: 3,
          maxDuration: 100,
          distance: 20,
          velocity: 0.4,
        }),
      ],
      onMultiFingerSwipe,
    })
    const feed = createInputHandler(manager)

    feed('start', 0, createTouchGroup())
    feed(
      'end',
      duration,
      [],
      [createPoint(travel), createPoint(90, 2), createPoint(120, 3)],
    )
    expect(onMultiFingerSwipe).not.toHaveBeenCalled()
    feed('start', 200, createTouchGroup())
    feed('end', 300, [], createTouchGroup(40))
    expect(onMultiFingerSwipe).toHaveBeenCalledOnce()
    manager.destroy()
  },
)

it.each([
  [20, 15, 1],
  [21, 15, 0],
  [20, 16, 0],
] as const)(
  'checks finger arrival at %i ms and release spread of %i ms',
  (arrival, spread, count) => {
    const onMultiFingerSwipe = vi.fn<() => void>()
    const manager = createManager({
      plugins: [
        createMultiFingerSwipe({
          pointers: 3,
          maxPressInterval: 20,
          maxReleaseInterval: 15,
          distance: 20,
          velocity: 0,
        }),
      ],
      onMultiFingerSwipe,
    })
    const feed = createInputHandler(manager)

    feed('start', 0, [createPoint()])
    feed('start', arrival, createTouchGroup(), [
      createPoint(30, 2),
      createPoint(60, 3),
    ])
    feed(
      'end',
      60,
      [createPoint(70, 2), createPoint(100, 3)],
      [createPoint(40)],
    )
    feed('end', 70, [createPoint(100, 3)], [createPoint(70, 2)])
    feed('end', 60 + spread, [], [createPoint(100, 3)])
    expect(onMultiFingerSwipe).toHaveBeenCalledTimes(count)
    manager.destroy()
  },
)
