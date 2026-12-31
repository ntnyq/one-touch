import { createTestClock } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import { createGesture } from '../src/index.ts'
import { createManager } from '../src/manager.ts'
import { createTouchHandlers } from '../src/miniprogram.ts'
import {
  createMultiFingerSwipe,
  createPan,
  createTap,
} from '../src/recognizers.ts'

it.each([7, 8, 9, 10, 11])(
  'compares tap competition at %i px with and without a move',
  x => {
    for (const move of [[60], []]) {
      const origin = {
        id: 1,
        x: 0,
        y: 0,
      }
      const point = {
        ...origin,
        x,
      }
      const onTap = vi.fn<() => void>()
      const cases = [
        [
          createGesture({
            onTap,
          }),
          8,
        ],
        [
          createManager({
            onTap,
            plugins: [createTap()],
          }),
          Infinity,
        ],
        [
          createManager({
            onTap,
            plugins: [createTap(), createPan()],
          }),
          8,
        ],
        [
          createManager({
            onTap,
            plugins: [
              createTap(),
              createPan({
                threshold: 10,
              }),
            ],
          }),
          10,
        ],
        [
          createManager({
            onTap,
            plugins: [
              createTap(),
              createPan({
                axis: 'y',
              }),
            ],
          }),
          Infinity,
        ],
      ] as const

      for (const [gesture, threshold] of cases) {
        onTap.mockClear()
        gesture.feed({
          type: 'start',
          timeStamp: 0,
          points: [origin],
          changedPoints: [origin],
        })

        for (const timeStamp of move) {
          gesture.feed({
            type: 'move',
            timeStamp,
            points: [point],
            changedPoints: [point],
          })
        }

        gesture.feed({
          type: 'end',
          timeStamp: 100,
          points: [],
          changedPoints: [point],
        })
        expect(onTap).toHaveBeenCalledTimes(expectedTaps(x, move, threshold))
        gesture.destroy()
      }
    }
  },
)

it.each(['cancel', 'disable', 'pause', 'reset', 'destroy'] as const)(
  'clears pending single taps on %s',
  operation => {
    const clock = createTestClock()
    const onSingleTap = vi.fn<() => void>()
    const gesture = createGesture({
      clock,
      onSingleTap,
    })
    const point = {
      id: 1,
      x: 0,
      y: 0,
    }

    gesture.feed({
      type: 'start',
      timeStamp: 0,
      points: [point],
      changedPoints: [point],
    })
    gesture.feed({
      type: 'end',
      timeStamp: 10,
      points: [],
      changedPoints: [point],
    })
    expect(clock.getPendingCount()).toBe(1)
    gesture[operation]()
    gesture[operation]()
    expect(clock.getPendingCount()).toBe(0)
    clock.advance(500)
    expect(onSingleTap).not.toHaveBeenCalled()
    gesture.destroy()
  },
)

it.each(['onTouchEnd', 'onTouchCancel'] as const)(
  'clears holds after a malformed %s',
  method => {
    const clock = createTestClock()
    const onLongPress = vi.fn<() => void>()
    const onTap = vi.fn<() => void>()
    const gesture = createGesture({
      clock,
      onLongPress,
      onTap,
    })
    const handlers = createTouchHandlers(gesture)
    const point = {
      identifier: 1,
      clientX: 0,
      clientY: 0,
    }
    const event = {
      timeStamp: 0,
      touches: [point],
      changedTouches: [point],
    }

    handlers.onTouchStart(event)
    expect(clock.getPendingCount()).toBeGreaterThan(0)
    expect(
      handlers[method]({
        ...event,
        timeStamp: NaN,
        touches: [],
      })?.type,
    ).toBe('cancel')
    clock.advance(600)
    expect(onLongPress).not.toHaveBeenCalled()
    expect(onTap).not.toHaveBeenCalled()
    handlers.onTouchStart(event)
    handlers.onTouchEnd({
      ...event,
      touches: [],
    })
    expect(onTap).toHaveBeenCalledOnce()
    gesture.destroy()
  },
)

function expectedTaps(x: number, move: number[], threshold: number) {
  return Number(x <= 10 && (!move.length || x < threshold))
}

const points = (dx: number) =>
  [1, 2, 3].map(identifier => ({
    identifier,
    clientX: 120 + dx,
    clientY: 20 * identifier,
  }))

it('adds three-finger swipe to the preset through mini program handlers', () => {
  const offsets: number[] = []
  const onTap = vi.fn<() => void>()
  const gesture = createGesture({
    plugins: [
      createMultiFingerSwipe({
        pointers: 3,
      }),
    ],
    onMultiFingerSwipe(event) {
      offsets.push(event.movement.x)
    },
    onTap,
  })
  const handlers = createTouchHandlers(gesture)

  function swipe(start: number, dx: number, finish = handlers.onTouchEnd) {
    const contacts = points(0)

    handlers.onTouchStart({
      timeStamp: start,
      touches: contacts,
      changedTouches: contacts,
    })
    const moved = points(dx).toReversed()

    handlers.onTouchMove({
      timeStamp: start + 50,
      touches: moved,
      changedTouches: moved,
    })

    finish({
      timeStamp: start + 100,
      touches: [],
      changedTouches: moved,
    })
  }

  swipe(0, -80, handlers.onTouchCancel)
  swipe(200, 80)
  swipe(400, -2)
  expect(offsets).toStrictEqual([80])
  swipe(600, -80)
  expect(offsets).toStrictEqual([80, -80])
  expect(onTap).not.toHaveBeenCalled()
  const tap = points(0).slice(0, 1)

  handlers.onTouchStart({
    timeStamp: 800,
    touches: tap,
    changedTouches: tap,
  })
  handlers.onTouchEnd({
    timeStamp: 850,
    touches: [],
    changedTouches: tap,
  })
  expect(onTap).toHaveBeenCalledOnce()
  gesture.destroy()
})
