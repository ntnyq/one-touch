import {
  createTestClock,
  createInput,
  createGestureDriver,
} from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import { createEdgeGestureDriver } from '../../../../tests/shared/edgeGesture.ts'
import { consumeScroll } from '../../src/dom.ts'
import { createGesture } from '../../src/index.ts'
import { createNestedGesture } from '../../src/manager.ts'
import { createEdgeSwipe } from '../../src/recognizers.ts'

it.each(['native', 'accepts', 'callback', 'range'])(
  'clears timers and recovers after %s fails',
  verifyRoutingFailure,
)

function verifyRoutingFailure(source: string) {
  const clock = createTestClock()
  const hold = vi.fn<() => void>()
  const failure = new Error(source)

  function throwAtStage(stage: string) {
    if (source === stage) {
      throw failure
    }
  }

  const child = createGesture({
    clock,
    onLongPress: hold,
    onPan: () => throwAtStage('callback'),
  })
  const parent = createGesture({
    clock,
    trace(e) {
      if (e.kind === 'reset') {
        throw new Error('cleanup')
      }
    },
  })
  const nested = createNestedGesture(
    [
      {
        gesture: child,
        accepts(_, d) {
          if (d.x) {
            throwAtStage('accepts')
          }

          return source === 'range'
            ? {
                x: d.x * 2,
                y: 0,
              }
            : true
        },
      },
      {
        gesture: parent,
      },
    ],
    {
      native(_, d) {
        if (d.x) {
          throwAtStage('native')
        }

        return false
      },
    },
  )
  const sendNestedInput = (type: 'start' | 'move', x: number) =>
    nested.feed(
      createInput(type, {
        points: [
          {
            id: 1,
            x,
            y: 0,
          },
        ],
      }),
    )

  sendNestedInput('start', 0)
  expect(() => sendNestedInput('move', 50)).toThrow(
    source === 'range' ? RangeError : failure,
  )
  expect(nested.getState()).toBeUndefined()
  expect(child.getState()).toBeUndefined()
  expect(clock.getPendingCount()).toBe(0)
  clock.advance(501)
  expect(hold).not.toHaveBeenCalled()
  sendNestedInput('start', 1)
  clock.advance(501)
  expect(hold).toHaveBeenCalledTimes(1)
  expect(() => nested.destroy()).toThrow('cleanup')
}

it.each(['cancel', 'disable', 'destroy', 'reset'] as const)(
  'resets each candidate once on %s',
  verifyNestedCleanup,
)

function verifyNestedCleanup(
  action: 'cancel' | 'disable' | 'destroy' | 'reset',
) {
  const counts: number[] = []
  const nested = createNestedGesture(
    [0, 1].map(i => ({
      gesture: createGesture({
        trace(e) {
          if (e.kind === 'reset') {
            counts.push(i)
          }
        },
      }),
    })),
  )

  nested.feed(
    createInput('start', {
      points: [
        {
          id: 1,
          x: 0,
          y: 0,
        },
      ],
    }),
  )
  nested[action]()
  expect(counts).toStrictEqual([0, 1])
}

it('preserves cancellation errors and resets remaining candidates', () => {
  const failure = new Error('cancel')
  const last = createGesture()
  const reset = vi.spyOn(last, 'reset')
  const nested = createNestedGesture([
    {
      gesture: createGesture({
        onTransformCancel() {
          throw failure
        },
      }),
    },
    {
      gesture: {
        ...createGesture(),
        reset() {
          throw new Error('cleanup')
        },
      },
    },
    {
      gesture: last,
    },
  ])

  nested.feed(
    createInput('start', {
      points: [
        {
          id: 1,
          x: 0,
          y: 0,
        },
      ],
    }),
  )
  expect(() => nested.disable()).toThrow(failure)
  expect(reset).toHaveBeenCalledTimes(1)
  expect(nested.getState()).toBeUndefined()
})

it('requires an actual edge press before an inward swipe', () => {
  const back = vi.fn<() => void>()
  const parent = createGesture({
    plugins: [createEdgeSwipe()],
    onEdgeSwipe: back,
  })
  const driver = createEdgeGestureDriver(parent)

  driver.press({
    x: 150,
    y: 0,
  })
  driver.move({
    x: 10,
    y: 0,
  })
  driver.advance(40)
  driver.move({
    x: 80,
    y: 0,
  })
  driver.release()
  expect(back).not.toHaveBeenCalled()
  driver.press({
    x: 10,
    y: 0,
  })
  driver.advance(40)
  driver.move({
    x: 80,
    y: 0,
  })
  driver.release()
  expect(back).toHaveBeenCalledTimes(1)
  driver.destroy()
})

it('keeps fractions through stationary moves and isolates late parents per press', () => {
  let top = 0
  const element = {
    get scrollTop() {
      return top
    },
    set scrollTop(y) {
      top = Math.round(y)
    },
    scrollLeft: 0,
    scrollWidth: 100,
    clientWidth: 100,
    scrollHeight: 200,
    clientHeight: 100,
  }
  const driver = createGestureDriver(() =>
    createNestedGesture([
      {
        gesture: createGesture(),
        accepts: f => f.isFirst,
      },
      {
        gesture: createGesture(),
        accepts: () => false,
      },
      {
        gesture: createGesture(),
        accepts: (_, d) => consumeScroll(element, d, 'y'),
      },
    ]),
  )
  const moveVertically = (y: number) =>
    driver.move({
      x: 0,
      y,
    })

  driver.press()
  moveVertically(-0.4)
  driver.release()
  driver.press()
  moveVertically(-0.2)
  expect(top).toBe(0)
  moveVertically(-0.2)
  moveVertically(-0.6)
  expect(top).toBe(1)
  driver.destroy()
})

it(
  'keeps the parent on rejection and reselects across axes and levels',
  verifyDirectionReversal,
)

function verifyDirectionReversal() {
  const owners: number[] = []
  const driver = createGestureDriver(() =>
    createNestedGesture(
      [0, 1, 2].map(i => ({
        gesture: createGesture({
          onInput(f) {
            if (f.type === 'move') {
              owners.push(i)
            }
          },
        }),
        accepts: (_, d) => i === 2 || (i === 1 ? d.y > 0 : d.y < 0),
      })),
      {
        reselectOnDirectionChange: true,
      },
    ),
  )

  driver.press()

  for (const [x, y] of [
    [20, 0],
    [-20, 0],
    [-20, 30],
    [-20, -10],
    [20, -10],
  ] as const) {
    driver.move({
      x,
      y,
    })
  }

  expect(owners).toStrictEqual([2, 2, 1, 0, 2])
  driver.destroy()
}
