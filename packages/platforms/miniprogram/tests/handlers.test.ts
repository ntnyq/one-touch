import { createSession } from '@one-touch/core'
import type { Point } from '@one-touch/core'
import { expect, expectTypeOf, it, vi } from 'vitest'
import { createTouchHandlers } from '../src/index.ts'

const touch = {
  identifier: 0,
  clientX: 1,
  clientY: 2,
  force: 0,
}
const event = {
  touches: [touch],
  changedTouches: [touch],
  timeStamp: 4,
  detail: 'native',
}

function createTouchHandlerFixture() {
  const phases: string[] = []
  const gesture = createSession({
    onInput: frame => phases.push(frame.type),
  })

  return {
    phases,
    gesture,
    handlers: createTouchHandlers(gesture),
  }
}

it('keeps raw event types, detached callbacks and partial lifts', () => {
  const gesture = createSession<typeof event>()
  const { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel } =
    createTouchHandlers(gesture)
  const start = onTouchStart(event)

  expectTypeOf(start?.rawEvent).toEqualTypeOf<typeof event | undefined>()
  expect(start?.rawEvent).toBe(event)
  expect(start?.points[0]?.pressure).toBe(0)
  const second = {
    ...touch,
    identifier: 2,
  }

  onTouchStart({
    ...event,
    touches: [second, touch],
    changedTouches: [second],
  })
  expect(
    onTouchMove({
      ...event,
      touches: [second, touch],
    })?.points.map(p => p.id),
  ).toStrictEqual([0, 2])
  expect(
    onTouchEnd({
      ...event,
      touches: [second],
    })?.isLast,
  ).toBe(false)
  expect(
    onTouchCancel({
      ...event,
      touches: [],
      changedTouches: [],
    })?.isLast,
  ).toBe(true)
  expect(gesture.getState()).toBeUndefined()
  gesture.destroy()
  expect(onTouchStart(event)).toBeUndefined()
})

it('keeps two components independent when the platform reports all touches', () => {
  const first = createTouchHandlers(createSession())
  const second = createTouchHandlers(createSession())
  const other = {
    ...touch,
    identifier: 2,
  }
  const touches = [touch, other]

  first.onTouchStart(event)
  expect(
    second.onTouchStart({
      ...event,
      touches,
      changedTouches: [other],
    })?.points[0]?.id,
  ).toBe(2)
  expect(
    first.onTouchEnd({
      ...event,
      touches: [other],
    })?.isLast,
  ).toBe(true)
  expect(
    second.onTouchMove({
      ...event,
      touches,
      changedTouches: [other],
    })?.points,
  ).toHaveLength(1)
})

it('cancels every tracked contact even if the platform still lists one, then reuses its id', () => {
  const { phases, gesture, handlers } = createTouchHandlerFixture()
  const { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel } = handlers
  const second = {
    ...touch,
    identifier: 2,
    clientX: 15,
  }
  const pair = {
    ...event,
    touches: [touch, second],
    changedTouches: [touch, second],
  }

  expect(onTouchCancel(event)).toBeUndefined()
  expect(onTouchStart(pair)?.points.map(point => point.id)).toStrictEqual([
    0, 2,
  ])
  const interrupted = {
    ...event,
    timeStamp: 10,
    touches: [second],
  }
  const cancel = onTouchCancel(interrupted)

  expect(cancel?.rawEvent).toBe(interrupted)
  expect(cancel).toMatchObject({
    type: 'cancel',
    points: [],
    changedPoints: [
      {
        id: 0,
      },
    ],
    isLast: true,
    duration: 6,
  })
  expect(gesture.getState()).toBeUndefined()
  expect(onTouchMove(pair)).toBeUndefined()
  expect(onTouchEnd(pair)).toBeUndefined()
  expect(onTouchCancel(pair)).toBeUndefined()
  const restart = onTouchStart({
    ...pair,
    changedTouches: [second],
    timeStamp: 20,
  })

  expect(restart).toMatchObject({
    isFirst: true,
    duration: 0,
    points: [
      {
        id: 2,
      },
    ],
  })
  expect(phases).toStrictEqual(['start', 'cancel', 'start'])
})

