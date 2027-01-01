import { createInput } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import {
  createBasicGesture,
  createMultiFingerTap,
  createMultiTap,
  createDoubleTapPan,
} from '../../src/index.ts'
import { createSingleContact as single } from '../singleContact.ts'

it('combines per-axis travel, inclusive delay and initial angle', () => {
  const starts: number[] = []
  const gesture = createBasicGesture({
    pan: {
      threshold: [20, 5],
      activationDelay: 30,
      axisAngle: 15,
    },
    onPanStart: event => starts.push(event.timeStamp),
  })

  gesture.feed(single('start', 0))
  gesture.feed(single('move', 10, 0, 6))
  gesture.feed(single('move', 30, 0, 6))
  gesture.feed(single('end', 40, 0, 6))
  gesture.feed(single('start', 50))
  gesture.feed(single('move', 80, 19))
  gesture.feed(single('move', 90, 20))
  gesture.feed(single('end', 100, 20))
  gesture.feed(single('start', 110))
  gesture.feed(single('move', 150, 30, 15))
  gesture.feed(single('move', 160, 40))
  gesture.feed(single('end', 170, 40))
  expect(starts).toStrictEqual([30, 90])
  gesture.destroy()
})

it('lets taps win within the configured tolerance and rejects short releases', () => {
  const log: string[] = []
  const gesture = createBasicGesture({
    tap: {
      tolerance: 14,
      minDuration: 30,
    },
    pan: {
      threshold: 2,
      filterTaps: true,
    },
    onTap: () => log.push('tap'),
    onPanStart: () => log.push('pan'),
  })

  gesture.feed(single('start', 0))
  gesture.feed(single('end', 29))
  gesture.feed(single('start', 40))
  gesture.feed(single('move', 50, 14))
  gesture.feed(single('end', 70, 14))
  gesture.feed(single('start', 80))
  gesture.feed(single('move', 90, 15))
  gesture.feed(single('end', 110, 15))
  expect(log).toStrictEqual(['tap', 'pan'])
  gesture.destroy()
})

it('keeps the primary motion stable and cancels when the original finger lifts', () => {
  const events: number[] = []
  const gesture = createBasicGesture({
    pan: {
      maxPointers: 2,
    },
    onPan: event => events.push(event.movement.x),
    onPanCancel: event => events.push(-event.movement.x),
  })
  const a = {
    id: 1,
    x: 10,
    y: 0,
  }
  const b = {
    id: 2,
    x: 300,
    y: 0,
  }

  gesture.feed(single('start', 0))
  gesture.feed(single('move', 10, 10))
  gesture.feed(
    createInput('start', {
      timeStamp: 20,
      points: [a, b],
      changedPoints: [b],
    }),
  )
  const moved = {
    ...a,
    x: 15,
  }

  gesture.feed(
    createInput('move', {
      timeStamp: 30,
      points: [b, moved],
      changedPoints: [moved],
    }),
  )
  gesture.feed(
    createInput('end', {
      timeStamp: 40,
      points: [b],
      changedPoints: [
        {
          ...a,
          x: 18,
        },
      ],
    }),
  )
  gesture.feed(
    createInput('end', {
      timeStamp: 50,
      points: [],
      changedPoints: [b],
    }),
  )
  expect(events).toStrictEqual([10, 15, -18])
  gesture.destroy()
})

it('allows an unsmoothed pan without changing swipe release velocity', () => {
  const speeds: number[] = []
  const gesture = createBasicGesture({
    pan: {
      velocityWindow: 0,
    },
    swipe: {
      velocityMode: 'release',
      velocity: 1,
    },
    onPanEnd: event => speeds.push(event.releaseVelocity.x),
    onSwipe: event => speeds.push(event.releaseVelocity.x),
  })

  gesture.feed(single('start', 0))
  gesture.feed(single('move', 100))
  gesture.feed(single('move', 110, 40))
  gesture.feed(single('end', 140, 40))
  expect(speeds).toStrictEqual([0, 2])
  gesture.destroy()
})

it('does not count short taps in tap runs or double-tap drags', () => {
  const onMultiTap = vi.fn<() => void>()
  const onDoubleTapPan = vi.fn<() => void>()
  const gesture = createBasicGesture({
    plugins: [
      createMultiTap({
        count: 2,
        minDuration: 40,
      }),
      createDoubleTapPan({
        minDuration: 40,
      }),
    ],
    onMultiTap,
    onDoubleTapPan,
  })

  gesture.feed(single('start', 0))
  gesture.feed(single('end', 30))
  gesture.feed(single('start', 50))
  gesture.feed(single('move', 60, 9))
  gesture.feed(single('end', 90, 9))
  expect(onMultiTap).not.toHaveBeenCalled()
  expect(onDoubleTapPan).not.toHaveBeenCalled()
  gesture.feed(single('start', 100))
  gesture.feed(single('end', 145))
  expect(onMultiTap).toHaveBeenCalledOnce()
  gesture.destroy()
})

it('checks group duration on the last lift only', () => {
  const onMultiFingerTap = vi.fn<() => void>()
  const gesture = createBasicGesture({
    plugins: [
      createMultiFingerTap({
        minDuration: 50,
      }),
    ],
    onMultiFingerTap,
  })
  const points = [
    {
      id: 1,
      x: 0,
      y: 0,
    },
    {
      id: 2,
      x: 10,
      y: 0,
    },
  ]

  for (const [start, end] of [
    [0, 49],
    [100, 150],
  ] as const) {
    gesture.feed(
      createInput('start', {
        timeStamp: start,
        points,
        changedPoints: points,
      }),
    )
    gesture.feed(
      createInput('end', {
        timeStamp: start + 10,
        points: points.slice(1),
        changedPoints: points.slice(0, 1),
      }),
    )
    gesture.feed(
      createInput('end', {
        timeStamp: end,
        points: [],
        changedPoints: points.slice(1),
      }),
    )
  }

  expect(onMultiFingerTap).toHaveBeenCalledOnce()
  gesture.destroy()
})

it('uses the selected axis for activation after an earlier axis decision', () => {
  const onPanStart = vi.fn<() => void>()
  const gesture = createBasicGesture({
    pan: {
      axis: 'x',
      axisThreshold: 2,
      threshold: [20, 4],
    },
    onPanStart,
  })

  gesture.feed(single('start', 0))
  gesture.feed(single('move', 10, 3))
  gesture.feed(single('move', 20, 4, 30))
  expect(onPanStart).not.toHaveBeenCalled()
  gesture.feed(single('move', 30, 20, 31))
  expect(onPanStart).toHaveBeenCalledOnce()
  gesture.destroy()
})

it('checks per-axis travel for double-tap drags after an eligible first tap', () => {
  const onDoubleTapPanStart = vi.fn<() => void>()
  const gesture = createBasicGesture({
    plugins: [
      createDoubleTapPan({
        minDuration: 20,
        threshold: [30, 5],
      }),
    ],
    onDoubleTapPanStart,
  })

  gesture.feed(single('start', 0))
  gesture.feed(single('end', 20))
  gesture.feed(single('start', 30))
  gesture.feed(single('move', 35, 10))
  expect(onDoubleTapPanStart).not.toHaveBeenCalled()
  gesture.feed(single('move', 40, 0, 5))
  expect(onDoubleTapPanStart).toHaveBeenCalledOnce()
  gesture.destroy()
})
