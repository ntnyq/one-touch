import { expect, it } from 'vitest'
import { createPanTrace } from '../../../../../examples/wechat/panTrace.ts'
import { mount, point } from '../surface.ts'

function createSurface(mode: 'js' | 'wxs' | 'worklet', axis = 'y') {
  const surface = mount(
    'pan',
    mode,
    mode === 'worklet' ? 'skyline' : 'webview',
    true,
  )

  Object.assign(surface.data, {
    axis,
    axisThreshold: 8,
    minY: -64,
    maxY: 64,
    handoff: true,
    emitMove: false,
    rebound: 36,
  })
  surface.refresh()

  return surface
}

it.each(['js', 'wxs', 'worklet'] as const)(
  'matches the isolated trace on %s and conserves displacement',
  mode => {
    const { replay, send, events, data } = createSurface(mode)
    const trace = createPanTrace()
    const frames = replay(trace)

    expect(frames.map(frame => frame.view?.y)).toStrictEqual([
      undefined,
      undefined,
      -12,
      -64,
      -64,
      -52,
      -62,
    ])
    expect(frames.map(frame => frame.handoff?.delta)).toStrictEqual([
      undefined,
      undefined,
      undefined,
      -32,
      -16,
      undefined,
      undefined,
    ])
    expect(events).not.toHaveBeenCalled()
    expect(data.view.y).toBe(0)
    expect(data.preview).toBeNull()

    for (const frame of trace) {
      send(frame.type, frame.timeStamp, frame.touches, frame.changedTouches)
    }

    expect(events.mock.calls).toStrictEqual([
      [
        'handoff',
        {
          axis: 'y',
          reason: 'edge',
          delta: -32,
        },
      ],
      [
        'handoff',
        {
          axis: 'y',
          reason: 'edge',
          delta: -16,
        },
      ],
      [
        'dragend',
        {
          ...data.view,
          cancelled: false,
        },
      ],
    ])
    expect(data.view.y).toBe(-62)
    expect(replay(trace)[2]?.handoff?.delta).toBe(-10)
    expect(data.view.y).toBe(-62)
  },
)

it.each(['js', 'wxs'] as const)(
  'passes the full perpendicular distance through the final lift in %s',
  mode => {
    const { send, events, data } = createSurface(mode, 'x')

    send('touchstart', 0, [point(0)])
    send('touchmove', 5, [point(6, 3)])
    expect(events).not.toHaveBeenCalled()
    send('touchmove', 10, [point(5, 8)])
    send('touchmove', 15, [point(90, 8)])
    send('touchend', 18, [], [point(100, 3)])
    expect(events.mock.calls).toStrictEqual([
      [
        'handoff',
        {
          axis: 'y',
          delta: 8,
          reason: 'direction',
        },
      ],
      [
        'handoff',
        {
          axis: 'y',
          delta: -5,
          reason: 'direction',
        },
      ],
    ])
    expect(data.view.x).toBe(0)
    expect(data.preview).toBeNull()
  },
)

it.each(['js', 'wxs'] as const)(
  'chooses x on a tie, forwards lift overflow and handles reversal in %s',
  mode => {
    const { send, events, data } = createSurface(mode, 'auto')

    data.maxX = 10
    send('touchstart', 0, [point(0)])
    send('touchmove', 1, [point(8, 8)])
    send('touchend', 2, [], [point(17, 40)])
    expect(events.mock.calls[0]).toStrictEqual([
      'handoff',
      {
        axis: 'x',
        delta: 7,
        reason: 'edge',
      },
    ])
    expect(data.view.x).toBe(10)
    expect(data.view.y).toBe(0)
    send('touchstart', 3, [point(0)])
    send('touchmove', 4, [point(11)])
    send('touchmove', 5, [point(9)])
    send('touchend', 6, [], [])
    expect(data.view.x).toBe(8)
    expect(events.mock.calls.map(([name]) => name)).toStrictEqual([
      'handoff',
      'dragend',
      'handoff',
      'dragend',
    ])
  },
)

it.each(['js', 'wxs'] as const)(
  'discards jitter, cancels on a second contact and resets on a policy change in %s',
  mode => {
    const { send, events, data, refresh } = createSurface(mode)

    send('touchstart', 0, [point(0)])
    send('touchend', 1, [], [point(7, 7)])
    expect(events).not.toHaveBeenCalled()
    send('touchstart', 2, [point(0)])
    send('touchmove', 3, [point(0, 20)])
    send('touchstart', 4, [point(0, 20), point(30, 20, 2)])
    expect(events.mock.lastCall?.[1]).toMatchObject({
      y: 0,
      cancelled: true,
    })
    send('touchstart', 5, [point(0)])
    send('touchmove', 6, [point(0, 30)])
    data.handoff = false
    refresh()
    send('touchend', 7, [], [point(0, 100)])
    expect(events).toHaveBeenCalledOnce()
    expect(data.view.y).toBe(0)
  },
)

it('uses an independent threshold for pan and leaves other recognizers alone', () => {
  const { data, send, events } = mount('pan', 'js')

  data.axisThreshold = 8
  data.axis = 'auto'
  send('touchstart', 0, [point(0)])
  send('touchmove', 1, [point(4, 1)])
  send('touchmove', 2, [point(2, 8)])
  send('touchend', 3, [], [point(90, 12)])
  expect(events.mock.lastCall).toStrictEqual([
    'panend',
    {
      ...data.view,
      cancelled: false,
    },
  ])
  expect(data.view).toMatchObject({
    x: 0,
    y: 12,
  })
  expect(mount('pinch', 'js').replay(createPanTrace())).toStrictEqual([])
})
