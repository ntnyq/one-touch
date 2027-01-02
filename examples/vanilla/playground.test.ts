// @vitest-environment happy-dom
import { createGestureDriver, createTestClock } from '@one-touch/test-utils'
import { createDOMDriver } from '@one-touch/test-utils/dom'
import { expect, it, vi } from 'vitest'
import {
  createPreview,
  createTrack,
  initialView,
  mountSurface,
} from './playground.ts'

const getPreviewBounds = () => ({
  left: 10,
  top: 20,
  width: 200,
  height: 100,
})

function createPreviewDriver() {
  const render = vi.fn<(value: typeof initialView) => void>()
  const driver = createGestureDriver(
    clock => createPreview(getPreviewBounds, render, clock).gesture,
  )

  return {
    driver,
    render,
  }
}

it('zooms around the double tap, clamps panning and restores the fitted image', () => {
  const { driver, render } = createPreviewDriver()
  const point = {
    x: 60,
    y: 70,
  }

  driver.tap(point)
  driver.tap(point)
  expect(render).toHaveBeenLastCalledWith({
    scale: 2,
    x: 50,
    y: 0,
  })
  driver.press(point)
  driver.move({
    x: 250,
    y: 210,
  })
  expect(render).toHaveBeenLastCalledWith({
    scale: 2,
    x: 100,
    y: 50,
  })
  driver.release()
  driver.tap(point)
  driver.tap(point)
  expect(render).toHaveBeenLastCalledWith(initialView)
  driver.destroy()
})

it('preserves the pinch on partial lift and rolls back a cancelled preview', () => {
  const { driver, render } = createPreviewDriver()

  driver.press([
    {
      id: 1,
      x: 100,
      y: 70,
    },
    {
      id: 2,
      x: 120,
      y: 70,
    },
  ])
  driver.move([
    {
      id: 1,
      x: 50,
      y: 70,
    },
    {
      id: 2,
      x: 170,
      y: 70,
    },
  ])
  driver.release(2)
  expect(render).toHaveBeenLastCalledWith({
    scale: 4,
    x: 0,
    y: 0,
  })
  driver.cancel()
  expect(render).toHaveBeenLastCalledWith(initialView)
  driver.destroy()
})

function createTrackDriver(axis: 'x' | 'y', extent: number, last: number) {
  const render = vi.fn<(position: number, dragging: boolean) => void>()
  const track = createTrack({
    axis,
    extent: () => extent,
    last,
    render,
  })
  const driver = createGestureDriver(() => track.gesture)

  function drag(x: number, y: number, duration = 400) {
    driver.drag({
      from: {
        x: 0,
        y: 0,
      },
      to: {
        x,
        y,
      },
      duration,
    })
  }

  return {
    driver,
    drag,
    render,
    track,
  }
}

it('pages once for distance or a quick flick and respects carousel boundaries', () => {
  const { driver, drag, render } = createTrackDriver('x', 300, 2)

  drag(0, -250)
  expect(render).not.toHaveBeenCalled()
  drag(-50, 0)
  expect(render).toHaveBeenLastCalledWith(0, false)
  drag(-50, 0, 50)
  expect(render).toHaveBeenLastCalledWith(1, false)
  drag(-800, 0)
  expect(render).toHaveBeenLastCalledWith(2, false)
  drag(-120, 0)
  expect(render).toHaveBeenLastCalledWith(2, false)
  drag(115, 0)
  expect(render).toHaveBeenLastCalledWith(1, false)
  driver.destroy()
})

it('opens the drawer vertically and restores its position when another finger joins', () => {
  const { driver, drag, render } = createTrackDriver('y', 152, 1)

  drag(0, -88)
  expect(render).toHaveBeenLastCalledWith(1, false)
  driver.press()
  driver.move({
    y: 76,
  })
  expect(render).toHaveBeenLastCalledWith(0.5, true)
  driver.press({
    id: 2,
  })
  expect(render).toHaveBeenLastCalledWith(1, false)
  driver.release([1, 2])
  drag(0, 80)
  expect(render).toHaveBeenLastCalledWith(0, false)
  driver.destroy()
})

