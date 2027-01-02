import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, point } from '../surface.ts'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe.each(['js', 'wxs'] as const)('%s controller', mode => {
  it('clamps partial writes, snapshots and layout changes', () => {
    const { host, data, methods, refresh } = mount('transform', mode)

    data.maxX = 60
    methods.setTransform.call(host, {
      x: 100,
      rotation: 90,
      scale: 3,
    })
    const snapshot = methods.getTransform.call(host)

    snapshot.scale = 1
    expect(methods.getState.call(host)).toMatchObject({
      renderer: mode,
      enabled: true,
      active: false,
      transform: {
        x: 60,
        scale: 3,
        rotation: 90,
      },
    })
    data.maxScale = 2
    data.minY = 10
    refresh()
    expect(data.view).toMatchObject({
      x: 60,
      y: 10,
      scale: 2,
      rotation: 90,
    })
    methods.reset.call(host)
    expect(data.view).toMatchObject({
      x: 0,
      y: 10,
      scale: 1,
      rotation: 0,
    })
  })
  it('stops at a sampled frame and cancels to the previous commit', () => {
    const { host, methods, events, data } = mount('transform', mode)

    methods.animateTo.call(
      host,
      {
        x: 80,
        scale: 3,
        rotation: 180,
      },
      {
        duration: 160,
      },
    )
    vi.advanceTimersByTime(80)
    expect(methods.getState.call(host)).toMatchObject({
      animating: true,
      transform: {
        x: 40,
        scale: 2,
        rotation: 90,
      },
    })
    methods.stop.call(host)
    methods.animateTo.call(host, {
      x: 120,
    })
    vi.advanceTimersByTime(32)
    methods.cancel.call(host)
    vi.runAllTimers()
    expect(data.view.x).toBe(40)
    expect(events).not.toHaveBeenCalled()
    methods.animateTo.call(
      host,
      {
        x: 0,
      },
      {
        duration: 0,
      },
    )
    expect(events).toHaveBeenCalledExactlyOnceWith(
      'settle',
      expect.objectContaining({
        x: 0,
        scale: 2,
      }),
    )
  })
  it('resumes a command on contact and respects parent disable', () => {
    const { host, methods, events, data, send, refresh } = mount(
      'pan',
      mode,
      'webview',
      true,
    )

    data.syncState = true
    methods.animateTo.call(
      host,
      {
        x: 80,
        rotation: 45,
        scale: 3,
      },
      {
        duration: 160,
      },
    )
    vi.advanceTimersByTime(80)
    send('touchstart', 0, [point(0)])
    send('touchmove', 20, [point(10)])
    expect(methods.getState.call(host)).toMatchObject({
      active: true,
      animating: false,
      transform: {
        x: 50,
        rotation: 0,
        scale: 1,
      },
    })
    methods.stop.call(host)
    send('touchend', 40, [], [point(20)])
    vi.runAllTimers()
    expect(data.view.x).toBe(50)
    expect(events.mock.calls.map(([name]) => name)).not.toContain('settle')
    methods.disable.call(host)
    send('touchstart', 80, [point(0)])
    send('touchend', 100, [], [point(60)])
    expect(data.view.x).toBe(50)
    data.disabled = true
    refresh()
    methods.enable.call(host)
    expect(methods.getState.call(host).enabled).toBe(false)
    data.disabled = false
    refresh()
    expect(methods.getState.call(host).enabled).toBe(true)
  })
  it('validates before interrupting and ignores detached callbacks', () => {
    const { host, methods, detach, events } = mount('transform', mode)

    methods.animateTo.call(host, {
      x: 40,
    })
    expect(() =>
      methods.setTransform.call(host, {
        scale: 0,
      }),
    ).toThrow(RangeError)
    expect(() =>
      methods.animateTo.call(
        host,
        {
          x: 60,
        },
        {
          duration: -1,
        },
      ),
    ).toThrow(RangeError)
    vi.runAllTimers()
    expect(methods.getTransform.call(host).x).toBe(40)
    methods.animateTo.call(host, {
      x: 80,
    })
    detach()
    vi.runAllTimers()
    expect(events).toHaveBeenCalledOnce()
    expect(methods.getState.call(host).enabled).toBe(false)
  })
})

