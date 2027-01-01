import type { GestureTrace } from '@one-touch/manager'
import { expect, it, vi } from 'vitest'
import { createBasicGesture } from '../../src/index.ts'

it.each([
  [
    {
      minDuration: 120,
    },
    'Swipe duration too short',
  ],
  [
    {
      distance: 120,
    },
    'Swipe distance below threshold',
  ],
  [
    {
      velocity: 2,
    },
    'Swipe speed below threshold',
  ],
  [
    {
      axis: 'y',
    },
    'Swipe axis mismatch',
  ],
  [
    {
      direction: 'left',
    },
    'Swipe direction mismatch',
  ],
  [
    {
      maxAngle: 1,
    },
    'Swipe angle exceeded limit',
  ],
] as const)('explains rejected swipe %o', (swipe, reason) => {
  const trace = vi.fn<(entry: GestureTrace) => void>()
  const gesture = createBasicGesture({
    swipe,
    trace,
  })
  const start = {
    id: 1,
    x: 0,
    y: 0,
  }
  const end = {
    id: 1,
    x: 80,
    y: 10,
  }

  gesture.feed({
    type: 'start',
    timeStamp: 0,
    points: [start],
    changedPoints: [start],
  })
  gesture.feed({
    type: 'end',
    timeStamp: 100,
    points: [],
    changedPoints: [end],
  })
  gesture.destroy()
  expect(trace).toHaveBeenCalledWith(
    expect.objectContaining({
      kind: 'failure',
      plugin: 'swipe',
      reason,
    }),
  )
})