it('reveals and closes a delete action independently of other rows', () => {
  const first = createTrackDriver('x', 88, 1)
  const second = createTrackDriver('x', 88, 1)

  first.drag(-55, 0)
  expect(first.render).toHaveBeenLastCalledWith(1, false)
  expect(second.render).not.toHaveBeenCalled()
  first.drag(45, 0)
  expect(first.render).toHaveBeenLastCalledWith(0, false)
  second.track.select(1)
  second.driver.press()
  second.driver.move({
    x: 56,
  })
  second.driver.cancel()
  expect(second.render).toHaveBeenLastCalledWith(1, false)
  first.driver.destroy()
  second.driver.destroy()
})

it('releases browser listeners and pending taps when switching scenes', () => {
  const node = document.createElement('div')
  const clock = createTestClock()
  const render = vi.fn<() => void>()
  const { gesture } = createPreview(
    () => node.getBoundingClientRect(),
    render,
    clock,
  )

  node.style.touchAction = 'pan-y'
  const dispose = mountSurface(node, gesture, 'none')
  const input = createDOMDriver(node, clock)

  expect(node.style.touchAction).toBe('none')
  input.tap()
  expect(clock.getPendingCount()).toBeGreaterThan(0)
  dispose()
  expect(node.style.touchAction).toBe('pan-y')
  expect(clock.getPendingCount()).toBe(0)
  input.tap()
  expect(render).not.toHaveBeenCalled()
  input.destroy()
})

it('stops preview inertia on retouch, hide and teardown', () => {
  const request = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(7)
  const cancel = vi.spyOn(window, 'cancelAnimationFrame')
  const preview = createPreview(getPreviewBounds, () => {})
  const driver = createGestureDriver(() => preview.gesture)

  function flingPreview() {
    driver.drag({
      from: {
        x: 100,
        y: 70,
      },
      to: {
        x: 120,
        y: 70,
      },
      steps: 3,
      duration: 48,
    })
    expect(request).toHaveBeenCalled()
    request.mockClear()
  }

  try {
    preview.resize(2)
    flingPreview()
    driver.press()
    expect(cancel).toHaveBeenCalledWith(7)
    driver.cancel()
    flingPreview()
    preview.gesture.cancel()
    expect(cancel).toHaveBeenCalledTimes(2)
    flingPreview()
    driver.destroy()
    expect(cancel).toHaveBeenCalledTimes(3)
  } finally {
    request.mockRestore()
    cancel.mockRestore()
  }
})

it('destroys the gesture even when removing a surface listener fails', () => {
  const node = document.createElement('div')
  const { gesture } = createPreview(getPreviewBounds, () => {})
  const destroy = vi.spyOn(gesture, 'destroy')
  const dispose = mountSurface(node, gesture)
  const error = new Error('Listener removal failed')

  vi.spyOn(node, 'removeEventListener').mockImplementationOnce(() => {
    throw error
  })

  expect(dispose).toThrow(error)
  expect(destroy).toHaveBeenCalledOnce()
})

function previewPoint(id: number, x: number, y: number) {
  return {
    id,
    x,
    y,
  }
}

it('keeps the moving pivot through a lift, a drag and a second pinch', () => {
  const { driver, render } = createPreviewDriver()

  driver.press([previewPoint(1, 110, 60), previewPoint(2, 150, 60)])
  driver.move([previewPoint(1, 100, 65), previewPoint(2, 180, 65)])
  expect(render).toHaveBeenLastCalledWith({
    scale: 2,
    x: -10,
    y: 15,
  })
  driver.release(2)
  driver.move(previewPoint(1, 112, 70))
  expect(render).toHaveBeenLastCalledWith({
    scale: 2,
    x: 2,
    y: 20,
  })
  driver.press(previewPoint(3, 152, 70))
  driver.move([previewPoint(1, 92, 70), previewPoint(3, 172, 70)])
  expect(render).toHaveBeenLastCalledWith({
    scale: 4,
    x: -18,
    y: 40,
  })
  driver.release(1)
  driver.move(previewPoint(3, 700, -300))
  expect(render).toHaveBeenLastCalledWith({
    scale: 4,
    x: 300,
    y: -150,
  })
  driver.cancel()
  expect(render).toHaveBeenLastCalledWith(initialView)
  driver.destroy()
})