it('keeps the last center on an empty cancellation and ignores a late release', () => {
  const { onTouchStart, onTouchEnd, onTouchCancel } =
    createTouchHandlers(createSession())
  const start = onTouchStart(event)
  const empty = {
    timeStamp: 12,
    touches: [],
    changedTouches: [],
  }
  const cancel = onTouchCancel(empty)

  expect(cancel?.center).toStrictEqual(start?.center)
  expect(cancel?.changedPoints).toStrictEqual([])
  expect(cancel?.rawEvent).toBe(empty)
  expect(
    onTouchEnd({
      ...event,
      touches: [],
    }),
  ).toBeUndefined()
})

it('does not readmit lifted contacts from a global list until their next start', () => {
  const { onTouchStart, onTouchMove, onTouchEnd } =
    createTouchHandlers(createSession())
  const second = {
    ...touch,
    identifier: 2,
  }
  const outside = {
    ...touch,
    identifier: 9,
  }
  const pair = {
    ...event,
    touches: [outside, touch, second],
    changedTouches: [touch, second],
  }

  onTouchStart(pair)
  const partial = onTouchEnd({
    ...event,
    touches: [outside, second],
  })

  expect(partial?.points.map(point => point.id)).toStrictEqual([2])
  const moved = {
    ...second,
    clientX: 25,
    force: 0.8,
  }
  const move = onTouchMove({
    ...event,
    touches: [touch, moved, outside],
    changedTouches: [moved],
  })

  expect(move?.points).toStrictEqual([
    {
      id: 2,
      x: 25,
      y: 2,
      pressure: 0.8,
    },
  ])
  const restored = onTouchStart({
    ...pair,
    changedTouches: [touch],
  })

  expect(restored?.points.map(point => point.id)).toStrictEqual([2, 0])
  expect(
    onTouchEnd({
      ...pair,
      touches: [outside],
    })?.isLast,
  ).toBe(true)
})

it('respects reset, disable and destruction through the original component callbacks', () => {
  const { phases, gesture, handlers } = createTouchHandlerFixture()

  handlers.onTouchStart(event)
  gesture.reset()
  expect(handlers.onTouchMove(event)).toBeUndefined()
  expect(handlers.onTouchStart(event)?.isFirst).toBe(true)
  gesture.disable()
  expect(handlers.onTouchStart(event)).toBeUndefined()
  gesture.enable()
  expect(handlers.onTouchMove(event)).toBeUndefined()
  expect(handlers.onTouchStart(event)?.isFirst).toBe(true)
  gesture.destroy()
  gesture.enable()

  for (const handler of Object.values(handlers)) {
    expect(handler(event)).toBeUndefined()
  }

  expect(phases).toStrictEqual(['start', 'start', 'cancel', 'start'])
})

it('discards late releases after cancellation and reuses the same contact ID', () => {
  const gesture = createSession<typeof event>()
  const handlers = createTouchHandlers(gesture)

  handlers.onTouchStart(event)
  const end = {
    ...event,
    touches: [],
  }

  handlers.onTouchCancel(end)
  expect(handlers.onTouchEnd(end)).toBeUndefined()
  expect(handlers.onTouchStart(event)?.isFirst).toBe(true)
  expect(handlers.onTouchEnd(end)?.isLast).toBe(true)
})

it('keeps sibling component handlers isolated when the host reuses identifiers', () => {
  const a = createSession()
  const b = createSession()
  const first = createTouchHandlers(a)
  const second = createTouchHandlers(b)

  first.onTouchStart(event)
  second.onTouchStart(event)
  a.destroy()
  expect(first.onTouchMove(event)).toBeUndefined()
  expect(
    second.onTouchEnd({
      ...event,
      touches: [],
    })?.isLast,
  ).toBe(true)
})

it('keeps captured samples independent when a host reuses a contact object', () => {
  const point = {
    ...touch,
  }
  const raw = {
    ...event,
    touches: [point],
    changedTouches: [point],
  }
  const handlers = createTouchHandlers(createSession())
  const first = handlers.onTouchStart(raw)

  point.clientX = 30
  const next = handlers.onTouchMove(raw)

  expect(first?.changedPoints[0]?.x).toBe(1)
  expect(next?.changedPoints[0]?.x).toBe(30)
})

