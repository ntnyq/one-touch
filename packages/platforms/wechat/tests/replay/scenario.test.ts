import { afterEach, expect, it, vi } from 'vitest'
import type { ScenarioStep } from '../../src/index.ts'
import { mount, point } from '../surface.ts'

afterEach(() => {
  vi.useRealTimers()
})

const drag: ScenarioStep = {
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
      timeStamp: 10,
      touches: [point(40)],
      changedTouches: [point(40)],
    },
    {
      type: 'touchend',
      timeStamp: 20,
      touches: [],
      changedTouches: [point(40)],
    },
  ],
}

it.each(['js', 'wxs', 'worklet'] as const)(
  'samples interrupted commands and releases without live writes in %s',
  mode => {
    vi.useFakeTimers()
    const { methods, host, data, events } = mount('pan', mode)
    const samples = methods.replayScenario.call(
      host,
      [
        {
          type: 'command',
          name: 'animateTo',
          view: {
            x: 100,
          },
          options: {
            duration: 100,
          },
        },
        {
          type: 'wait',
          duration: 50,
        },
        drag,
        {
          type: 'wait',
          duration: 1000,
        },
        {
          type: 'hide',
        },
        drag,
        {
          type: 'show',
        },
        {
          type: 'command',
          name: 'reset',
        },
      ],
      {
        frameInterval: 25,
        overrides: {
          snapX: [120],
        },
      },
    )

    expect(samples.find(s => s.type === 'touchend')?.views).toMatchObject({
      self: {
        x: 90,
      },
    })
    expect(samples.filter(s => s.type === 'settle')).toHaveLength(1)
    expect(samples.at(-2)?.views).toMatchObject({
      self: {
        x: 120,
      },
    })
    expect(samples.at(-1)?.views).toMatchObject({
      self: {
        x: 0,
      },
    })
    expect(data.view.x).toBe(0)
    expect(events).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  },
)

it('recomputes bounds on resize and discards hidden animations', () => {
  const { methods, host } = mount('transform', 'js')
  const result = methods.replayScenario.call(
    host,
    [
      {
        type: 'resize',
        width: 200,
        height: 100,
      },
      {
        type: 'command',
        name: 'zoomTo',
        scale: 2,
        focus: {
          x: 0,
          y: 50,
        },
      },
      {
        type: 'resize',
        width: 100,
        height: 100,
      },
      {
        type: 'command',
        name: 'animateTo',
        view: {
          x: 0,
        },
      },
      {
        type: 'hide',
      },
      {
        type: 'show',
      },
      {
        type: 'wait',
        duration: 600,
      },
    ],
    {
      overrides: {
        autoBounds: true,
      },
    },
  )

  expect(result[1]?.views).toMatchObject({
    self: {
      x: 100,
    },
  })
  expect(result.at(-1)?.views).toMatchObject({
    self: {
      x: 50,
    },
  })
  expect(result.some(s => s.type === 'settle')).toBe(false)
})

it.each<ScenarioStep>([
  {
    type: 'wait',
    duration: -1,
  },
  {
    type: 'resize',
    width: 0,
    height: 40,
  },
  {
    type: 'command',
    target: 'missing',
    name: 'reset',
  },
])('rejects invalid scenario steps', step => {
  const { methods, host } = mount('pan', 'js')

  expect(() => methods.replayScenario.call(host, [step])).toThrow(RangeError)
})

it.each([
  ['end', 3],
  ['decision', 3],
  ['interval', 5],
  ['frame', 7],
] as const)('counts real bridge calls for %s', (syncMode, count) => {
  const { methods, host, data, send } = mount('pan', 'wxs')

  Object.assign(data, {
    emitMove: false,
    syncState: true,
    syncMode,
    syncInterval: 50,
  })
  methods.startProfile.call(host)
  send('touchstart', 0, [point(0)])

  for (const t of [1, 21, 50, 51]) {
    send('touchmove', t, [point(t)])
  }

  send('touchend', 60, [], [point(60)])
  expect(methods.stopProfile.call(host)).toMatchObject({
    bridgeCalls: count,
    setData: 1,
  })
  expect(methods.stopProfile.call(host)).toBeNull()
  expect(data.view.x).toBe(60)
})

it('coalesces pending native writes and ignores callbacks after commit', () => {
  const { host, send, data, methods } = mount('pan', 'js')
  const callbacks: (() => void)[] = []

  host.setData = (patch, done) => {
    Object.assign(data, patch)

    callbacks.push(() => done?.())
  }
  methods.startProfile.call(host)
  send('touchstart', 0, [point(0)])

  for (const t of [1, 2, 3]) {
    send('touchmove', t, [point(t)])
  }

  expect(data.preview?.x).toBe(1)
  callbacks.shift()?.()
  expect(data.preview?.x).toBe(3)
  send('touchmove', 4, [point(4)])
  send('touchend', 5, [], [point(5)])

  for (const callback of callbacks) {
    callback()
  }

  expect(data.preview).toBeNull()
  expect(data.view.x).toBe(5)
  expect(methods.stopProfile.call(host)).toMatchObject({
    setData: 3,
    bridgeCalls: 0,
    inputMs: {
      count: 6,
    },
  })
})

