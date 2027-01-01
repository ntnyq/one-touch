import { createGestureDriver } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import { consumeScroll } from '../../src/dom.ts'
import { createGesture } from '../../src/index.ts'
import type { Point } from '../../src/index.ts'
import { createNestedGesture } from '../../src/manager.ts'
import { createViewport } from '../../src/physics.ts'

it('counts transitions across partial lifts, replacement, reentry and cancel', () => {
  const log: string[] = []
  const gesture = createGesture({
    onMultiTouchStart: f => log.push(`start ${f.points.length}`),
    onMultiTouchEnd: f => log.push(`${f.type} ${f.points.length}`),
  })
  const listener = vi.fn<() => void>()

  gesture.once('multiTouchStart', listener)
  gesture.updateOptions({
    pan: {
      threshold: 3,
    },
  })

  function sendContactChange(type: 'start' | 'end', ...ids: number[]) {
    const points = ids.map(id => ({
      id,
      x: id,
      y: 0,
    }))

    gesture.feed({
      type,
      points,
      changedPoints: points,
      timeStamp: 0,
    })
  }

  sendContactChange('start', 1, 2)
  sendContactChange('start', 1, 2, 3)
  sendContactChange('end', 2, 3)
  sendContactChange('end', 2)
  sendContactChange('start', 2, 4)
  gesture.cancel()
  expect(log).toStrictEqual(['start 2', 'end 1', 'start 2', 'cancel 0'])
  expect(listener).toHaveBeenCalledTimes(1)
  gesture.once('multiTouchStart', listener)()
  sendContactChange('start', 1, 2)
  expect(listener).toHaveBeenCalledTimes(1)
  gesture.destroy()
})

it('unsubscribes before a throwing callback', () => {
  const gesture = createGesture()

  gesture.once('multiTouchStart', () => {
    throw new Error('once')
  })
  const pressContact = () =>
    gesture.feed({
      type: 'start',
      timeStamp: 0,
      points: [
        {
          x: 0,
          y: 0,
          id: 1,
        },
        {
          x: 1,
          y: 0,
          id: 2,
        },
      ],
      changedPoints: [],
    })

  expect(pressContact).toThrow('once')
  expect(pressContact).not.toThrow()
  gesture.destroy()
})

function canPanImage(offset: number, delta: number) {
  return offset < 50 || delta <= 0
}

it('transfers a zoomed image drag to the carousel at its right edge', () => {
  const view = createViewport(
    () => ({
      width: 100,
      height: 80,
    }),
    2,
  )

  view.zoom(2)
  const events: string[] = []
  const child = createGesture({
    onPan: ({ delta }) => view.pan(delta),
    onPanCancel: () => events.push('cancel'),
  })
  const parent = createGesture({
    onPan: ({ movement }) => events.push(`page ${movement.x}`),
    onPanEnd: () => events.push('end'),
  })
  const driver = createGestureDriver(() =>
    createNestedGesture([
      {
        gesture: child,
        accepts: (_, delta) => canPanImage(view.getState().x, delta.x),
      },
      {
        gesture: parent,
      },
    ]),
  )

  driver.press({
    x: 0,
    y: 0,
  })
  driver.move({
    x: 50,
    y: 0,
  })
  driver.move({
    x: 72,
    y: 0,
  })
  driver.release()
  expect(view.getState().x).toBe(50)
  expect(events).toStrictEqual(['cancel', 'page 22', 'end'])
  driver.destroy()
  child.destroy()
  parent.destroy()
})

it('delivers the remainder of a crossing move immediately', () => {
  let x = 0
  const pages: number[] = []
  const child = createGesture({
    onPan(e) {
      x += e.delta.x
    },
  })
  const parent = createGesture({
    onPan: e => pages.push(e.movement.x),
  })
  const driver = createGestureDriver(() =>
    createNestedGesture([
      {
        gesture: child,
        accepts(_, d) {
          return {
            ...d,
            x: Math.min(50 - x, d.x),
          }
        },
      },
      {
        gesture: parent,
      },
    ]),
  )

  driver.press()

  for (const position of [40, 70, 90]) {
    driver.move({
      x: position,
      y: 0,
    })
  }

  driver.release()
  expect([x, ...pages]).toStrictEqual([50, 20, 40])
  driver.destroy()
})

