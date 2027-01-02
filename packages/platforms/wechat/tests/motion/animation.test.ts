import { createDecay, createSpring, rubberband } from 'one-touch/physics'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Worklet } from '../../src/types.ts'
import { mount, point } from '../surface.ts'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

function drag({ send }: ReturnType<typeof mount>, x: number, end = 50) {
  send('touchstart', 0, [point(0)])
  send('touchmove', 40, [point(x)])
  send('touchend', end, [], [point(x)])
}

it.each(['js', 'wxs'] as const)(
  'matches free decay and resumes from rest in %s',
  mode => {
    const surface = mount('pan', mode)
    const { data, events, send } = surface

    data.inertia = true
    data.emitMove = false
    drag(surface, 40)
    expect(events.mock.calls.map(([name]) => name)).toStrictEqual(['panend'])
    vi.advanceTimersByTime(1300)
    const target = createDecay(40, 1)(1300).value

    expect(data.view.x).toBeCloseTo(target)
    expect(events.mock.calls.map(([name]) => name)).toStrictEqual([
      'panend',
      'settle',
    ])
    send('touchstart', 1400, [point(0)])
    send('touchend', 1500, [], [point(5)])
    expect(data.view.x).toBeCloseTo(target + 5)
  },
)

it.each(['js', 'wxs'] as const)(
  'selects the closest allowed projected target and respects axis lock in %s',
  mode => {
    const surface = mount('transform', mode)
    const { data, events } = surface

    data.inertia = true
    data.axis = 'x'
    data.snapX = [0, 80, 160, 240]
    data.snapY = [80]
    data.maxX = 200
    drag(surface, 40)
    vi.runAllTimers()
    expect(data.view).toMatchObject({
      x: 160,
      y: 0,
    })
    expect(events.mock.lastCall?.[0]).toBe('settle')
  },
)

it.each(['js', 'wxs'] as const)(
  'resists overscroll, returns to the bound and bypasses animation on cancellation in %s',
  mode => {
    const surface = mount('pan', mode)
    const { data, events, send } = surface

    data.rebound = 40
    data.maxX = 100
    drag(surface, 140)
    expect(events.mock.lastCall?.[1]).toMatchObject({
      x: rubberband(140, 0, 100, 40),
    })
    vi.runAllTimers()
    expect(data.view.x).toBe(100)
    send('touchstart', 700, [point(0)])
    send('touchmove', 720, [point(120)])
    send('touchcancel', 730, [])
    expect(events.mock.lastCall?.[1]).toMatchObject({
      x: 100,
      cancelled: true,
    })
    expect(vi.getTimerCount()).toBe(0)
  },
)

it.each(['js', 'wxs'] as const)(
  'interrupts the spring at the last displayed frame in %s',
  mode => {
    const surface = mount('pan', mode)
    const { data, send, events } = surface

    data.snapX = [100]
    drag(surface, 40)
    vi.advanceTimersByTime(96)
    send('touchstart', 150, [point(0)])
    send('touchcancel', 160, [])
    vi.runAllTimers()
    expect(data.view.x).toBeCloseTo(createSpring(40, 100)(96).value)
    expect(events.mock.calls.map(([name]) => name)).not.toContain('settle')
  },
)

it('discards stale velocity and stops JS timers on hide, detach and disable', () => {
  const held = mount('pan', 'js')

  held.data.inertia = true
  drag(held, 40, 200)
  expect(vi.getTimerCount()).toBe(0)
  const a = mount('pan', 'js')
  const b = mount('pan', 'js')
  const c = mount('pan', 'js')

  for (const surface of [a, b, c]) {
    surface.data.snapX = [100]
    drag(surface, 30)
  }

  expect(vi.getTimerCount()).toBe(3)
  a.hide()
  b.detach()
  c.data.disabled = true
  c.refresh()
  expect(vi.getTimerCount()).toBe(0)
})

