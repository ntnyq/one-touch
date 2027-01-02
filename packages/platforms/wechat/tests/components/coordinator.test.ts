import { afterEach, expect, it, vi } from 'vitest'
import { createCoordinator } from '../../src/components/coordinator.ts'
import { distributeScroll, resizeScroll } from '../../src/scroll/scroll.ts'
import type { Handoff } from '../../src/types.ts'
import { point } from '../surface.ts'

afterEach(() => {
  vi.useRealTimers()
})

function assertMomentum(detail: object | undefined): asserts detail is Handoff {
  if (!detail || !('delta' in detail) || typeof detail.delta !== 'number') {
    throw new Error('Missing handoff')
  }

  expect(detail).toHaveProperty('timeStamp')
  expect(detail).toMatchObject({
    axis: 'y',
    reason: 'edge',
    phase: 'inertia',
    velocity: -Math.exp(-0.005 * 16),
  })
}

function fixture(strategy = 'bidirectional') {
  const component = createCoordinator()
  const events = vi.fn<(name: string, detail: object) => void>()
  const data = {
    ...component.data,
    extents: [80, 40],
    size: 300,
    axis: 'y',
    axisThreshold: 6,
    strategy,
    inertia: false,
    snap: false,
  }

  type Rect = { width: number; height: number }
  const queue: ((rects: Rect[]) => void)[] = []
  const host = {
    data,
    triggerEvent: events,
    setData(patch: Partial<typeof data>) {
      Object.assign(data, patch)
    },
    createSelectorQuery() {
      return {
        select() {
          return {
            boundingClientRect() {},
          }
        },
        exec: (done: (rects: Rect[]) => void) => queue.push(done),
      }
    },
  }

  component.lifetimes.ready.call(host)

  function measure(height = 600, width = 240) {
    queue.shift()?.([
      {
        width: 240,
        height: 300,
      },
      {
        width,
        height,
      },
    ])
  }

  const { methods } = component

  function send(
    phase: 'start' | 'move' | 'end',
    timeStamp: number,
    y: number,
    x = 0,
  ) {
    const touch = point(x, y)

    methods[phase].call(host, {
      type: phase,
      timeStamp,
      touches: phase === 'end' ? [] : [touch],
      changedTouches: [touch],
    })
  }

  function consume(delta: number) {
    return methods.consume.call(host, {
      delta,
      axis: 'y',
      reason: 'edge',
    })
  }

  function sync(scrollTop: number, scrollLeft = 0) {
    return methods.syncScroll.call(host, {
      detail: {
        scrollTop,
        scrollLeft,
      },
    })
  }

  return {
    data,
    events,
    measure,
    send,
    consume,
    receive: (detail: Handoff) => methods.consume.call(host, detail),
    sync,
    interrupt: () => methods.interrupt.call(host),
    observe: () => Object.values(component.observers)[0]?.call(host),
    move(...touches: ReturnType<typeof point>[]) {
      return methods.move.call(host, {
        type: 'touchmove',
        timeStamp: 10,
        touches,
        changedTouches: touches,
      })
    },
    refresh: () => methods.refresh.call(host),
    hide: () => component.pageLifetimes.hide.call(host),
    show: () => component.pageLifetimes.show.call(host),
    detach: () => component.lifetimes.detached.call(host),
  }
}

it.each([
  ['child-first', [0, 0, 150]],
  ['parent-first', [80, 40, 30]],
  ['bidirectional', [80, 40, 30]],
] as const)('allocates a single frame in %s order', (strategy, expected) => {
  const state = {
    limits: [],
    positions: [],
  }

  resizeScroll(state, [80, 40], 300)
  expect(distributeScroll(state, -150, strategy)).toBe(0)
  expect(state.positions).toStrictEqual(expected)
})

it('conserves fractional movement over three levels, reverses, and forwards only excess', () => {
  const { measure, consume, events, data } = fixture()

  measure()
  expect(consume(-150.5)).toBe(0)
  expect(data.position).toBe(30.5)
  expect(consume(70.75)).toBe(0)
  expect(events.mock.lastCall).toStrictEqual([
    'change',
    {
      layers: [79.75, 0],
      position: 0,
      offset: 79.75,
    },
  ])
  expect(consume(81)).toBe(1.25)
  expect(events.mock.lastCall).toStrictEqual([
    'handoff',
    {
      axis: 'y',
      delta: 1.25,
      reason: 'edge',
    },
  ])
  expect(consume(-490)).toBe(-70)
})

