import { afterEach, expect, it, vi } from 'vitest'
import { createGestureBehavior } from '../../src/components/gesture.ts'
import { mount, point } from '../surface.ts'

afterEach(() => {
  vi.useRealTimers()
})

function frame(
  type: string,
  timeStamp: number,
  touches: ReturnType<typeof point>[],
  changedTouches = touches,
) {
  return {
    type,
    timeStamp,
    touches,
    changedTouches,
  }
}

const first = point(0)
const second = point(40, 0, 2)
const third = point(80, 0, 3)
const multi = [
  frame('touchstart', 0, [first, second]),
  frame('touchmove', 20, [point(60, 20, 2), first]),
  frame('touchend', 40, [second], [point(4)]),
  frame('touchstart', 60, [second, third], [third]),
  frame('touchmove', 80, [point(80, 40, 3), second]),
  frame('touchend', 100, [], [second, point(100, 50, 3)]),
]
const drag = [
  frame('touchstart', 0, [first]),
  frame('touchmove', 40, [point(40)]),
  frame('touchend', 60, [], [point(50)]),
]

it.each(['js', 'wxs'] as const)(
  'replays contact replacement, reorder and lift against %s',
  mode => {
    const { host, methods, send, data, events } = mount('transform', mode)
    const result = methods.replay.call(host, multi)

    expect(events).not.toHaveBeenCalled()
    expect(data.view.scale).toBe(1)
    expect(result.at(-1)?.view?.scale).toBeGreaterThan(1)
    expect(result.at(-1)?.view?.rotation).not.toBe(
      result.at(-2)?.view?.rotation,
    )

    for (const input of multi) {
      send(input.type, input.timeStamp, input.touches, input.changedTouches)
    }

    expect(result.at(-1)?.view).toMatchObject(data.view)
  },
)

it.each(['js', 'wxs'] as const)(
  'replays each release curve against %s',
  mode => {
    vi.useFakeTimers()

    for (const config of [
      {
        inertia: true,
      },
      {
        snapX: [100],
      },
      {
        maxX: 30,
        rebound: 40,
      },
    ]) {
      const { host, methods, data, send, events } = mount('pan', mode)

      Object.assign(data, config)
      const samples = methods.replay.call(host, drag, {
        includeAnimation: true,
        frameInterval: 65,
      })

      expect(samples.at(-1)?.type).toBe('settle')
      expect(samples.at(-2)?.type).toBe('animation')
      expect(events).not.toHaveBeenCalled()
      expect(vi.getTimerCount()).toBe(0)

      for (const input of drag) {
        send(input.type, input.timeStamp, input.touches, input.changedTouches)
      }

      vi.runAllTimers()
      expect(samples.at(-1)?.view).toMatchObject(data.view)
    }
  },
)

it('clips a release at the next contact and restores its baseline on cancel', () => {
  const { host, methods, data } = mount('pan', 'js')

  data.snapX = [100]
  const samples = methods.replay.call(
    host,
    [
      ...drag,
      frame('touchstart', 145, [first]),
      frame('touchmove', 150, [point(10)]),
      frame('touchcancel', 170, []),
    ],
    {
      includeAnimation: true,
      frameInterval: 80,
    },
  )

  expect(samples[4]).toMatchObject({
    timeStamp: 145,
    type: 'animation',
  })
  expect(samples.at(-1)).toMatchObject({
    cancelled: true,
    view: samples[4]?.view,
  })
  expect(samples.map(sample => sample.type)).not.toContain('settle')
})

