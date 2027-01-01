import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createGestureBehavior } from '../../src/index.ts'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function mount(behavior = createGestureBehavior()) {
  const host = {
    data: {
      disabled: false,
    },
    triggerEvent: vi.fn<(name: string, detail: object) => void>(),
  }
  const { lifetimes, pageLifetimes, methods } = behavior

  lifetimes.attached.call(host)

  function send(
    name: Exclude<keyof typeof methods, 'otStopLongPress' | 'replay'>,
    timeStamp: number,
    clientX = 10,
  ) {
    const point = {
      identifier: 1,
      clientX,
      clientY: 20,
    }

    methods[name].call(host, {
      timeStamp,
      touches: name === 'otTouchStart' || name === 'otTouchMove' ? [point] : [],
      changedTouches: [point],
    })
  }

  return {
    send,
    emit: host.triggerEvent,
    disable(disabled: boolean) {
      host.data.disabled = disabled
      behavior.observers.disabled.call(host, disabled)
    },
    hide: () => pageLifetimes.hide.call(host),
    detach: () => lifetimes.detached.call(host),
    attach: () => lifetimes.attached.call(host),
  }
}

it('keeps double taps exclusive and timers local to each Behavior host', () => {
  const behavior = createGestureBehavior()
  const a = mount(behavior)
  const b = mount(behavior)

  for (const surface of [a, b]) {
    surface.send('otTouchStart', 0)
    surface.send('otTouchEnd', 20)
  }

  a.send('otTouchStart', 80)
  a.send('otTouchEnd', 100)
  vi.runAllTimers()
  const detail = {
    center: {
      x: 10,
      y: 20,
    },
  }

  expect(a.emit).toHaveBeenCalledExactlyOnceWith('doubletap', detail)
  expect(b.emit).toHaveBeenCalledExactlyOnceWith('singletap', detail)
})

it('cancels timers on interruption and accepts new contacts after reattachment', () => {
  const surface = mount()

  surface.send('otTouchStart', 0)
  surface.send('otTouchCancel', 10)
  vi.runAllTimers()
  surface.send('otTouchStart', 50)
  surface.send('otTouchEnd', 60)
  surface.hide()
  vi.runAllTimers()
  surface.send('otTouchStart', 100)
  surface.detach()
  surface.send('otTouchStart', 110)
  vi.runAllTimers()
  expect(surface.emit).not.toHaveBeenCalled()
  surface.attach()
  surface.send('otTouchStart', 200)
  vi.runAllTimers()
  surface.send('otTouchEnd', 1200)
  vi.runAllTimers()
  expect(surface.emit).toHaveBeenCalledExactlyOnceWith('longpress', {
    center: {
      x: 10,
      y: 20,
    },
  })
})

it('forwards swipe motion without the raw host event', () => {
  const { send, emit } = mount()

  send('otTouchStart', 0)
  send('otTouchMove', 40, 50)
  send('otTouchEnd', 100, 110)
  expect(emit).toHaveBeenCalledExactlyOnceWith('swipe', {
    center: {
      x: 110,
      y: 20,
    },
    movement: {
      x: 100,
      y: 0,
    },
    direction: 'right',
    velocity: {
      x: 1,
      y: 0,
    },
  })
})

it('drops pending taps and refuses long presses while disabled', () => {
  const surface = mount()

  surface.send('otTouchStart', 0)
  surface.send('otTouchEnd', 40)
  surface.disable(true)
  surface.send('otTouchStart', 80)
  vi.runAllTimers()
  expect(surface.emit).not.toHaveBeenCalled()
  surface.disable(false)
  surface.send('otTouchStart', 1000)
  vi.runAllTimers()
  expect(surface.emit).toHaveBeenCalledOnce()
})