function createSkyline(deferStyle = false) {
  let attach: (info: { styleId: number }) => void
  let update: () => Record<string, string>
  let finish: (ok: boolean) => void
  const clear = vi.fn<(selector: string, ids: number[]) => void>()
  const cancelAnimation = vi.fn<Worklet['cancelAnimation']>()
  const api: Worklet = {
    shared(initial) {
      return {
        value: initial,
      }
    },
    timing(_to, options, callback) {
      finish = callback

      return options.duration * options.easing(0.5)
    },
    runOnJS: callback => callback,
    cancelAnimation,
  }
  const surface = mount('pan', 'auto', 'skyline', {
    api,
    clear,
    style(_selector, updater, _options, callback) {
      update = updater
      attach = callback

      if (!deferStyle) {
        callback({
          styleId: 0,
        })
      }
    },
  })

  surface.data.snapX = [100]

  return {
    surface,
    clear,
    cancelAnimation,
    attachStyle(styleId: number) {
      return attach({
        styleId,
      })
    },
    style: () => update()['transform'],
    finish: (completed = true) => finish(completed),
  }
}

it('renders Skyline frames with shared values and commits once', () => {
  const { surface, style, finish, clear } = createSkyline()

  drag(surface, 40)
  expect(surface.data.preview).toBeNull()
  expect(vi.getTimerCount()).toBe(0)
  const middle = createSpring(40, 100)(300).value

  expect(style()).toBe(`translate(${middle}px,0px) rotate(0deg) scale(1)`)
  finish()
  finish()
  expect(surface.data.view.x).toBe(100)
  expect(surface.events.mock.calls.map(([name]) => name)).toStrictEqual([
    'pan',
    'panend',
    'settle',
  ])
  surface.detach()
  expect(clear).toHaveBeenCalledExactlyOnceWith('.ot-motion', [0])
})

it('cancels worklet callbacks on hide and falls back when shared APIs are absent', () => {
  const { surface, finish, cancelAnimation, clear } = createSkyline()

  drag(surface, 40)
  surface.hide()
  finish()
  expect(cancelAnimation).toHaveBeenCalledOnce()
  expect(clear).toHaveBeenCalledOnce()
  expect(surface.data.view.x).toBe(0)
  const fallback = mount('pan', 'worklet', 'skyline')

  fallback.data.snapX = [100]
  drag(fallback, 40)
  vi.runAllTimers()
  expect(fallback.data.view.x).toBe(100)
})

it('ignores invalid targets, breaks ties by input order and leaves isolated zoom unchanged', () => {
  const surface = mount('pan', 'js')

  surface.data.snapX = [Number.NaN, 200, 80, 0]
  surface.data.maxX = 100
  drag(surface, 40)
  vi.runAllTimers()
  expect(surface.data.view.x).toBe(80)
  const zoom = mount('pinch', 'js')

  zoom.data.snapX = [80]
  zoom.data.inertia = true
  zoom.send('touchstart', 0, [point(0), point(10, 0, 2)])
  zoom.send('touchend', 40, [], [point(0), point(30, 0, 2)])
  expect(zoom.data.view.scale).toBe(3)
  expect(zoom.data.view.x).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})

it('discards pair velocity on a partial lift', () => {
  const surface = mount('transform', 'js')

  surface.data.inertia = true
  surface.send('touchstart', 0, [point(0), point(10, 0, 2)])
  surface.send('touchend', 20, [point(20)], [point(30, 0, 2)])
  surface.send('touchend', 30, [], [point(20)])
  expect(surface.data.view.x).toBe(20)
  expect(vi.getTimerCount()).toBe(0)
})

it('reads and interrupts imperative Skyline animations without a stale settle', () => {
  const { surface, style, finish } = createSkyline()
  const { host, methods, events } = surface

  methods.animateTo.call(host, {
    x: 60,
  })
  expect(style()).toBe('translate(30px,0px) rotate(0deg) scale(1)')
  expect(methods.getState.call(host)).toMatchObject({
    renderer: 'worklet',
    animating: true,
    transform: {
      x: 30,
    },
  })
  methods.stop.call(host)
  finish()
  expect(events).not.toHaveBeenCalled()
  expect(surface.data.view.x).toBe(30)
})