it('normalizes devtools input and reports activation and edge displacement', () => {
  const { host, methods, data } = mount('pan', 'js')

  Object.assign(data, {
    axis: 'x',
    maxX: 30,
    handoff: true,
    minDistance: 10,
  })
  const start = {
    x: 0,
    y: 0,
    id: 1,
  }
  const end = {
    ...start,
    x: 40,
  }
  const samples = methods.replay.call(
    host,
    {
      version: 1,
      frames: [
        {
          type: 'start',
          timeStamp: 0,
          points: [start],
          changedPoints: [start],
        },
        {
          type: 'move',
          timeStamp: 40,
          points: [end],
          changedPoints: [end],
        },
        {
          type: 'end',
          timeStamp: 60,
          points: [],
          changedPoints: [
            {
              ...end,
              x: 50,
            },
          ],
        },
      ],
    },
    {
      includeDecisions: true,
    },
  )

  expect(samples).toStrictEqual(
    methods.replay.call(host, drag, {
      includeDecisions: true,
    }),
  )
  expect(samples[1]).toMatchObject({
    decision: {
      type: 'activate',
    },
    consumed: {
      x: 30,
    },
    remaining: {
      x: 10,
    },
    axis: 'x',
  })
})

it('rejects invalid versions, intervals, timestamps and contacts', () => {
  const { host, methods } = mount('pan', 'js')

  expect(() =>
    methods.replay.call(host, {
      version: 2,
      frames: [],
    }),
  ).toThrow(RangeError)
  expect(() =>
    methods.replay.call(host, drag, {
      frameInterval: 0,
    }),
  ).toThrow(RangeError)

  for (const frames of [
    drag.toReversed(),
    [frame('touchstart', 0, [first, first])],
    [frame('touchend', 0, [], [point(NaN)])],
  ]) {
    expect(() => methods.replay.call(host, frames)).toThrow(RangeError)
  }
})

it('collects competition decisions and delayed taps on a private clock', () => {
  vi.useFakeTimers()
  const { methods } = createGestureBehavior()
  const host = {
    data: {
      composition: 'exclusive',
      gestures: ['swipe', 'pan'],
    },
    triggerEvent: vi.fn<(name: string, detail: object) => void>(),
  }
  const { events, decisions } = methods.replay.call(host, drag)

  expect(events.map(event => event.name)).toStrictEqual(['swipe'])
  expect(decisions).toContainEqual(
    expect.objectContaining({
      kind: 'failure',
      plugin: 'pan',
    }),
  )
  host.data.gestures = ['tap']
  const tap = methods.replay.call(host, [
    frame('touchstart', 0, [first]),
    frame('touchend', 10, [], [first]),
  ])

  expect(tap.events[0]?.name).toBe('singletap')
  expect(host.triggerEvent).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
})

it('stops an incomplete hold at its last sample and honors recorded deadlines', () => {
  const { methods } = createGestureBehavior()
  const host = {
    triggerEvent() {},
  }
  const start = frame('touchstart', 0, [first])

  expect(methods.replay.call(host, [start]).events).toStrictEqual([])
  expect(
    methods.replay.call(host, [start, frame('touchmove', 500, [first])]).events,
  ).toMatchObject([
    {
      name: 'longpress',
      timeStamp: 500,
    },
  ])
})

it('keeps handoff starts out of tap and hold recognition in versioned recordings', () => {
  const { methods } = createGestureBehavior()
  const host = {
    triggerEvent() {},
  }
  const contact = {
    id: 1,
    x: 0,
    y: 0,
  }
  const start = {
    type: 'start',
    timeStamp: 0,
    points: [contact],
    changedPoints: [contact],
  } as const
  const end = {
    type: 'end',
    timeStamp: 50,
    points: [],
    changedPoints: [contact],
  } as const

  expect(
    methods.replay.call(host, {
      version: 1,
      frames: [start],
    }).events,
  ).toStrictEqual([])

  for (const timeStamp of [50, 600]) {
    expect(
      methods.replay.call(host, {
        version: 1,
        frames: [
          {
            ...start,
            isHandoff: true,
          },
          {
            ...end,
            timeStamp,
          },
        ],
      }).events,
    ).toStrictEqual([])
  }

  expect(
    methods.replay.call(host, {
      version: 1,
      frames: [start, end],
    }).events,
  ).toMatchObject([
    {
      name: 'singletap',
      timeStamp: 350,
    },
  ])
})