it('ignores delayed scroll echoes, accepts external changes and clamps a shorter list', () => {
  const { measure, consume, sync, data, refresh } = fixture('child-first')

  measure()
  consume(-20)
  consume(-30)
  sync(20)
  expect(data.position).toBe(50)
  sync(50)
  sync(70)
  expect(data.position).toBe(70)
  refresh()
  measure(320)
  expect(data.position).toBe(20)
})

it('locks the perpendicular axis through the final changed contact', () => {
  const { measure, send, events, data } = fixture('direction')

  measure()
  send('start', 0, 0)
  send('move', 2, 1, 4)
  send('move', 4, 1, -7)
  send('end', 6, -90, -9)
  expect(data.position).toBe(0)
  expect(events.mock.calls.slice(1)).toStrictEqual([
    [
      'handoff',
      {
        axis: 'x',
        delta: -7,
        reason: 'direction',
      },
    ],
    [
      'handoff',
      {
        axis: 'x',
        delta: -2,
        reason: 'direction',
      },
    ],
  ])
})

it('transfers decay to the list and interrupts it on a new contact', () => {
  vi.useFakeTimers()
  const { measure, send, data } = fixture()

  data.inertia = true
  measure()
  send('start', 0, 0)
  send('move', 40, -60)
  send('end', 45, -60)
  vi.advanceTimersByTime(100)
  expect(data.offset).toBe(120)
  expect(data.position).toBeGreaterThan(0)
  send('start', 150, 100)
  const previous = data.position

  vi.runAllTimers()
  expect(data.position).toBe(previous)
  expect(vi.getTimerCount()).toBe(0)
})

it('drops stale measurements and blocks hidden or detached input', () => {
  const { measure, consume, events, refresh, hide, show, detach } = fixture()

  refresh()
  measure()
  expect(events).not.toHaveBeenCalled()
  hide()
  measure()
  expect(consume(-10)).toBe(-10)
  show()
  measure()
  expect(consume(-10)).toBe(0)
  refresh()
  detach()
  measure()
  expect(events).toHaveBeenCalledTimes(2)
})

it('snaps partial layers without moving the list and stops spring timers on hide', () => {
  vi.useFakeTimers()
  const { data, measure, send, hide } = fixture()

  data.snap = true
  measure()
  send('start', 0, 0)
  send('end', 100, -55)
  vi.runAllTimers()
  expect(data.offset).toBe(80)
  expect(data.position).toBe(0)
  send('start', 120, 0)
  send('end', 160, -25)
  hide()
  expect(vi.getTimerCount()).toBe(0)
})

it('passes the unconsumed distance and instantaneous velocity once across independent lists', () => {
  vi.useFakeTimers()
  const child = fixture()
  const parent = fixture()

  Object.assign(child.data, {
    extents: [],
    inertia: true,
    handoffMode: 'momentum',
  })
  Object.assign(parent.data, {
    extents: [],
    inertia: true,
  })
  child.measure(350)
  parent.measure(1000)
  child.send('start', 0, 100)
  child.send('move', 40, 60)
  child.send('end', 45, 60)
  vi.advanceTimersByTime(16)
  const detail = child.events.mock.calls.find(
    ([name]) => name === 'handoff',
  )?.[1]

  assertMomentum(detail)
  expect(child.data.position).toBe(50)
  parent.receive(detail)
  vi.runAllTimers()
  expect(child.data.position + parent.data.position).toBeCloseTo(238)
  expect(
    child.events.mock.calls.filter(([name]) => name === 'handoff'),
  ).toHaveLength(1)
})

it('forwards only drag samples before lift, caps speed and cancels on the next contact', () => {
  vi.useFakeTimers()
  const parent = fixture()
  const child = fixture()

  Object.assign(child.data, {
    extents: [],
    inertia: true,
    handoffMode: 'momentum',
    inertiaOptions: {
      maxVelocity: 0.5,
    },
  })
  parent.data.inertia = true
  parent.measure()
  child.measure(300)
  child.send('start', 0, 100)
  child.send('move', 10, 80)
  expect(child.events).toHaveBeenCalledWith('handoff', {
    axis: 'y',
    delta: -20,
    reason: 'edge',
    phase: 'drag',
    velocity: -0.5,
    timeStamp: 10,
  })
  parent.receive({
    axis: 'y',
    delta: -20,
    reason: 'edge',
    phase: 'drag',
    velocity: -0.5,
    timeStamp: 10,
  })
  expect(vi.getTimerCount()).toBe(0)
  child.send('end', 15, 80)
  expect(vi.getTimerCount()).toBe(1)
  child.send('start', 16, 80)
  expect(vi.getTimerCount()).toBe(0)
})

