import { assert, expect, expectTypeOf, it, vi } from 'vitest'
import { createSession, INPUT_TYPE, normalizeTouch } from '../src/index.ts'
import type {
  Point,
  GestureFrame,
  GestureInput,
  InputType,
  TouchPoint,
} from '../src/index.ts'

const a = {
  id: 0,
  x: 0,
  y: 0,
}
const b = {
  id: 2,
  x: 4,
  y: 6,
}

function createInput(
  type: InputType,
  timeStamp: number,
  points: TouchPoint[],
  changedPoints = points,
): GestureInput {
  return {
    type,
    timeStamp,
    points,
    changedPoints,
  }
}

it('preserves zero pressure, native event types and lifted array-like contacts', () => {
  const touch = {
    identifier: 0,
    clientX: 1,
    clientY: 2,
    force: 0,
  }
  const raw = {
    touches: [],
    changedTouches: {
      0: touch,
      length: 1,
    },
    timeStamp: 0,
    detail: 'end',
  }
  const result = normalizeTouch('end', raw)

  touch.clientX = 10
  expect(result.rawEvent).toBe(raw)
  expect(result.changedPoints).toStrictEqual([
    {
      id: 0,
      x: 1,
      y: 2,
      pressure: 0,
    },
  ])
  const gesture = createSession<typeof raw>()

  expectTypeOf(gesture.feed(result)).toEqualTypeOf<
    GestureFrame<typeof raw> | undefined
  >()
  expectTypeOf(gesture.feed)
    .parameter(0)
    .toEqualTypeOf<GestureInput<typeof raw>>()
})

it('snapshots pen data when the input source reuses a sample', () => {
  const gesture = createSession()
  const pen = {
    tiltX: 0,
    tiltY: 0,
    twist: 5,
    tangentialPressure: 0,
  }
  const sample = {
    ...a,
    pen,
  }
  const first = gesture.feed(createInput('start', 0, [sample]))

  pen.twist = 87
  const moved = gesture.feed(createInput('move', 1, [sample]))

  pen.twist = 90
  expect(first?.points[0]?.pen?.twist).toBe(5)
  expect(first?.changedPoints[0]?.pen?.twist).toBe(5)
  expect(moved?.points[0]?.pen?.twist).toBe(87)
  expect(moved?.changedPoints[0]?.pen?.twist).toBe(87)
})

it('tracks arrival order, partial lifts and identifier reuse', () => {
  const gesture = createSession()
  const first = gesture.feed(createInput('start', 10, [b]))

  expect(first).toMatchObject({
    isFirst: true,
    duration: 0,
  })
  expect(gesture.feed(createInput('start', 20, [a, b], [a]))).toMatchObject({
    center: {
      x: 2,
      y: 3,
    },
    points: [b, a],
    isFirst: false,
  })
  const moved = {
    ...b,
    x: 10,
  }

  expect(
    gesture.feed(createInput('move', 30, [a, moved]))?.points,
  ).toStrictEqual([moved, a])
  moved.x = 20
  expect(gesture.getState()?.points[0]?.x).toBe(10)
  expect(gesture.feed(createInput('end', 40, [a], [b]))?.isLast).toBe(false)
  expect(
    gesture.feed(createInput('start', 45, [b, a], [b]))?.points,
  ).toStrictEqual([a, b])
  expect(gesture.feed(createInput('end', 50, [], [b, a]))).toMatchObject({
    center: {
      x: 2,
      y: 3,
    },
    duration: 40,
    isLast: true,
  })
  expect(gesture.getState()).toBeUndefined()
  expect(gesture.feed(createInput('start', 60, [a]))?.duration).toBe(0)
})

it('rejects duplicate IDs and invalid times and ignores orphan or empty moves', () => {
  const gesture = createSession()

  expect(gesture.feed(createInput('move', 0, [b]))).toBeUndefined()
  expect(gesture.feed(createInput('start', 0, []))).toBeUndefined()
  gesture.feed(createInput('start', 10, [a]))
  expect(() => gesture.feed(createInput('move', 12, [a, a]))).toThrow(
    RangeError,
  )
  expect(() => gesture.feed(createInput('move', Number.NaN, [a]))).toThrow(
    RangeError,
  )
  expect(gesture.feed(createInput('move', 14, []))).toBeUndefined()
  expect(gesture.feed(createInput('move', 8, [a]))?.duration).toBe(0)
  expect(gesture.feed(createInput('cancel', 20, []))).toMatchObject({
    center: {
      x: 0,
      y: 0,
    },
    duration: 10,
    isLast: true,
  })
})