it('measures JS timer intervals and discards a capture on detach', () => {
  vi.useFakeTimers()
  const { host, methods, detach } = mount('pan', 'js')

  methods.startProfile.call(host)
  methods.animateTo.call(
    host,
    {
      x: 50,
    },
    {
      duration: 64,
    },
  )
  vi.runAllTimers()
  expect(methods.stopProfile.call(host)).toMatchObject({
    duration: 64,
    frameMs: {
      p50: 16,
      p95: 16,
      p99: 16,
    },
    missedFrameRatio: 0,
  })
  methods.startProfile.call(host)
  detach()
  expect(methods.stopProfile.call(host)).toBeNull()
})

function flushView(time: number, callbacks: (() => void)[]) {
  if (time % 16 === 0) {
    callbacks.splice(0).forEach(callback => callback())
  }
}

it('bounds writes and bridge traffic for sixty moves with a delayed view callback', () => {
  vi.useFakeTimers()
  const js = mount('pan', 'js', 'webview', true)
  const wxs = mount('pan', 'wxs', 'webview', true)
  const callbacks: (() => void)[] = []

  js.host.setData = (patch, done) => {
    Object.assign(js.data, patch)
    callbacks.push(() => done?.())
  }

  for (const surface of [js, wxs]) {
    Object.assign(surface.data, {
      emitMove: false,
      syncMode: 'interval',
      syncInterval: 50,
    })
    surface.methods.startProfile.call(surface.host)
    surface.send('touchstart', 0, [point(0)])

    for (let time = 1; time <= 60; time++) {
      vi.advanceTimersByTime(1)
      surface.send('touchmove', time, [point(time)])
      flushView(time, callbacks)
    }

    surface.send('touchend', 61, [], [point(61)])
    callbacks.splice(0).forEach(callback => callback())
    expect(surface.data.view.x).toBe(61)
  }

  expect(js.methods.stopProfile.call(js.host)).toMatchObject({
    setData: 5,
    inputToViewMs: {
      count: 4,
      p95: 16,
    },
  })
  expect(wxs.methods.stopProfile.call(wxs.host)).toMatchObject({
    bridgeCalls: 5,
  })
})

it.each([
  ['stop', 60],
  ['cancel', 20],
] as const)(
  'replays %s halfway through an animation without a stale settle',
  (name, x) => {
    const { methods, host, data, events, detach } = mount('pan', 'js')
    const samples = methods.replayScenario.call(host, [
      {
        type: 'command',
        name: 'setTransform',
        view: {
          x: 20,
        },
      },
      {
        type: 'command',
        name: 'animateTo',
        view: {
          x: 100,
        },
        options: {
          duration: 100,
        },
      },
      {
        type: 'wait',
        duration: 50,
      },
      {
        type: 'command',
        name,
      },
      {
        type: 'wait',
        duration: 100,
      },
    ])

    expect(samples.at(-1)?.views).toMatchObject({
      self: {
        x,
      },
    })
    expect(samples.map(sample => sample.type)).not.toContain('settle')
    expect(data.view.x).toBe(0)
    expect(events).not.toHaveBeenCalled()
    detach()
  },
)

it.each([0, 0.5, Infinity, Number.NaN])(
  'rejects the invalid replay interval %s before sampling',
  frameInterval => {
    const { methods, host, detach } = mount('pan', 'js')

    expect(() =>
      methods.replayScenario.call(host, [drag], {
        frameInterval,
      }),
    ).toThrow('Invalid scenario interval')
    detach()
  },
)

it('excludes a delayed setData acknowledgement from a replacement profile', () => {
  const { host, methods, send, data, detach } = mount('pan', 'js')
  const writes = vi.spyOn(host, 'setData').mockImplementationOnce(patch => {
    Object.assign(data, patch)
  })

  methods.startProfile.call(host)
  send('touchstart', 0, [point(0)])
  send('touchmove', 20, [point(30)])
  const complete = writes.mock.calls[0]?.[1]

  expect(complete).toBeTypeOf('function')
  methods.stopProfile.call(host)
  methods.startProfile.call(host)
  complete?.()
  expect(methods.stopProfile.call(host)).toMatchObject({
    setData: 0,
    setDataMs: {
      count: 0,
    },
    inputToViewMs: {
      count: 0,
    },
  })
  detach()
})
