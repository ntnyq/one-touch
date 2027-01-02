import { expect, it } from 'vitest'
import { mount, point } from '../surface.ts'

it.each(['js', 'wxs'] as const)(
  'throttles drag events without dropping the last frame in %s',
  mode => {
    const { data, send, events } = mount('pan', mode, 'webview', true)

    data.axis = 'auto'
    data.maxX = 65
    send('touchstart', 0, [point(0)])

    for (let i = 1; i <= 60; i++) {
      send('touchmove', i, [point(i, i * 0.5)])
    }

    expect(data.view.x).toBe(0)
    send('touchend', 61, [], [point(80, 120)])
    expect(events.mock.calls.map(([name]) => name)).toStrictEqual([
      'drag',
      'drag',
      'dragend',
    ])
    expect(events.mock.calls[1]?.[1]).toMatchObject({
      x: 51,
      y: 0,
    })
    expect(data.view).toMatchObject({
      x: 65,
      y: 0,
    })
    expect(data.preview).toBeNull()
    send('touchstart', 62, [point(20)])
    send('touchmove', 63, [point(10)])
    send('touchcancel', 64, [])
    expect(events.mock.calls[3]?.[1]).toMatchObject({
      x: 55,
    })
    expect(events.mock.lastCall?.[1]).toMatchObject({
      x: 65,
      cancelled: true,
    })
    expect(data.view.x).toBe(65)
    expect(data.preview).toBeNull()
  },
)

it.each(['js', 'wxs'] as const)(
  'recognizes only qualifying one-finger swipes in %s',
  mode => {
    const { send, events, data } = mount('swipe', mode)

    for (const [distance, time] of [
      [29, 10],
      [30, 101],
      [300, 501],
      [80, 0],
    ] as const) {
      send('touchstart', 0, [point(0)])
      send('touchend', time, [], [point(distance)])
    }

    send('touchstart', 0, [point(0)])
    send('touchmove', 10, [point(100)])
    send('touchcancel', 20, [])
    send('touchstart', 0, [point(0)])
    send('touchstart', 10, [point(0), point(10, 0, 2)])
    send('touchend', 20, [], [point(100)])
    expect(events).not.toHaveBeenCalled()
    send('touchstart', 0, [point(0)])
    send('touchmove', 80, [point(-30)])
    send('touchend', 100, [], [point(-30)])
    expect(events).toHaveBeenCalledExactlyOnceWith('swipe', {
      center: {
        x: -30,
        y: 0,
      },
      direction: 'left',
      movement: {
        x: -30,
        y: 0,
      },
      velocity: {
        x: -0.3,
        y: 0,
      },
    })
    expect(data.view.x).toBe(0)
  },
)

it.each(['pan', 'pinch', 'rotate', 'transform'] as const)(
  'matches %s between JS and WXS',
  gesture => {
    const second = point(15, 0, 2)
    const pairs = {
      pan: [],
      pinch: [second],
      rotate: [second],
      transform: [second],
    }
    const js = mount(gesture, 'js')
    const wxs = mount(gesture, 'wxs')

    for (const { send, data } of [js, wxs]) {
      data.moveInterval = 0
      send('touchstart', 0, [point(0)])
      send('touchmove', 10, [point(5)])

      for (const pair of pairs[gesture]) {
        send('touchstart', 15, [point(5), pair])
        send('touchmove', 20, [point(5, 20, 2), point(5)])
        send('touchmove', 20, [point(5, 20, 2), point(5)])
        send('touchend', 25, [point(5)], [point(5, 30, 2)])
      }

      send('touchend', 30, [], [point(5)])
    }

    expect(js.events.mock.calls).toStrictEqual(wxs.events.mock.calls)
    const counts = {
      pan: 2,
      pinch: 3,
      rotate: 3,
      transform: 4,
    }

    expect(js.events).toHaveBeenCalledTimes(counts[gesture])
    expect(js.events.mock.lastCall?.[0]).toBe(`${gesture}end`)
    expect(js.data.view).toStrictEqual(wxs.data.view)
    const expected = {
      pan: [5, 0, 1, 0],
      pinch: [0, 0, 3, 0],
      rotate: [0, 0, 1, 90],
      transform: [0, 15, 3, 90],
    }
    const { x, y, scale, rotation } = js.data.view

    expect([x, y, scale, rotation]).toStrictEqual(expected[gesture])
  },
)

it('resolves auto, resets only on changed settings and blocks disabled contacts', () => {
  expect(mount('pan', 'auto').data.useJs).toBe(false)
  expect(mount('pan', 'wxs', 'skyline').data.useJs).toBe(false)
  const { data, send, refresh, events } = mount('pan', 'auto', 'skyline')

  expect(data.useJs).toBe(true)
  data.emitMove = false
  send('touchstart', 0, [point(0)])
  send('touchmove', 10, [point(10)])
  refresh()
  expect(data.preview?.x).toBe(10)
  data.disabled = true
  refresh()
  expect(data.preview).toBeNull()
  send('touchend', 20, [], [point(20)])
  send('touchstart', 30, [point(0)])
  send('touchend', 40, [], [point(20)])
  expect(events).not.toHaveBeenCalled()
  data.disabled = false
  data.renderMode = 'wxs'
  refresh()
  send('touchstart', 50, [point(0)])
  send('touchend', 60, [], [point(30)])
  expect(data.view.x).toBe(30)
})

it('drops late WXS notifications from a hidden, replaced or detached surface', () => {
  const { host, data, methods, events, hide, show, detach } = mount(
    'pan',
    'wxs',
  )
  const view = {
    ...data.view,
    x: 75,
  }

  function deliver(id: number) {
    methods.reportDecision.call(host, {
      id,
      decision: {
        type: 'activate',
        reason: 'distance',
      },
    })
    methods.forwardHandoff.call(host, {
      id,
      handoff: {
        axis: 'x',
        delta: 10,
        reason: 'edge',
      },
    })
    methods.previewTransform.call(host, {
      ...view,
      id,
      cancelled: false,
    })
    methods.releaseTransform.call(host, {
      id,
      view,
    })
    methods.settleTransform.call(host, {
      id,
      view,
    })
    methods.commitSwipe.call(host, {
      id,
      swipe: {
        center: pointXY,
        movement: pointXY,
        velocity: pointXY,
        direction: 'right',
      },
    })
  }

  const pointXY = {
    x: 1,
    y: 0,
  }
  const previous = data.revision

  hide()
  deliver(data.revision)
  show()
  deliver(previous)
  expect(events).not.toHaveBeenCalled()
  expect(data.view.x).toBe(0)
  methods.releaseTransform.call(host, {
    id: data.revision,
    view,
  })
  expect(events).toHaveBeenCalledOnce()
  detach()
  deliver(data.revision)
  methods.setTransform.call(host, {
    x: 90,
  })
  expect(data.view.x).toBe(0)
  expect(events).toHaveBeenCalledOnce()
})
