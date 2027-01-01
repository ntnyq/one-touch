import { createManager } from '@one-touch/manager'
import { createInput, createTestClock } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import {
  createLongPressZoom,
  createMultiFingerTransform,
  createTap,
} from '../../src/index.ts'
import { createSingleContact as single } from '../singleContact.ts'

it('zooms from the latest hold point through release and suppresses taps', () => {
  const clock = createTestClock()
  const events: number[][] = []
  const tap = vi.fn<(event: unknown) => void>()
  const gesture = createManager({
    clock,
    plugins: [createTap(), createLongPressZoom()],
    onTap: tap,
    onLongPressZoomStart: e => events.push([e.origin.y, e.scale]),
    onLongPressZoom: e => events.push([e.scale, e.deltaScale]),
    onLongPressZoomEnd: e => events.push([e.scale, e.deltaScale]),
  })

  gesture.feed(single('start', 0))
  gesture.feed(single('move', 30, 0, 4))
  clock.advance(500)
  gesture.feed(single('move', 510, 0, -96))
  gesture.feed(single('end', 520, 0, 104))
  expect(events).toStrictEqual([
    [4, 1],
    [2, 2],
    [0.5, 0.25],
  ])
  gesture.feed(single('start', 530))
  clock.advance(500)
  gesture.feed(single('end', 540))
  expect(tap).not.toHaveBeenCalled()
  gesture.destroy()
})

const points = [
  {
    id: 1,
    x: 0,
    y: 0,
  },
  {
    id: 2,
    x: 3,
    y: 0,
  },
  {
    id: 3,
    x: 0,
    y: 3,
  },
]

it('stops pending zoom and cancels active zoom once without a scale jump', () => {
  const clock = createTestClock()
  const cancel = vi.fn<(event: unknown) => void>()
  const gesture = createManager({
    clock,
    plugins: [createLongPressZoom()],
    onLongPressZoomCancel: cancel,
  })

  gesture.feed(single('start', 0))
  gesture.feed(single('move', 10, 11))
  expect(clock.getPendingCount()).toBe(0)
  gesture.feed(single('end', 20))
  gesture.feed(single('start', 30))
  clock.advance(500)
  gesture.feed(single('move', 540, 0, -100))
  gesture.feed(
    createInput('start', {
      timeStamp: 550,
      points,
      changedPoints: points.slice(1),
    }),
  )
  gesture.cancel()
  expect(cancel).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      scale: 2,
      deltaScale: 1,
    }),
  )
  gesture.feed(single('start', 600))
  gesture.destroy()
  expect(clock.getPendingCount()).toBe(0)
})

it('fits all three fingers in stable order and includes the first lift', () => {
  const end = vi.fn<(event: unknown) => void>()
  const move = vi.fn<(event: unknown) => void>()
  const gesture = createManager({
    plugins: [createMultiFingerTransform()],
    onMultiFingerTransform: move,
    onMultiFingerTransformEnd: end,
  })
  const next = points.map(({ id, x, y }) => ({
    id,
    x: 10 - 2 * y,
    y: 20 + 2 * x,
  }))

  gesture.feed(
    createInput('start', {
      timeStamp: 0,
      points,
    }),
  )
  gesture.feed(
    createInput('move', {
      timeStamp: 10,
      points: next.toReversed(),
    }),
  )
  expect(move).toHaveBeenCalledWith(
    expect.objectContaining({
      scale: 2,
      rotation: 90,
      translation: {
        x: 7,
        y: 21,
      },
    }),
  )
  const final = next.map(p => ({
    id: p.id,
    y: p.y,
    x: p.x + 1,
  }))

  gesture.feed(
    createInput('end', {
      timeStamp: 20,
      points: final.slice(1),
      changedPoints: final.slice(0, 1),
    }),
  )
  expect(end).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      points: final.slice(1),
      translation: {
        x: 8,
        y: 21,
      },
      matrix: [
        expect.closeTo(0),
        2,
        -2,
        expect.closeTo(0),
        expect.closeTo(11),
        expect.closeTo(20),
      ],
    }),
  )
  gesture.destroy()
})

it('measures a moving third finger and cancels on excess contacts', () => {
  const scales: number[] = []
  const cancel = vi.fn<(event: unknown) => void>()
  const gesture = createManager({
    plugins: [createMultiFingerTransform()],
    onMultiFingerTransform: e => scales.push(e.scale),
    onMultiFingerTransformCancel: cancel,
  })

  gesture.feed(
    createInput('start', {
      timeStamp: 0,
      points,
    }),
  )
  const moved = points.map(p => ({
    id: p.id,
    x: p.x,
    y: p.y * 2,
  }))

  gesture.feed(
    createInput('move', {
      timeStamp: 10,
      points: moved,
    }),
  )
  expect(scales[0]).toBeGreaterThan(1)
  gesture.feed(
    createInput('start', {
      timeStamp: 20,
      points: [
        ...moved,
        {
          id: 4,
          x: 7,
          y: 8,
        },
      ],
    }),
  )
  gesture.cancel()
  expect(cancel).toHaveBeenCalledTimes(1)
  gesture.destroy()
})

it('rejects invalid zoom distances and group sizes at setup', () => {
  expect(() =>
    createManager({
      plugins: [
        createLongPressZoom({
          distancePerDoubling: 0,
        }),
      ],
    }),
  ).toThrow(RangeError)
  expect(() =>
    createManager({
      plugins: [
        createMultiFingerTransform({
          pointers: 1,
        }),
      ],
    }),
  ).toThrow(RangeError)
})

it('respects the arrival deadline and recovers from a collapsed group', () => {
  const starts: number[] = []
  const scales: number[] = []
  const gesture = createManager({
    plugins: [
      createMultiFingerTransform({
        maxPressInterval: 20,
      }),
    ],
    onMultiFingerTransformStart: e => starts.push(e.timeStamp),
    onMultiFingerTransform: e => scales.push(e.scale),
  })

  gesture.feed(single('start', 0))
  gesture.feed(
    createInput('start', {
      timeStamp: 21,
      points,
      changedPoints: points.slice(1),
    }),
  )
  gesture.cancel()
  gesture.feed(single('start', 30))
  gesture.feed(
    createInput('start', {
      timeStamp: 50,
      points,
      changedPoints: points.slice(1),
    }),
  )
  const overlap = points.map(({ id }) => ({
    id,
    x: 0,
    y: 0,
  }))

  gesture.feed(
    createInput('move', {
      timeStamp: 60,
      points: overlap,
    }),
  )
  gesture.feed(
    createInput('move', {
      timeStamp: 70,
      points,
    }),
  )
  expect(starts).toStrictEqual([50])
  expect(scales).toStrictEqual([1, 1])
  gesture.destroy()
})
