import { expect, it } from 'vitest'
import { createTouchPoint } from '../../../../tests/shared/touch.ts'
import { createTransformFixture } from '../../../../tests/shared/transformFixture.ts'

it('composes reordered fingers, partial lifts and cancellation in WXS', () => {
  const { sendTransformEvent, dispatchTransform, instance, callMethod } =
    createTransformFixture({
      id: 'a',
    })

  sendTransformEvent(
    'touchstart',
    createTouchPoint(0, 0, 0),
    createTouchPoint(1, 10, 0),
  )
  sendTransformEvent(
    'touchmove',
    createTouchPoint(1, 0, 20),
    createTouchPoint(0, 0, 0),
  )
  sendTransformEvent('touchend', createTouchPoint(1, 0, 20))
  sendTransformEvent('touchmove', createTouchPoint(1, 10, 20))
  expect(callMethod).not.toHaveBeenCalled()
  sendTransformEvent('touchend')
  const view = {
    x: 5,
    y: 10,
    rotation: 90,
    scale: 2,
    id: 'a',
  }

  expect(callMethod).toHaveBeenCalledWith('commitTransform', {
    ...view,
    cancelled: false,
  })
  sendTransformEvent('touchstart', createTouchPoint(2, 0, 0))
  sendTransformEvent('touchmove', createTouchPoint(2, 80, 0))
  sendTransformEvent('touchcancel')
  expect(callMethod).toHaveBeenLastCalledWith('commitTransform', {
    ...view,
    cancelled: true,
  })
  sendTransformEvent('touchstart', createTouchPoint(3, 0, 0))
  dispatchTransform({
    type: 'touchend',
    touches: [],
    changedTouches: [createTouchPoint(3, 60, 0)],
    instance,
  })
  expect(callMethod).toHaveBeenLastCalledWith('commitTransform', {
    ...view,
    x: 65,
    cancelled: false,
  })
})

it('keeps a focal point, constrains scale and translation and accepts external revisions', () => {
  const data = {
    id: 'photo',
    originX: 100,
    originY: 100,
    minY: -6,
    maxY: 8,
    minScale: 0.5,
    minX: -45,
    maxX: 40,
    maxScale: 2,
    revision: 1,
    x: 0,
  }
  const { sendTransformEvent, dispatchTransform, instance, callMethod } =
    createTransformFixture(data)

  sendTransformEvent(
    'touchstart',
    createTouchPoint(0, 110, 100),
    createTouchPoint(1, 130, 100),
  )
  const otherState = {}
  const other = {
    ...instance,
    getState: () => otherState,
    getDataset() {
      return {
        id: 'other',
        x: 82,
      }
    },
  }

  dispatchTransform({
    type: 'touchstart',
    touches: [createTouchPoint(4, 0, 0)],
    instance: other,
  })
  dispatchTransform({
    type: 'touchend',
    touches: [],
    instance: other,
  })
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    id: 'other',
    x: 82,
  })
  sendTransformEvent(
    'touchmove',
    createTouchPoint(0, 90, 100),
    createTouchPoint(1, 150, 100),
  )
  sendTransformEvent('touchend')
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    x: -20,
    scale: 2,
  })
  data.x = 12
  data.revision++
  sendTransformEvent('touchstart', createTouchPoint(0, 0, 0))
  sendTransformEvent('touchmove', createTouchPoint(0, 100, 0))
  sendTransformEvent('touchend')
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    x: 40,
    scale: 1,
  })
  sendTransformEvent('touchstart', createTouchPoint(0, 0, 0))
  sendTransformEvent(
    'touchstart',
    createTouchPoint(0, 0, 0),
    createTouchPoint(1, 0, 1),
    createTouchPoint(2, 0, 2),
  )
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    x: 40,
    cancelled: true,
  })

  sendTransformEvent('touchstart', createTouchPoint(1, 0, 0))
  sendTransformEvent('touchmove', createTouchPoint(1, 0, 200))
  expect(instance.setStyle).toHaveBeenLastCalledWith({
    transform: 'translate(40px,8px) rotate(0deg) scale(1)',
  })
  data.revision++
  data.x = 0
  sendTransformEvent('touchend')
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    cancelled: true,
  })
  sendTransformEvent(
    'touchstart',
    createTouchPoint(1, 110, 100),
    createTouchPoint(2, 130, 100),
  )
  sendTransformEvent(
    'touchmove',
    createTouchPoint(1, 100, 98),
    createTouchPoint(2, 100, 102),
  )
  sendTransformEvent('touchend')
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    rotation: 90,
    scale: 0.5,
    y: -6,
  })
})