it('clears pending child taps when cancelling the parent', () => {
  const tap = vi.fn<() => void>()
  let accept = true
  const driver = createGestureDriver(clock =>
    createNestedGesture([
      {
        gesture: createGesture({
          clock,
          onSingleTap: tap,
        }),
        accepts: () => accept,
      },
      {
        gesture: createGesture({
          clock,
        }),
      },
    ]),
  )

  driver.press()
  driver.release()
  accept = false
  driver.press()
  driver.cancel()
  driver.advance(1000)
  expect(tap).not.toHaveBeenCalled()
  driver.destroy()
})

const createScrollContainer = (scrollTop: number) => ({
  scrollTop,
  scrollHeight: 200,
  clientHeight: 100,
  scrollLeft: 0,
  scrollWidth: 100,
  clientWidth: 100,
})

it('passes the signed remainder through two scroll containers in one move', () => {
  const inner = createScrollContainer(90)
  const outer = createScrollContainer(75)
  const pan = vi.fn<(y: number) => void>()
  const driver = createGestureDriver(() =>
    createNestedGesture([
      ...[inner, outer].map(element => ({
        gesture: createGesture(),
        accepts: (_: unknown, d: Point) => consumeScroll(element, d, 'y'),
      })),
      {
        gesture: createGesture({
          onPan: e => pan(e.delta.y),
        }),
      },
    ]),
  )

  driver.press()
  driver.move({
    x: 0,
    y: -60,
  })
  expect([inner.scrollTop, outer.scrollTop]).toStrictEqual([100, 100])
  expect(pan).toHaveBeenCalledWith(-25)
  driver.release()
  driver.destroy()
})

it('suppresses taps and holds when a drag hands off its last pixel', () => {
  const received: string[] = []
  const driver = createGestureDriver(clock =>
    createNestedGesture([
      {
        gesture: createGesture({
          clock,
        }),
        accepts(_, d) {
          return {
            ...d,
            x: Math.min(50, d.x),
          }
        },
      },
      {
        gesture: createGesture({
          clock,
          onTap: () => received.push('tap'),
          onSingleTap: () => received.push('single'),
          onDoubleTap: () => received.push('double'),
          onLongPress: () => received.push('hold'),
        }),
      },
    ]),
  )

  for (const wait of [0, 0, 600]) {
    driver.press({
      x: 0,
      y: 0,
    })
    driver.move({
      x: 51,
      y: 0,
    })
    driver.advance(wait)
    driver.release()
  }

  driver.advance(1000)
  expect(received).toStrictEqual([])
  driver.destroy()
})

it('clears later candidates even when an earlier reset fails', () => {
  let cancel!: () => void
  const tap = vi.fn<() => void>()
  const driver = createGestureDriver(clock => {
    const first = createGesture({
      clock,
    })
    const session = createNestedGesture([
      {
        gesture: {
          ...first,
          reset() {
            throw new Error('cleanup')
          },
        },
        accepts: () => false,
      },
      {
        gesture: createGesture({
          clock,
          onSingleTap: tap,
        }),
      },
    ])

    cancel = session.cancel

    return session
  })

  driver.press()
  driver.release()
  expect(cancel).toThrow('cleanup')
  driver.advance(1000)
  expect(tap).not.toHaveBeenCalled()
})

it('returns to the inner scroller on direction changes until native reservation', () => {
  const inner = createScrollContainer(95)
  const outer = createScrollContainer(20)
  const driver = createGestureDriver(() =>
    createNestedGesture(
      [inner, outer].map(element => ({
        gesture: createGesture(),
        accepts: (_: unknown, d: Point) => consumeScroll(element, d, 'y'),
      })),
      {
        native: (_, d) => d.x > 10,
        reselectOnDirectionChange: true,
      },
    ),
  )

  driver.press({
    x: 0,
    y: 0,
  })
  driver.move({
    x: 0,
    y: -10,
  })
  expect([inner.scrollTop, outer.scrollTop]).toStrictEqual([100, 25])
  driver.move({
    x: 0,
    y: -5,
  })
  expect([inner.scrollTop, outer.scrollTop]).toStrictEqual([95, 25])
  driver.move({
    x: 0,
    y: -20,
  })
  expect([inner.scrollTop, outer.scrollTop]).toStrictEqual([100, 35])
  driver.move({
    x: 20,
    y: -20,
  })
  driver.move({
    x: 20,
    y: 0,
  })
  expect([inner.scrollTop, outer.scrollTop]).toStrictEqual([100, 35])
  driver.destroy()
})