it('isolates sessions, cancels once on disable and silently resets or destroys', () => {
  const onInput = vi.fn<(frame: GestureFrame) => void>()
  const gesture = createSession({
    onInput,
  })
  const other = createSession()
  const start = createInput('start', 1, [b])

  gesture.feed(start)
  other.feed(start)
  gesture.disable()
  gesture.cancel()
  expect(onInput).toHaveBeenLastCalledWith(
    expect.objectContaining({
      type: 'cancel',
      changedPoints: [b],
    }),
  )
  expect(gesture.feed(start)).toBeUndefined()
  expect(other.getState()?.points).toStrictEqual([b])
  gesture.enable()
  gesture.feed(start)
  gesture.reset()
  expect(gesture.getState()).toBeUndefined()
  gesture.feed(start)
  gesture.destroy()
  gesture.enable()
  expect(gesture.feed(start)).toBeUndefined()
  expect(onInput).toHaveBeenCalledTimes(4)
})

it('scopes global touch lists to contacts started in one area on request', () => {
  const local = {
    identifier: 0,
    clientX: 2,
    clientY: 3,
  }
  const other = {
    ...local,
    identifier: 3,
  }
  const event = {
    timeStamp: 0,
    touches: [other, local],
    changedTouches: [local],
  }

  expect(normalizeTouch('start', event).points).toHaveLength(2)
  const start = normalizeTouch('start', event, [])

  expect(start.points).toStrictEqual([
    {
      id: 0,
      x: 2,
      y: 3,
    },
  ])
  const end = normalizeTouch(
    'end',
    {
      ...event,
      touches: [other],
    },
    start.points,
  )

  expect(end.points).toStrictEqual([])
  expect(end.changedPoints).toStrictEqual(start.points)
})

it('keeps single moves scoped and admits a replacement only on start', () => {
  const touch = {
    identifier: a.id,
    clientX: 3,
    clientY: 4,
    force: 0,
  }
  const event = {
    timeStamp: 1,
    touches: [touch],
    changedTouches: [touch],
  }
  const session = createSession()
  const start = session.feed(normalizeTouch('start', event, []))

  touch.clientX = 6
  const move = session.feed(normalizeTouch('move', event, start?.points))

  expect(move?.points[0]).toStrictEqual({
    id: a.id,
    x: 6,
    y: 4,
    pressure: 0,
  })
  expect(Object.isFrozen(move?.points[0])).toBe(true)
  touch.identifier = b.id
  expect(
    session.feed(normalizeTouch('move', event, move?.points)),
  ).toBeUndefined()
  expect(session.getState()).toBe(move)
  expect(normalizeTouch('start', event, move?.points).points[0]?.id).toBe(b.id)
  session.destroy()
})

it('exposes the four input phases accepted by gesture sessions', () => {
  expect(INPUT_TYPE).toStrictEqual({
    start: 'start',
    move: 'move',
    end: 'end',
    cancel: 'cancel',
  })
  expectTypeOf<InputType>().toEqualTypeOf<'start' | 'move' | 'end' | 'cancel'>()
})

it('keeps a buffered frame stable when the host reuses a contact object', () => {
  const point = {
    ...a,
  }
  const gesture = createSession()
  const first = gesture.feed(createInput('start', 0, [point]))

  point.x = 45
  gesture.feed(createInput('move', 30, [point]))
  gesture.cancel()
  expect(first?.points).toStrictEqual([a])
  expect(first?.changedPoints).toStrictEqual([a])
  expect(first?.center.x).toBe(0)
})

it('does not resume a detached contact after a component switches surfaces', () => {
  const session = createSession()

  session.feed(createInput('start', 30, [a]))
  session.reset()
  expect(session.feed(createInput('end', 40, [], [a]))).toBeUndefined()
  const fresh = session.feed(createInput('start', 1, [a]))

  expect(fresh?.duration).toBe(0)
  expect(fresh?.timeStamp).toBe(1)
})

function collectFrameSummaries(origin: number) {
  const gesture = createSession()
  const inputs = [
    createInput('start', origin, [a, b]),
    createInput('end', origin + 0.5, [b], [a]),
    createInput('cancel', origin + 2, [], []),
  ]

  return inputs.map(value => {
    const frame = gesture.feed(value)

    return [frame?.center, frame?.duration, frame?.isLast]
  })
}

it('rebuilds frame centers and durations after shifting the input clock', () => {
  expect(collectFrameSummaries(100000)).toStrictEqual(collectFrameSummaries(0))
})

