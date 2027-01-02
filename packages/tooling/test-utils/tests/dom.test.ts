// @vitest-environment happy-dom
/// <reference lib="dom" />
import { createSession } from '@one-touch/core'
import { bindGesture } from '@one-touch/dom'
import { expect, it } from 'vitest'
import { createDOMDriver } from '../src/dom.ts'

it('dispatches bubbling pointer events through bindGesture', () => {
  const parent = document.createElement('div')
  const element = document.createElement('div')

  parent.append(element)
  const gesture = createSession()
  const unbind = bindGesture(element, gesture)
  const events: number[] = []

  parent.addEventListener('pointerdown', event => events.push(event.pointerId))
  const driver = createDOMDriver(element)

  driver.press([
    {
      id: 3,
      x: 1,
    },
    {
      id: 4,
      x: 4,
    },
  ])
  driver.advance(12)
  driver.move({
    id: 4,
    x: 6,
    pressure: 0.3,
  })
  expect(events).toStrictEqual([3, 4])
  expect(gesture.getState()).toMatchObject({
    timeStamp: 12,
    points: [
      {
        id: 3,
        x: 1,
      },
      {
        id: 4,
        x: 6,
        pressure: 0.3,
      },
    ],
  })
  driver.release(3)
  driver.cancel()
  expect(gesture.getState()).toBeUndefined()
  unbind()
  driver.press()
  expect(gesture.getState()).toBeUndefined()
  driver.destroy()
  gesture.destroy()
})

it('uses touch snapshots on targets without pointer support', () => {
  const element = document.createElement('div')
  const target = {
    ownerDocument: document,
    style: element.style,
    dispatchEvent: element.dispatchEvent.bind(element),
    addEventListener: element.addEventListener.bind(element),
    removeEventListener: element.removeEventListener.bind(element),
  }
  const gesture = createSession()
  const unbind = bindGesture(target, gesture)
  const driver = createDOMDriver(target)

  driver.press([
    {
      id: 0,
    },
    {
      id: 2,
    },
  ])
  driver.release(0)
  expect(gesture.getState()?.rawEvent).toMatchObject({
    type: 'touchend',
    touches: [
      {
        identifier: 2,
      },
    ],
    changedTouches: [
      {
        identifier: 0,
      },
    ],
  })
  driver.reset()
  expect(gesture.getState()).toBeUndefined()
  driver.destroy()
  unbind()
  gesture.destroy()
})

it('rejects a document without a window before dispatch', () => {
  const el = document.createElement('div')

  expect(() =>
    createDOMDriver({
      ownerDocument: {
        defaultView: null,
      },
      dispatchEvent: el.dispatchEvent.bind(el),
    }),
  ).toThrow('Missing DOM window')
})

it('uses the host Event constructor when pointer handlers exist without PointerEvent', () => {
  const events: Event[] = []
  const surface = {
    onpointerdown: null,
    ownerDocument: {
      defaultView: {
        Event,
      },
    },
    dispatchEvent(event: Event) {
      events.push(event)

      return true
    },
  }
  const driver = createDOMDriver(surface)

  driver.press({
    id: 3,
    x: 10,
    pressure: 0.25,
  })
  driver.advance(12)
  driver.move({
    id: 3,
    x: 18,
  })
  driver.release(3)
  expect(events).toMatchObject([
    {
      type: 'pointerdown',
      pointerId: 3,
      clientX: 10,
      pressure: 0.25,
      buttons: 1,
      timeStamp: 0,
    },
    {
      type: 'pointermove',
      pointerId: 3,
      clientX: 18,
      button: -1,
      timeStamp: 12,
    },
    {
      type: 'pointerup',
      pointerId: 3,
      clientX: 18,
      buttons: 0,
      pressure: 0,
      timeStamp: 12,
    },
  ])
  driver.destroy()
})
