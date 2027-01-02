// @vitest-environment happy-dom
/// <reference lib="dom" />
import { createDOMDriver } from '@one-touch/test-utils/dom'
import { expect, it, vi } from 'vitest'
import { createBinding } from '../src/index.ts'

const registrationError = new Error('registration failed')

it.each([
  {
    failure: 'validation',
    setup() {
      return {
        buttons: 32,
      }
    },
    expected: RangeError,
  },
  {
    failure: 'registration',
    setup(element: HTMLElement) {
      vi.spyOn(element, 'addEventListener').mockImplementationOnce(() => {
        throw registrationError
      })

      return {}
    },
    expected: registrationError,
  },
  {
    failure: 'signal',
    setup() {
      return {
        signal: {
          aborted: false,
          addEventListener() {
            throw registrationError
          },
          removeEventListener() {},
        },
      }
    },
    expected: registrationError,
  },
])('retains the active binding after $failure fails', scenario => {
  const element = document.createElement('div')
  const driver = createDOMDriver(element)
  const controller = createBinding()
  const original = vi.fn<() => void>()
  const rejected = vi.fn<() => void>()
  const { gesture, ref } = controller.binding

  controller.update({
    touchAction: 'pan-y',
    onTap: original,
  })
  ref(element)
  driver.press()
  const frame = gesture.getState()

  expect(frame).toBeDefined()
  const options = scenario.setup(element)

  expect(() =>
    controller.update({
      ...options,
      touchAction: 'none',
      onTap: rejected,
    }),
  ).toThrow(scenario.expected)
  expect(gesture.getState()).toBe(frame)
  expect(element.style.touchAction).toBe('pan-y')
  driver.release()
  driver.tap()
  expect(original).toHaveBeenCalledTimes(2)
  expect(rejected).not.toHaveBeenCalled()
  controller.update({
    touchAction: 'none',
    onTap: rejected,
  })
  driver.tap()
  expect(rejected).toHaveBeenCalledOnce()
  controller.dispose()
  driver.destroy()
})

it('uses the latest ignore predicate only on new presses', () => {
  const element = document.createElement('div')
  const driver = createDOMDriver(element)
  const controller = createBinding()
  const onTap = vi.fn<() => void>()
  const ignore = vi.fn<() => boolean>(() => true)

  controller.update({
    ignore: () => false,
    onTap,
  })
  controller.binding.ref(element)
  driver.press()
  const frame = controller.binding.gesture.getState()

  expect(frame).toBeDefined()
  controller.update({
    ignore,
    onTap,
  })
  expect(controller.binding.gesture.getState()).toBe(frame)
  driver.release()
  expect(ignore).not.toHaveBeenCalled()
  driver.tap()
  expect(ignore).toHaveBeenCalledOnce()
  expect(onTap).toHaveBeenCalledOnce()
  controller.update({
    ignore: () => false,
    onTap,
  })
  driver.tap()
  expect(onTap).toHaveBeenCalledTimes(2)
  controller.dispose()
  driver.destroy()
})

it('keeps scoped touch cancellation and pan options across equivalent updates', () => {
  const controller = createBinding()
  const { gesture, handlers } = controller.binding
  const moves: number[] = []
  const first = {
    identifier: 1,
    clientX: 0,
    clientY: 0,
  }
  const second = {
    ...first,
    identifier: 2,
    clientX: 40,
  }
  const options = {
    pointerCancel: 'contact',
    pan: {
      resumeAfterMultiTouch: true,
    },
  } as const

  controller.update(options)
  handlers.onTouchStart({
    timeStamp: 0,
    touches: [first, second],
    changedTouches: [first, second],
  })
  controller.update({
    ...options,
    onPan: event => moves.push(event.movement.x),
  })
  handlers.onTouchCancel({
    timeStamp: 10,
    touches: [second],
    changedTouches: [first],
  })
  const moved = {
    ...second,
    clientX: 55,
  }

  handlers.onTouchMove({
    timeStamp: 20,
    touches: [moved],
    changedTouches: [moved],
  })
  expect(moves).toStrictEqual([15])
  controller.update({
    ...options,
    pointerCancel: 'session',
  })
  expect(gesture.getState()).toBeUndefined()
  controller.dispose()
})
