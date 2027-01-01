import { EventEmitter } from 'node:events'
import type { GestureFrame } from 'one-touch'
import { expect, it } from 'vitest'
import { bindCocosNode, bindPhaserScene, createGesture } from './engines.ts'

function createScene() {
  return {
    input: new EventEmitter(),
    events: new EventEmitter(),
    game: {
      events: new EventEmitter(),
    },
  }
}

function pointer(id: number, x: number, isDown = true, wasCanceled = false) {
  return {
    id,
    x,
    y: 20,
    isDown,
    wasCanceled,
  }
}

it('tracks Phaser pointer slots through hover, reuse and release outside', () => {
  const scene = createScene()
  const frames: GestureFrame[] = []
  const gesture = createGesture({
    onInput: frame => frames.push(frame),
    mapPoint({ x, y }) {
      return {
        x: (x - 10) * 2,
        y: y - 10,
      }
    },
  })
  let time = 0
  const binding = bindPhaserScene(scene, gesture, () => time++)
  const first = pointer(0, 20)

  scene.input.emit('pointermove', first)
  scene.input.emit('pointerdown', first)
  first.x = 50
  scene.input.emit('pointerdown', first)
  scene.input.emit('pointermove', first)
  scene.input.emit('pointerdown', pointer(2, 80))
  scene.input.emit('pointerup', pointer(2, 90, false))
  scene.input.emit('pointerupoutside', pointer(0, 70, false))
  expect(frames.map(frame => frame.points.map(point => point.x))).toStrictEqual(
    [[20], [80], [80, 140], [80], []],
  )
  expect(frames.at(-1)).toMatchObject({
    duration: 4,
    center: {
      x: 120,
      y: 10,
    },
  })
  binding.dispose()
  gesture.destroy()
})

it('cancels Phaser touches and removes scene and game listeners on shutdown', () => {
  const scene = createScene()
  const phases: string[] = []
  const gesture = createGesture({
    onInput: frame => phases.push(frame.type),
  })
  const binding = bindPhaserScene(scene, gesture)
  const start = () => scene.input.emit('pointerdown', pointer(0, 10))

  start()
  scene.input.emit('pointerup', pointer(0, 50, false, true))
  start()
  scene.events.emit('pause')
  start()
  scene.events.emit('sleep')
  start()
  scene.game.events.emit('blur')
  start()
  scene.events.emit('shutdown')
  binding.dispose()
  start()
  expect(phases).toStrictEqual(
    Array.from(
      {
        length: 5,
      },
      () => ['start', 'cancel'],
    ).flat(),
  )
  expect(scene.game.events.eventNames()).toStrictEqual([])
  expect(scene.input.eventNames()).toStrictEqual([])
  expect(scene.events.eventNames()).toStrictEqual([])
  gesture.destroy()
})

const events = {
  TOUCH_START: 'touch-start',
  TOUCH_MOVE: 'touch-move',
  TOUCH_END: 'touch-end',
  TOUCH_CANCEL: 'touch-cancel',
}

function touch(id: number, x: number, y: number) {
  return {
    touch: {
      getID: () => id,
      getUILocation() {
        return {
          x,
          y,
        }
      },
    },
  }
}

it('tracks Cocos node contacts independently, flips UI Y and preserves final positions', () => {
  const node = new EventEmitter()
  const frames: GestureFrame[] = []
  const gesture = createGesture({
    onInput: frame => frames.push(frame),
  })
  const binding = bindCocosNode(node, events, gesture, () => 320)

  node.emit(events.TOUCH_START, touch(0, 30, 280))
  node.emit(events.TOUCH_START, touch(3, 40, 220))
  node.emit(events.TOUCH_MOVE, touch(3, 50, 210))
  node.emit(events.TOUCH_END, touch(0, 45, 260))
  expect(frames.at(-1)).toMatchObject({
    points: [
      {
        id: 3,
        x: 50,
        y: 110,
      },
    ],
    changedPoints: [
      {
        id: 0,
        x: 45,
        y: 60,
      },
    ],
  })
  node.emit(events.TOUCH_CANCEL, touch(3, 50, 180))
  node.emit(events.TOUCH_END, touch(3, 50, 175))
  expect(frames.at(-1)?.type).toBe('cancel')
  node.emit(events.TOUCH_START, touch(0, 20, 100))
  binding.dispose()
  expect(frames.at(-1)?.type).toBe('cancel')
  expect(node.eventNames()).toStrictEqual([])
  const next = bindCocosNode(node, events, gesture, () => 320)

  node.emit(events.TOUCH_START, touch(0, 20, 100))
  binding.cancel()
  node.emit(events.TOUCH_END, touch(0, 20, 120))
  expect(frames.at(-1)).toMatchObject({
    type: 'end',
    center: {
      x: 20,
      y: 200,
    },
  })
  next.dispose()
  gesture.destroy()
})

it('detaches earlier subscriptions when a node rejects setup', () => {
  const node = new EventEmitter()
  const gesture = createGesture()

  node.on('newListener', rejectEndListener)
  expect(() => bindCocosNode(node, events, gesture, () => 300)).toThrow(
    'node unavailable',
  )
  expect(node.eventNames()).toStrictEqual(['newListener'])
  gesture.destroy()
})

function rejectEndListener(name: string) {
  if (name === events.TOUCH_END) {
    throw new Error('node unavailable')
  }
}

it('releases remaining node listeners and cancels when one removal throws', () => {
  const node = new EventEmitter()
  const failure = new Error('node removed')
  const phases: string[] = []
  const gesture = createGesture({
    onInput: frame => phases.push(frame.type),
  })
  const binding = bindCocosNode(node, events, gesture, () => 320)

  node.emit(events.TOUCH_START, touch(0, 30, 280))
  node.once('removeListener', () => {
    throw failure
  })
  expect(binding.dispose).toThrow(failure)
  expect(node.eventNames()).toStrictEqual([])
  binding.dispose()
  expect(phases).toStrictEqual(['start', 'cancel'])
  gesture.destroy()
})