it('locks a draggable axis, clamps translation and rolls back a second finger', () => {
  const { sendTransformEvent: send, callMethod } = createTransformFixture({
    id: 0,
    dragOnly: true,
    axis: 'x',
    minX: 0,
    maxX: 40,
  })
  const start = createTouchPoint(1, 0, 0)

  send('touchstart', start)

  for (let i = 1; i <= 60; i++) {
    send('touchmove', createTouchPoint(1, i, i))
  }

  expect(callMethod).not.toHaveBeenCalled()
  send('touchend')
  const view = {
    id: 0,
    x: 40,
    y: 0,
    rotation: 0,
    scale: 1,
  }

  expect(callMethod).toHaveBeenCalledExactlyOnceWith('commitTransform', {
    ...view,
    cancelled: false,
  })
  send('touchstart', start)
  send('touchmove', createTouchPoint(1, -20, 0))
  send('touchstart', start, createTouchPoint(2, 10, 0))
  send('touchend')
  expect(callMethod).toHaveBeenCalledTimes(2)
  expect(callMethod).toHaveBeenLastCalledWith('commitTransform', {
    ...view,
    cancelled: true,
  })
})

it('keeps zoom active when rotation is disabled', () => {
  const { sendTransformEvent: send, callMethod } = createTransformFixture({
    id: 1,
    rotatable: false,
  })
  const start = createTouchPoint(1, 0, 0)

  send('touchstart', start, createTouchPoint(2, 10, 0))
  send('touchmove', start, createTouchPoint(2, 0, 20))
  send('touchend')
  expect(callMethod).toHaveBeenCalledWith('commitTransform', {
    id: 1,
    x: -5,
    y: 10,
    rotation: 0,
    scale: 2,
    cancelled: false,
  })
})

it('routes dynamic WXS gestures and throttles callbacks before crossing layers', () => {
  const data = {
    id: 'photo',
    revision: 1,
    gesture: 'pinch',
    emitMove: true,
    move: 'previewPhoto',
    swipeCommit: 'onFlick',
  }
  const { instance, dispatchTransform, callMethod } =
    createTransformFixture(data)
  const start = createTouchPoint(0, 0, 0)

  function send(type: string, timeStamp: number, distance: number) {
    const pair = [start, createTouchPoint(1, distance, 0)]

    dispatchTransform({
      instance,
      type,
      timeStamp,
      touches: pair,
      changedTouches: pair,
    })
  }

  send('touchstart', 0, 10)
  send('touchmove', 1, 20)
  send('touchmove', 16, 30)
  send('touchmove', 17, 40)
  dispatchTransform({
    instance,
    type: 'touchend',
    timeStamp: 18,
    touches: [],
    changedTouches: [start, createTouchPoint(1, 50, 0)],
  })
  expect(callMethod.mock.calls.map(([name]) => name)).toStrictEqual([
    'previewPhoto',
    'previewPhoto',
    'commitTransform',
  ])
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    x: 0,
    scale: 5,
  })
  expect(instance.setStyle).toHaveBeenCalledTimes(5)
  data.gesture = 'swipe'
  data.revision++
  dispatchTransform({
    instance,
    type: 'touchstart',
    timeStamp: 20,
    touches: [start],
  })
  dispatchTransform({
    instance,
    type: 'touchend',
    timeStamp: 520,
    touches: [],
    changedTouches: [createTouchPoint(0, 0, -150)],
  })
  expect(callMethod.mock.lastCall?.[0]).toBe('onFlick')
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    id: 'photo',
    swipe: {
      direction: 'up',
    },
  })
  expect(instance.setStyle).toHaveBeenCalledTimes(5)
})