it.each(['onTouchEnd', 'onTouchCancel'] as const)(
  'starts fresh after mapPoint rejects %s',
  handler => {
    const failure = new Error('projection')
    const mapPoint = vi.fn<(point: Point) => Point>(point => point)
    const gesture = createSession({
      mapPoint,
    })
    const handlers = createTouchHandlers(gesture)

    handlers.onTouchStart(event)
    mapPoint.mockImplementationOnce(() => {
      throw failure
    })
    expect(() =>
      handlers[handler]({
        ...event,
        touches: [],
      }),
    ).toThrow(expect.toSatisfy(error => error === failure))
    expect(
      handlers.onTouchStart({
        ...event,
        timeStamp: event.timeStamp + 590,
      }),
    ).toMatchObject({
      isFirst: true,
      duration: 0,
    })
  },
)

it('keeps the remaining contact when onInput throws after a partial lift', () => {
  const onInput = vi.fn<() => void>()
  const gesture = createSession({
    onInput,
  })
  const handlers = createTouchHandlers(gesture)
  const second = {
    ...touch,
    identifier: 2,
  }
  const touches = [touch, second]

  handlers.onTouchStart({
    ...event,
    touches,
    changedTouches: touches,
  })
  onInput.mockImplementationOnce(() => {
    throw new Error('accepted release')
  })
  expect(() =>
    handlers.onTouchEnd({
      ...event,
      touches: [second],
    }),
  ).toThrow('accepted release')
  expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([2])
})

it.each(['onTouchEnd', 'onTouchCancel'] as const)(
  'ignores invalid touch samples until %s',
  terminal => {
    const gesture = createSession()
    const handlers = createTouchHandlers(gesture)

    for (const raw of [
      null,
      {},
      {
        ...event,
        timeStamp: NaN,
      },
      {
        ...event,
        touches: [null],
      },
      {
        ...event,
        touches: [touch, touch],
      },
      {
        ...event,
        changedTouches: [
          {
            ...touch,
            identifier: NaN,
          },
        ],
      },
      {
        ...event,
        changedTouches: [
          {
            ...touch,
            clientX: Infinity,
          },
        ],
      },
      {
        ...event,
        touches: [
          {
            ...touch,
            force: NaN,
          },
        ],
      },
    ]) {
      const first = handlers.onTouchStart(event)

      expect(first?.isFirst).toBe(true)

      for (const handler of [handlers.onTouchStart, handlers.onTouchMove]) {
        expect(Reflect.apply(handler, undefined, [raw])).toBeUndefined()
        expect(gesture.getState()).toBe(first)
      }

      expect(Reflect.apply(handlers[terminal], undefined, [raw])).toMatchObject(
        {
          type: 'cancel',
        },
      )
      expect(gesture.getState()).toBeUndefined()
    }
  },
)

it('checks identifiers before scoping a partial move or release', () => {
  const gesture = createSession()
  const handlers = createTouchHandlers(gesture)
  const second = {
    ...touch,
    identifier: 2,
  }
  const touches = [touch, second]
  const first = handlers.onTouchStart({
    ...event,
    touches,
    changedTouches: touches,
  })
  const malformed = {
    ...second,
    identifier: NaN,
  }

  expect(first?.points).toHaveLength(2)
  expect(
    handlers.onTouchMove({
      ...event,
      touches: [touch, malformed],
    }),
  ).toBeUndefined()
  expect(gesture.getState()).toBe(first)
  expect(
    handlers.onTouchEnd({
      ...event,
      touches: [malformed],
    })?.type,
  ).toBe('cancel')
  expect(gesture.getState()).toBeUndefined()
})

it('continues the remaining local touch after a scoped native cancellation', () => {
  const gesture = createSession({
    pointerCancel: 'contact',
  })
  const handlers = createTouchHandlers(gesture)
  const other = {
    ...touch,
    identifier: 2,
  }
  const foreign = {
    ...touch,
    identifier: 3,
  }

  handlers.onTouchStart({
    ...event,
    touches: [touch, other],
    changedTouches: [touch, other],
  })
  const partial = handlers.onTouchCancel({
    ...event,
    touches: [other, foreign],
    changedTouches: [touch],
  })

  expect(partial?.isLast).toBe(false)
  expect(partial?.points.map(point => point.id)).toStrictEqual([2])
  expect(
    handlers.onTouchCancel({
      ...event,
      touches: [],
      changedTouches: [other],
    })?.isLast,
  ).toBe(true)
  expect(gesture.getState()).toBeUndefined()
  gesture.destroy()
})