it('projects every snapshot once and preserves pressure across synthetic cancellation', () => {
  const frames: GestureFrame[] = []
  const gesture = createSession({
    mapPoint({ x, y }) {
      return {
        x: x + 10,
        y: y * 2,
      }
    },
    onInput: value => frames.push(value),
  })
  const point = {
    ...a,
    pressure: 0,
  }

  expect(
    gesture.feed(createInput('start', 0, [point, b]))?.center,
  ).toStrictEqual({
    x: 12,
    y: 6,
  })
  expect(
    gesture.feed(createInput('end', 1, [point], [b]))?.changedPoints,
  ).toStrictEqual([
    {
      id: 2,
      x: 14,
      y: 12,
    },
  ])
  gesture.cancel()
  expect(frames.at(-1)?.changedPoints).toStrictEqual([
    {
      ...point,
      x: 10,
    },
  ])
  expect(point.x).toBe(0)
})

it('leaves the last accepted state intact when projection fails', () => {
  const error = new Error('unavailable surface')
  const mapPoint = vi.fn<(point: Point) => Point>(value => value)
  const gesture = createSession({
    mapPoint,
  })
  const previous = gesture.feed(createInput('start', 0, [a]))

  expect(() =>
    gesture.feed(
      createInput('move', 1, [
        {
          ...a,
          x: NaN,
        },
      ]),
    ),
  ).toThrow(RangeError)
  mapPoint.mockImplementationOnce(() => {
    throw error
  })
  expect(() =>
    gesture.feed(
      createInput('move', 1, [
        {
          ...a,
          x: -1,
        },
      ]),
    ),
  ).toThrow(error)
  expect(gesture.getState()).toBe(previous)
})

it.each([NaN, Infinity, -Infinity])(
  'rejects raw %s before mapping either list',
  value => {
    const mapPoint = vi.fn<() => Point>(() => a)

    for (const gesture of [
      createSession(),
      createSession({
        mapPoint,
      }),
    ]) {
      expect(() =>
        gesture.feed(
          createInput(
            'start',
            0,
            [
              {
                ...a,
                x: value,
              },
            ],
            [a],
          ),
        ),
      ).toThrow(RangeError)
      const first = gesture.feed(createInput('start', 0, [a], [a]))

      expect(() =>
        gesture.feed(
          createInput(
            'end',
            1,
            [],
            [
              {
                ...a,
                y: value,
              },
            ],
          ),
        ),
      ).toThrow(RangeError)
      expect(gesture.getState()).toBe(first)

      expect(gesture.feed(createInput('cancel', 2, []))?.center).toStrictEqual({
        x: 0,
        y: 0,
      })
    }

    expect(mapPoint).toHaveBeenCalledTimes(2)
  },
)

it('rejects nonfinite mapper results for a final contact', () => {
  const mapPoint = vi.fn<(point: Point) => Point>(point => point)
  const gesture = createSession({
    mapPoint,
  })
  const start = gesture.feed(createInput('start', 0, [a]))

  mapPoint.mockReturnValueOnce({
    x: Infinity,
    y: 0,
  })
  expect(() => gesture.feed(createInput('end', 10, [], [a]))).toThrow(
    'Invalid mapped coordinates',
  )
  expect(gesture.getState()).toBe(start)
  gesture.cancel()
  expect(gesture.getState()).toBeUndefined()
})

it('cancels sparse terminal samples and duplicate active contacts', () => {
  const contact = {
    identifier: 1,
    clientX: 1,
    clientY: 0,
  }

  for (const touches of [[contact, contact], Array<typeof contact>(1)]) {
    const event = {
      touches,
      changedTouches: [contact],
      timeStamp: 1,
    }
    const frame = normalizeTouch('end', event)

    expect(frame.type).toBe('cancel')
    expect(frame.rawEvent).toBe(event)
    expect(frame.changedPoints).toStrictEqual([])
  }
})

it.each([NaN, -1, 0.5])('cancels an invalid host list length of %s', length => {
  const event = {
    timeStamp: 10,
    touches: {
      length,
    },
    changedTouches: [],
  }

  expect(normalizeTouch('end', event).type).toBe('cancel')
})