it('matches replay samples at the middle and end of a Skyline spring', () => {
  const { surface, finish } = createSkyline()
  const { host, methods, data } = surface
  const frames = [
    {
      type: 'touchstart',
      timeStamp: 0,
      touches: [point(0)],
      changedTouches: [point(0)],
    },
    {
      type: 'touchmove',
      timeStamp: 40,
      touches: [point(40)],
      changedTouches: [point(40)],
    },
    {
      type: 'touchend',
      timeStamp: 50,
      touches: [],
      changedTouches: [point(40)],
    },
  ]
  const samples = methods.replay.call(host, frames, {
    includeAnimation: true,
    frameInterval: 300,
  })

  drag(surface, 40)
  expect(samples.at(-2)?.view).toMatchObject(methods.getTransform.call(host))
  finish()
  expect(samples.at(-1)?.view).toMatchObject(data.view)
})

function startDirectionalSnap(surface: ReturnType<typeof mount>) {
  Object.assign(surface.data, {
    snapX: [0, 100, 200],
    snapMode: 'direction',
    springOptions: {
      mass: 1,
      stiffness: 100,
      damping: 20,
      duration: 400,
    },
  })
  drag(surface, 20)
}

it.each(['js', 'wxs'] as const)(
  'samples configured springs and directional snaps in %s',
  mode => {
    const surface = mount('pan', mode)

    startDirectionalSnap(surface)
    vi.runAllTimers()
    expect(surface.data.view.x).toBe(100)
  },
)

it('samples configured springs and directional snaps in skyline', () => {
  const sky = createSkyline()

  startDirectionalSnap(sky.surface)
  expect(sky.style()).toContain(String(100 - 80 * 3 * Math.exp(-2)))
  sky.finish()
  expect(sky.surface.data.view.x).toBe(100)
})

it.each(['js', 'wxs'] as const)(
  'snaps across zero and supports capped velocity projection in %s',
  mode => {
    const surface = mount('transform', mode)
    const { send, data, methods, host } = surface

    Object.assign(data, {
      snapAngles: [0, 90],
      snapTolerance: 5,
    })
    methods.rotateTo.call(host, 357)
    send('touchstart', 0, [point(0)])
    send('touchend', 10, [], [point(0)])
    vi.runAllTimers()
    expect(data.view.rotation).toBe(360)
    Object.assign(data, {
      snapX: [0, 100, 200],
      snapMode: 'velocity',
      inertiaOptions: {
        maxVelocity: 0.4,
        deceleration: Math.exp(-0.005),
      },
    })
    drag(surface, 40)
    vi.runAllTimers()
    expect(data.view.x).toBe(100)
  },
)

it('distinguishes mandatory stops from velocity projection and cancels spring commands', () => {
  const surface = mount('pan', 'js')
  const { data, methods, host } = surface

  Object.assign(data, {
    snapX: [0, 100, 200],
    inertia: true,
    snapMode: 'mandatory',
  })
  drag(surface, 40)
  vi.runAllTimers()
  expect(data.view.x).toBe(0)
  methods.animateTo.call(
    host,
    {
      x: 100,
    },
    {
      type: 'spring',
      stiffness: 100,
      mass: 1,
      damping: 20,
      duration: 400,
    },
  )
  vi.advanceTimersByTime(160)
  const position = methods.getTransform.call(host).x

  expect(position).toBeCloseTo(100 - 260 * Math.exp(-1.6))
  methods.stop.call(host)
  vi.runAllTimers()
  expect(data.view.x).toBe(position)
})