it('suppresses handoff events in none mode while returning the residual', () => {
  const child = fixture()

  Object.assign(child.data, {
    extents: [],
    handoffMode: 'none',
  })
  child.measure(300)
  expect(child.consume(-32)).toBe(-32)
  expect(child.events.mock.calls.map(([name]) => name)).not.toContain('handoff')
})

it('invalidates older measurements only when observed settings change', () => {
  const { data, measure, observe, events, hide, show } = fixture()

  data.extents = [20]
  observe()
  observe()
  measure(350)
  expect(events).not.toHaveBeenCalled()
  measure(500)
  expect(events).toHaveBeenCalledWith('change', {
    layers: [0],
    position: 0,
    offset: 0,
  })
  hide()
  data.extents = [30, 40]
  observe()
  show()
  measure()
  expect(events).toHaveBeenLastCalledWith('change', {
    layers: [0, 0],
    position: 0,
    offset: 0,
  })
})

it('ignores stale native positions during drag, after hide and after detach', () => {
  const { measure, data, send, sync, interrupt, hide, show, detach } =
    fixture('child-first')

  measure()
  send('start', 0, 0)
  send('move', 20, -30)
  sync(90)
  expect(data.position).toBe(30)
  interrupt()
  send('end', 30, -60)
  sync(Number.NaN)
  expect(data.position).toBe(30)
  sync(80)
  expect(data.position).toBe(80)
  hide()
  sync(100)
  show()
  measure()
  detach()
  sync(120)
  expect(data.position).toBe(80)
})

it.each(
  [[point(0, -40, 2)], [point(0, -40), point(0, -50, 2)]].map(touches => ({
    touches,
  })),
)(
  'abandons a drag on contact replacement or multitouch ($touches.length contacts)',
  ({ touches }) => {
    const coordinator = fixture('child-first')
    const { measure, data, send, sync } = coordinator

    measure()
    send('start', 0, 0)
    coordinator.move(...touches)
    send('end', 20, -80)
    expect(data.position).toBe(0)
    send('start', 30, 0)
    send('end', 40, -2)
    sync(45)
    expect(data.position).toBe(45)
  },
)

it('measures horizontal overflow and synchronizes only scrollLeft', () => {
  const { data, measure, send, sync, observe } = fixture('child-first')

  data.axis = 'x'
  observe()
  measure()
  measure(600, 340)
  sync(80, 45)
  expect(data.position).toBe(45)
  send('start', 0, 0)
  send('end', 40, -5, -75)
  expect(data.position).toBe(100)
  expect(data.offset).toBe(20)
})

it('stops a release interrupted by its own change listener before starting inertia', () => {
  vi.useFakeTimers()
  const { data, measure, send, events, interrupt } = fixture('child-first')

  data.inertia = true
  measure()
  send('start', 0, 0)
  events.mockImplementationOnce(interrupt)
  send('end', 40, -40)
  expect(data.position).toBe(40)
  expect(vi.getTimerCount()).toBe(0)
})

it('applies configured deceleration and stops rescheduling after a synchronous interruption', () => {
  vi.useFakeTimers()
  const { data, measure, send, events, interrupt } = fixture('child-first')

  Object.assign(data, {
    inertia: true,
    inertiaOptions: {
      deceleration: Math.exp(-0.01),
    },
  })
  measure()
  send('start', 0, 0)
  send('end', 40, -40)
  events.mockImplementationOnce(interrupt)
  vi.advanceTimersByTime(16)
  expect(data.position).toBeCloseTo(40 + (1 - Math.exp(-0.16)) / 0.01)
  expect(vi.getTimerCount()).toBe(0)
})

it.each([
  [20, 0],
  [40, 80],
  [80, 80],
])(
  'snaps an outer offset of %i to %i without moving the list',
  (distance, expected) => {
    vi.useFakeTimers()
    const { data, measure, send } = fixture()

    data.snap = true
    measure()
    send('start', 0, 0)
    send('end', 100, -distance)
    vi.runAllTimers()
    expect(data.offset).toBe(expected)
    expect(data.position).toBe(0)
  },
)

it('ignores repeated page notifications and touch events after scroll coordinator teardown', () => {
  vi.useFakeTimers()
  const {
    data,
    events,
    measure,
    show,
    hide,
    send,
    detach,
    interrupt,
    refresh,
  } = fixture()

  data.inertia = true
  measure()
  send('start', 0, 0)
  send('end', 40, -40)
  show()
  expect(vi.getTimerCount()).toBe(1)
  detach()
  events.mockClear()
  hide()
  show()
  refresh()
  send('start', 50, 0)
  send('move', 60, -30)
  send('end', 70, -50)
  interrupt()
  detach()
  expect(vi.getTimerCount()).toBe(0)
  expect(events).not.toHaveBeenCalled()
})