it.each(['start', 'move', 'end', 'cancel'] as const)(
  'normalizes a malformed %s without projecting partial contacts',
  type => {
    const raw = {
      touches: [
        {
          identifier: 1,
          clientX: 2,
          clientY: 3,
        },
      ],
      changedTouches: [
        {
          identifier: 1,
          clientX: 2,
          clientY: 3,
          force: Infinity,
        },
      ],
      timeStamp: 10,
    }
    const input = normalizeTouch(type, raw)
    const phases = {
      start: 'start',
      move: 'move',
      end: 'cancel',
      cancel: 'cancel',
    }

    expect(input.type).toBe(phases[type])
    expect(input.rawEvent).toBe(raw)
    expect(input.points).toStrictEqual([])
    expect(input.changedPoints).toStrictEqual([])
  },
)

it('protects shared frame data without freezing host objects', () => {
  const pen = {
    tiltX: 1,
    tiltY: 2,
    twist: 3,
    tangentialPressure: 0,
  }
  const sample = {
    ...a,
    pen,
  }
  const rawEvent = {
    handled: false,
  }
  const frames: GestureFrame[] = []
  const session = createSession({
    onInput: frame => frames.push(frame),
  })
  const frame = session.feed({
    ...createInput('start', 0, [sample]),
    rawEvent,
  })

  assert.isDefined(frame)
  expect(frame).toBe(frames[0])
  expect(frame).toBe(session.getState())
  expect(frame.rawEvent).toBe(rawEvent)
  expect(Reflect.set(frame, 'timeStamp', 10)).toBe(false)
  expect(Reflect.set(frame.center, 'x', 10)).toBe(false)

  for (const list of [frame.points, frame.changedPoints]) {
    const contact = list[0]

    assert.isDefined(contact)
    assert.isDefined(contact.pen)
    expect(Reflect.set(list, 'length', 0)).toBe(false)
    expect(Reflect.set(contact, 'x', 10)).toBe(false)
    expect(Reflect.set(contact.pen, 'tiltX', 10)).toBe(false)
  }

  sample.x = 40
  pen.tiltX = 90
  rawEvent.handled = true
  session.cancel()
  expect(frames[1]?.changedPoints[0]?.x).toBe(0)
  expect(frames[1]?.changedPoints[0]?.pen?.tiltX).toBe(1)
})

it('maps each list entry independently even with a shared id or reused object', () => {
  const point = {
    ...a,
  }
  const mapPoint = vi.fn<(point: Point) => Point>(({ x, y }) => ({
    x: x + 2,
    y,
  }))
  const session = createSession({
    mapPoint,
  })

  session.feed(createInput('start', 0, [point]))
  point.x = 10
  const frame = session.feed(createInput('move', 1, [point], [a]))

  expect(frame?.points[0]?.x).toBe(12)
  expect(frame?.changedPoints[0]?.x).toBe(2)
  session.cancel()
  expect(mapPoint).toHaveBeenCalledTimes(4)
})

it('scopes cancellation to admitted contacts without mapping survivors twice', () => {
  const c = {
    ...b,
    id: 3,
  }
  const session = createSession({
    pointerCancel: 'contact',
    mapPoint({ x, y }) {
      return {
        x: x + 10,
        y,
      }
    },
  })

  session.feed(createInput('start', 20, [a, b, c]))
  const partial = session.feed(
    createInput(
      'cancel',
      32,
      [
        c,
        b,
        a,
        {
          ...a,
          id: 9,
        },
      ],
      [b],
    ),
  )

  expect(partial).toMatchObject({
    type: 'cancel',
    isLast: false,
    isFirst: false,
    duration: 12,
    points: [
      {
        id: 0,
        x: 10,
      },
      {
        id: 3,
        x: 14,
      },
    ],
    changedPoints: [
      {
        id: 2,
        x: 14,
      },
    ],
    center: {
      x: 12,
      y: 3,
    },
  })
  expect(session.feed(createInput('cancel', 34, [a, c], [b]))).toBeUndefined()
  expect(session.getState()).toBe(partial)
  expect(session.feed(createInput('cancel', 36, [a, c], []))?.isLast).toBe(true)
  session.feed(createInput('start', 40, [a, b]))
  session.cancel()
  expect(session.getState()).toBeUndefined()
  session.destroy()
})

it('keeps session-wide cancellation as the default and validates the scope', () => {
  const session = createSession()

  session.feed(createInput('start', 0, [a, b]))
  expect(
    session.feed(createInput('cancel', 1, [a], [b]))?.points,
  ).toStrictEqual([])
  expect(() =>
    createSession({
      // @ts-expect-error Unknown cancellation scope from an untyped host.
      pointerCancel: 'unknown',
    }),
  ).toThrow(RangeError)
  session.destroy()
})