it('compares detached samples and real writes across JS, WXS and simulated Skyline', () => {
  const sky = createSkyline()
  const surfaces = [mount('pan', 'js'), mount('pan', 'wxs'), sky.surface]

  for (const surface of surfaces) {
    const { methods, host, data } = surface

    data.snapX = [100]
    const samples = methods.replayScenario.call(host, [
      {
        type: 'touch',
        frames: [
          {
            type: 'touchstart',
            timeStamp: 0,
            touches: [point(0)],
            changedTouches: [point(0)],
          },
          {
            type: 'touchmove',
            timeStamp: 40,
            touches: [point(40)],
            changedTouches: [point(40)],
          },
          {
            type: 'touchend',
            timeStamp: 50,
            touches: [],
            changedTouches: [point(40)],
          },
        ],
      },
      {
        type: 'wait',
        duration: 600,
      },
    ])

    methods.startProfile.call(host)
    drag(surface, 40)
    expect(samples.at(-1)?.views).toMatchObject({
      self: {
        x: 100,
      },
    })
  }

  sky.finish()
  vi.runAllTimers()
  expect(surfaces.map(({ data }) => data.view.x)).toStrictEqual([100, 100, 100])
  const reports = surfaces.map(({ methods, host }) =>
    methods.stopProfile.call(host),
  )

  expect(reports[0]?.setData).toBeGreaterThan(1)
  expect(reports[1]?.bridgeCalls).toBeGreaterThan(0)
  expect(reports[2]).toMatchObject({
    setData: 1,
    bridgeCalls: 0,
  })
})

it('clears a Skyline style registered after the surface detached', () => {
  const skyline = createSkyline(true)
  const { surface, clear } = skyline

  surface.detach()
  expect(clear).not.toHaveBeenCalled()
  skyline.attachStyle(42)
  expect(clear).toHaveBeenCalledExactlyOnceWith('.ot-motion', [42])
})

it('keeps a committed Skyline translation after a drag without a release plan', () => {
  const { surface, style } = createSkyline()

  surface.data.snapX = []
  drag(surface, 35)
  expect(style()).toBe('translate(35px,0px) rotate(0deg) scale(1)')
  expect(surface.data.view.x).toBe(35)
  expect(surface.events.mock.calls.map(([name]) => name)).toStrictEqual([
    'pan',
    'panend',
  ])
  surface.detach()
})

it.each([
  ['activate', ['activate']],
  ['handoff', ['activate', 'handoff']],
] as const)(
  'discards the obsolete drag frame when a %s listener replaces the session',
  (signal, expected) => {
    const { data, events, send, methods, host, detach } = mount(
      'pan',
      'js',
      'webview',
      true,
    )

    Object.assign(data, {
      axis: 'x',
      maxX: 20,
      handoff: true,
      minDistance: 5,
    })

    const listeners = new Map<string, () => void>([
      [
        signal,
        () =>
          methods.setTransform.call(host, {
            x: 7,
          }),
      ],
    ])

    events.mockImplementation(name => listeners.get(name)?.())
    send('touchstart', 0, [point(0)])
    send('touchmove', 20, [point(50)])
    expect(events.mock.calls.map(([name]) => name)).toStrictEqual(expected)
    expect(data.preview).toBeNull()
    expect(methods.getTransform.call(host).x).toBe(7)
    expect(methods.getState.call(host).active).toBe(false)
    detach()
  },
)

it('ignores an unfinished Skyline callback and releases the animation on detach', () => {
  const { surface, finish, cancelAnimation, clear } = createSkyline()

  drag(surface, 40)
  finish(false)
  expect(surface.data.view.x).toBe(0)
  expect(surface.events.mock.lastCall?.[0]).toBe('panend')
  surface.detach()
  finish(true)
  expect(cancelAnimation).toHaveBeenCalledOnce()
  expect(clear).toHaveBeenCalledOnce()
  expect(surface.events.mock.lastCall?.[0]).toBe('panend')
})

it('ignores a pending setData completion after a page hides and resumes', () => {
  const { host, methods, hide, show, events, data, detach } = mount('pan', 'js')
  const writes = vi.spyOn(host, 'setData').mockImplementationOnce(patch => {
    Object.assign(data, patch)
  })

  methods.animateTo.call(
    host,
    {
      x: 80,
    },
    {
      duration: 0,
    },
  )
  const complete = writes.mock.calls[0]?.[1]

  expect(complete).toBeTypeOf('function')
  hide()
  show()
  methods.setTransform.call(host, {
    x: 25,
  })
  complete?.()
  expect(data.view.x).toBe(25)
  expect(events).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
  detach()
})