it.each(['js', 'wxs'] as const)(
  'stops a release and rejects obsolete callbacks in %s',
  mode => {
    vi.useFakeTimers()
    const { host, methods, data, events, send, refresh } = mount('pan', mode)

    data.snapX = [100]
    send('touchstart', 0, [point(0)])
    send('touchend', 30, [], [point(40)])
    vi.advanceTimersByTime(80)
    const sample = methods.getTransform.call(host)

    expect(sample.x).toBeGreaterThan(40)
    expect(sample.x).toBeLessThan(100)
    methods.stop.call(host)
    expect(data.view.x).toBe(sample.x)
    methods.animateTo.call(host, {
      x: 90,
    })
    vi.advanceTimersByTime(32)
    data.maxX = 20
    refresh()
    vi.runAllTimers()
    expect(methods.getState.call(host)).toMatchObject({
      animating: false,
      transform: {
        x: 20,
      },
    })
    expect(events.mock.calls.map(([name]) => name)).not.toContain('settle')
  },
)

it('ignores stale WXS contact and settle callbacks during a replacement command', () => {
  const { host, methods, data, events, detach } = mount('transform', 'wxs')

  methods.animateTo.call(host, {
    x: 80,
  })
  const id = data.revision

  methods.animateTo.call(host, {
    x: 120,
  })
  const view = {
    ...data.view,
    x: 80,
  }

  methods.syncMotion.call(host, {
    id,
    start: true,
    active: true,
    view,
    plan: null,
  })
  methods.settleTransform.call(host, {
    id,
    view,
  })
  expect(methods.getState.call(host)).toMatchObject({
    active: false,
    animating: true,
  })
  expect(events).not.toHaveBeenCalled()
  vi.runAllTimers()
  expect(events).toHaveBeenCalledExactlyOnceWith(
    'settle',
    expect.objectContaining({
      x: 120,
    }),
  )
  detach()
})

it('keeps repeated enable and disable calls idempotent and ignores hidden commands', () => {
  const { host, methods, data, events, hide, detach } = mount('transform', 'js')

  methods.animateTo.call(host, {
    x: 80,
  })
  const revision = data.revision

  methods.enable.call(host)
  expect(data.revision).toBe(revision)
  expect(methods.getState.call(host).animating).toBe(true)
  methods.disable.call(host)
  const paused = data.revision

  methods.disable.call(host)
  expect(data.revision).toBe(paused)
  methods.enable.call(host)
  hide()
  methods.animateTo.call(
    host,
    {
      x: 100,
    },
    {
      duration: 0,
    },
  )
  detach()
  methods.animateTo.call(host, {
    x: 120,
  })
  expect(vi.getTimerCount()).toBe(0)
  expect(events).not.toHaveBeenCalled()
  expect(data.view.x).toBe(0)
})

it('abandons a pending animation if a touch starts before setData completes', () => {
  const { host, methods, send, data, events, detach } = mount('pan', 'js')
  const setData = vi.spyOn(host, 'setData').mockImplementationOnce(patch => {
    Object.assign(data, patch)
  })

  methods.animateTo.call(host, {
    x: 100,
  })
  const complete = setData.mock.calls[0]?.[1]

  expect(complete).toBeTypeOf('function')
  expect(methods.getState.call(host).animating).toBe(true)
  send('touchstart', 0, [point(0)])
  complete?.()
  expect(vi.getTimerCount()).toBe(0)
  send('touchend', 20, [], [point(30)])
  vi.runAllTimers()
  expect(data.view.x).toBe(30)
  expect(events.mock.calls.map(([name]) => name)).toStrictEqual(['panend'])
  detach()
})
