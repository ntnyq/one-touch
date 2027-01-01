import { expect, it } from 'vitest'
import { mount, point } from '../surface.ts'

it.each(['js', 'wxs'] as const)(
  'applies direction, angle, delay, speed and distance once in %s',
  mode => {
    const { data, send, events } = mount('pan', mode, 'webview', true)

    Object.assign(data, {
      direction: 'left',
      maxAngle: 45,
      minVelocity: 0.1,
      minDistance: 10,
      activationDelay: 100,
      axis: 'x',
      emitMove: false,
    })
    send('touchstart', 0, [point(0)])
    send('touchmove', 60, [point(-4)])
    expect(events).not.toHaveBeenCalled()
    send('touchmove', 100, [point(-10, -10)])
    send('touchend', 120, [], [point(8)])
    expect(events.mock.calls.map(([name]) => name)).toStrictEqual([
      'activate',
      'dragend',
    ])
    expect(data.view.x).toBe(8)
    send('touchstart', 200, [point(0)])
    send('touchmove', 300, [point(30)])
    send('touchend', 340, [], [point(-30)])
    expect(events.mock.lastCall).toStrictEqual([
      'fail',
      {
        reason: 'direction',
      },
    ])
    send('touchstart', 400, [point(0)])
    send('touchend', 500, [], [point(-10, 11)])
    expect(events.mock.lastCall).toStrictEqual([
      'fail',
      {
        reason: 'angle',
      },
    ])
    send('touchstart', 600, [point(0)])
    send('touchend', 800, [], [point(-10)])
    expect(events.mock.lastCall).toStrictEqual([
      'fail',
      {
        reason: 'velocity',
      },
    ])
    send('touchstart', 900, [point(0)])
    send('touchend', 980, [], [point(-10)])
    expect(events.mock.lastCall).toStrictEqual([
      'fail',
      {
        reason: 'delay',
      },
    ])
    expect(data.view.x).toBe(8)
  },
)

it.each(['js', 'wxs'] as const)(
  'tracks the primary finger through reordered input and cancels excess contacts in %s',
  mode => {
    const { data, events, send } = mount('pan', mode)
    const b = point(80, 20, 2)
    const c = point(50, 30, 3)

    data.minPointers = 2
    data.maxPointers = 2
    send('touchstart', 0, [point(0)])
    send('touchmove', 5, [point(8)])
    expect(events).not.toHaveBeenCalled()
    send('touchstart', 10, [point(8), b])
    send('touchmove', 20, [b, point(24)])
    send('touchend', 30, [b], [point(27)])
    send('touchend', 40, [], [b])
    expect(data.view.x).toBe(19)
    expect(events.mock.calls.map(([name]) => name)).toStrictEqual([
      'activate',
      'pan',
      'panend',
    ])
    send('touchstart', 50, [point(0), b])
    send('touchmove', 60, [point(12), b])
    send('touchstart', 70, [point(12), b, c])
    expect(events.mock.calls.at(-2)).toStrictEqual([
      'cancel',
      {
        reason: 'pointers',
      },
    ])
    expect(events.mock.lastCall?.[1]).toMatchObject({
      cancelled: true,
      x: 19,
    })
  },
)

it('replays decisions without notifying the host', () => {
  const { data, replay, events } = mount('pan', 'wxs')

  data.minDistance = 10
  const frames = ['touchstart', 'touchmove', 'touchmove'].map(
    (type, index) => ({
      type,
      timeStamp: index * 10,
      touches: [point(index * 5)],
      changedTouches: [point(index * 5)],
    }),
  )

  expect(replay(frames).map(item => item.decision?.type)).toStrictEqual([
    undefined,
    undefined,
    'activate',
  ])
  expect(events).not.toHaveBeenCalled()
})

it.each(['js', 'wxs'] as const)(
  'forwards rejected directional input once through lift in %s',
  mode => {
    const { data, send, events } = mount('pan', mode)

    data.direction = 'left'
    data.maxAngle = 30
    data.axis = 'x'
    data.handoff = true
    send('touchstart', 0, [point(0)])
    send('touchmove', 10, [point(-1, 15)])
    send('touchend', 20, [], [point(-1, 22)])
    expect(events.mock.calls).toStrictEqual([
      [
        'fail',
        {
          reason: 'angle',
        },
      ],
      [
        'handoff',
        {
          axis: 'y',
          delta: 15,
          reason: 'direction',
        },
      ],
      [
        'handoff',
        {
          axis: 'y',
          delta: 7,
          reason: 'direction',
        },
      ],
    ])
    expect(data.view.x).toBe(0)
  },
)
