import { afterEach, expect, it, vi } from 'vitest'
import { createGestureBehavior } from '../../src/components/gesture.ts'
import { point } from '../surface.ts'

afterEach(() => {
  vi.useRealTimers()
})

function compose(composition: string, gestures: string[]) {
  const selected = createGestureBehavior()
  const events = vi.fn<(name: string, detail: object) => void>()
  const host = {
    data: {
      composition,
      gestures,
    },
    triggerEvent: events,
  }
  const { methods } = selected

  selected.lifetimes.attached.call(host)

  function send(
    name: Exclude<keyof typeof methods, 'otStopLongPress' | 'replay'>,
    timeStamp: number,
    ...contacts: ReturnType<typeof point>[]
  ) {
    methods[name].call(host, {
      timeStamp,
      touches: name === 'otTouchEnd' ? [] : contacts,
      changedTouches: contacts,
    })
  }

  return {
    send,
    names: () => events.mock.calls.map(([name]) => name),
    change(names: string[]) {
      host.data.gestures = names
      selected.observers['gestures, composition'].call(host)
    },
  }
}

it.each([
  ['race', ['panstart', 'pan', 'panend']],
  ['exclusive', ['swipe']],
  ['simultaneous', ['panstart', 'pan', 'swipe', 'panend']],
] as const)(
  'uses manager %s resolution for swipe and pan',
  (mode, expected) => {
    const { send, names } = compose(mode, ['swipe', 'pan'])

    send('otTouchStart', 0, point(0))
    send('otTouchMove', 30, point(50))
    send('otTouchEnd', 60, point(100))
    expect(names()).toStrictEqual(expected)
  },
)

it('keeps tap confirmation across equivalent writes and disposes old timers on change', () => {
  vi.useFakeTimers()
  const surface = compose('race', ['tap', 'doubleTap', 'longPress'])

  const { send, names } = surface

  send('otTouchStart', 0, point(0))
  send('otTouchEnd', 20, point(0))
  surface.change(['tap', 'doubleTap', 'longPress'])
  vi.runAllTimers()
  expect(names()).toStrictEqual(['singletap'])
  send('otTouchStart', 400, point(0))
  surface.change(['pan'])
  vi.runAllTimers()
  expect(names()).toStrictEqual(['singletap'])
})

it('delivers pinch and rotation together', () => {
  const { send, names } = compose('simultaneous', ['pinch', 'rotate'])

  send('otTouchStart', 0, point(0), point(20, 0, 2))
  send('otTouchMove', 30, point(0), point(40, 40, 2))
  expect(names()).toContain('pinch')
  expect(names()).toContain('rotate')
})
