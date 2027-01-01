import { definePlugin } from '@one-touch/plugin'
import { expect, it, vi } from 'vitest'
import { createGestureFrame } from '../../../../tests/shared/gestureInput.ts'
import {
  createImagePreviewPreset,
  createCanvasPreset,
  createDrawerPreset,
  createCarouselPreset,
  createDragSortPreset,
} from '../src/index.ts'

it('zooms at the local pivot, clamps scale and rolls back a later drag', () => {
  const render = vi.fn<() => void>()
  const gesture = createImagePreviewPreset({
    bounds() {
      return {
        left: 50,
        top: 20,
        width: 200,
        height: 100,
      }
    },
    maxScale: 2,
    render,
  })

  gesture.feed(createGestureFrame('start', 0, [160, 70], [180, 70]))
  gesture.feed(createGestureFrame('end', 10, [140, 70], [200, 70]))
  expect(render).toHaveBeenLastCalledWith({
    x: -20,
    y: 0,
    scale: 2,
  })
  gesture.feed(createGestureFrame('start', 20, [100, 50]))
  gesture.feed(createGestureFrame('move', 30, [300, 50]))
  expect(render).toHaveBeenLastCalledWith({
    x: 100,
    y: 0,
    scale: 2,
  })
  gesture.cancel()
  expect(render).toHaveBeenLastCalledWith({
    x: -20,
    y: 0,
    scale: 2,
  })
  gesture.destroy()
})

it('composes canvas movement and rotation on release and discards cancelled steps', () => {
  const render = vi.fn<() => void>()
  const gesture = createCanvasPreset(render)

  gesture.feed(createGestureFrame('start', 0, [0, 0]))
  gesture.feed(createGestureFrame('end', 10, [10, 0]))
  gesture.feed(createGestureFrame('start', 20, [-1, 0], [1, 0]))
  gesture.feed(createGestureFrame('end', 30, [0, -2], [0, 2]))
  const expected = [0, 2, -2, 0, 0, 20].map((value): unknown =>
    expect.closeTo(value),
  )

  expect(render).toHaveBeenLastCalledWith(expected)
  gesture.feed(createGestureFrame('start', 40, [0, 0]))
  gesture.feed(createGestureFrame('move', 50, [10, 5]))
  gesture.cancel()
  expect(render).toHaveBeenLastCalledWith(expected)
  gesture.destroy()
})

it('rejects cross-axis motion, limits each release and restores the current slide', () => {
  const render = vi.fn<() => void>()
  const gesture = createCarouselPreset({
    count: 3,
    width: 300,
    render,
  })

  gesture.feed(createGestureFrame('start', 0, [0, 0]))
  gesture.feed(createGestureFrame('move', 20, [1, 60]))
  gesture.feed(createGestureFrame('end', 40, [-150, 60]))
  expect(render).not.toHaveBeenCalled()
  gesture.feed(createGestureFrame('start', 50, [0, 0]))
  gesture.feed(createGestureFrame('move', 150, [-60, 0]))
  expect(render).toHaveBeenLastCalledWith(0.2, false)
  gesture.feed(createGestureFrame('end', 250, [-700, 0]))
  expect(render).toHaveBeenLastCalledWith(1, true)
  gesture.feed(createGestureFrame('start', 300, [0, 0]))
  gesture.feed(createGestureFrame('move', 320, [100, 0]))
  gesture.cancel()
  expect(render).toHaveBeenLastCalledWith(1, true)
  gesture.destroy()
})

it('opens a drawer on a short flick, then closes at the distance threshold', () => {
  const render = vi.fn<() => void>()
  const gesture = createDrawerPreset({
    height: 300,
    render,
  })

  gesture.feed(createGestureFrame('start', 0, [0, 100]))
  gesture.feed(createGestureFrame('move', 10, [0, 80]))
  gesture.feed(createGestureFrame('end', 20, [0, 70]))
  expect(render).toHaveBeenLastCalledWith(1, true)
  gesture.feed(createGestureFrame('start', 100, [0, 0]))
  gesture.feed(createGestureFrame('move', 300, [0, 80]))
  gesture.feed(createGestureFrame('end', 600, [0, 100]))
  expect(render).toHaveBeenLastCalledWith(0, true)
  gesture.destroy()
})

it.each([0, -1, NaN, Infinity])('rejects invalid geometry %s', size => {
  const render = vi.fn<() => void>()

  expect(() =>
    createDrawerPreset({
      height: size,
      render,
    }),
  ).toThrow(RangeError)
  expect(() =>
    createCarouselPreset({
      count: size,
      width: 120,
      render,
    }),
  ).toThrow(RangeError)
  expect(() =>
    createDragSortPreset({
      count: 2,
      rowHeight: size,
      preview: render,
      commit: render,
    }),
  ).toThrow(RangeError)
})

it('maps the lifted pair before continuing with one contact', () => {
  const render = vi.fn<() => void>()
  const gesture = createCanvasPreset(render, {
    mapPoint({ x, y }) {
      return {
        x: (x - 100) * 2,
        y: (y - 50) * 2,
      }
    },
  })

  gesture.feed(createGestureFrame('start', 0, [100, 50], [110, 50]))
  gesture.feed({
    type: 'end',
    timeStamp: 10,
    points: [
      {
        id: 0,
        x: 100,
        y: 50,
      },
    ],
    changedPoints: [
      {
        id: 1,
        x: 120,
        y: 50,
      },
    ],
  })
  expect(render).toHaveBeenLastCalledWith([2, 0, 0, 2, 0, 0])
  gesture.feed(createGestureFrame('end', 20, [105, 55]))
  expect(render).toHaveBeenLastCalledWith([2, 0, 0, 2, 10, 10])
  gesture.destroy()
})

it('forwards additional plugin settings without overriding the preset recognizer', () => {
  const plugin = definePlugin({
    name: 'trace',
    events: [],
    defaults: {
      count: 2,
    },
    setup({ options }) {
      return {
        extension: {
          count: options.count,
        },
        onFrame() {},
      }
    },
  })
  const slides = createCarouselPreset(
    {
      count: 3,
      width: 300,
      render() {},
    },
    {
      plugins: [plugin],
      options: {
        trace: {
          count: 0,
        },
      },
    },
  )

  expect(slides.extensions.trace.count).toBe(0)
  expect(slides.getPluginOptions('trace').overrides?.count).toBe(0)
  slides.destroy()
})
