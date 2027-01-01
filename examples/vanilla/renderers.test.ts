import { it, expect, vi } from 'vitest'
import { mountPixiDrag, mountThreeControls } from './renderers.ts'

function createMockCanvas() {
  const listeners = new Map<string, (event: unknown) => void>()
  let timeStamp = 0

  return {
    style: {
      touchAction: 'auto',
    },
    onpointerdown: null,
    addEventListener: listeners.set.bind(listeners),
    removeEventListener: listeners.delete.bind(listeners),
    getBoundingClientRect() {
      return {
        left: 10,
        top: 20,
        width: 200,
        height: 100,
      }
    },
    send(name: string, clientX: number, pointerId = 1) {
      timeStamp += 10
      listeners.get(name)?.({
        pointerType: 'touch',
        pointerId,
        clientX,
        clientY: 20,
        timeStamp,
      })
    },
  }
}

it('maps a PixiJS drag through the screen and parent and rolls back on cancellation', () => {
  const canvas = createMockCanvas()
  const set = vi.fn<(x: number, y: number) => void>()
  const dispose = mountPixiDrag(
    canvas,
    {
      width: 400,
      height: 200,
    },
    {
      parent: {
        toLocal({ x, y }) {
          return {
            x: x / 4,
            y,
          }
        },
      },
      x: 4,
      y: 5,
      position: {
        set,
      },
    },
  )

  canvas.send('pointerdown', 10)
  canvas.send('pointermove', 50)
  expect(set).toHaveBeenLastCalledWith(24, 5)
  canvas.send('pointercancel', 50)
  expect(set).toHaveBeenLastCalledWith(4, 5)
  dispose()
  expect(canvas.style.touchAction).toBe('auto')
})

it('rotates a Three.js object and adjusts the camera projection on pinch', () => {
  const canvas = createMockCanvas()
  const object = {
    rotation: {
      x: 0,
      y: 0,
    },
  }
  const camera = {
    zoom: 1,
    updateProjectionMatrix: vi.fn<() => void>(),
  }
  const dispose = mountThreeControls(canvas, object, camera)

  canvas.send('pointerdown', 10)
  canvas.send('pointermove', 30)
  expect(object.rotation.y).toBeCloseTo(0.2)
  canvas.send('pointerdown', 50, 2)
  canvas.send('pointermove', 70, 2)
  expect(camera.zoom).toBe(2)
  expect(camera.updateProjectionMatrix).toHaveBeenCalled()
  canvas.send('pointercancel', 70, 2)
  expect(camera.zoom).toBe(1)
  expect(camera.updateProjectionMatrix).toHaveBeenCalledTimes(2)
  canvas.send('pointerdown', 10)
  const initial = object.rotation.y

  canvas.send('pointermove', 50)
  expect(object.rotation.y).toBeCloseTo(initial + 0.4)
  canvas.send('pointercancel', 50)
  expect(object.rotation.y).toBe(initial)
  dispose()
})
