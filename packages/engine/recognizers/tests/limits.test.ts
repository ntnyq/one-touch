import { createManager } from '@one-touch/manager'
import { createInput } from '@one-touch/test-utils'
import { it, expect, vi } from 'vitest'
import {
  createDefaultPlugins,
  createBasicGesture,
  createTap,
  createPressRepeat,
  createLongPressPan,
  createEdgeSwipe,
  createDoubleTapPan,
  createMultiTap,
  createMultiFingerSwipe,
  createTwoFingerTap,
} from '../src/index.ts'

const plugins = [
  ...createDefaultPlugins(),
  createPressRepeat(),
  createLongPressPan(),
  createEdgeSwipe(),
  createDoubleTapPan(),
  createMultiTap(),
  createMultiFingerSwipe(),
  createTwoFingerTap(),
] as const

const fields = {
  tap: ['maxDuration', 'tolerance'],
  doubleTap: ['interval', 'distance'],
  longPress: ['delay', 'tolerance'],
  pan: ['threshold', 'axisThreshold'],
  rotate: ['threshold'],
  pinch: ['threshold', 'minScale', 'maxScale'],
  twoFingerPan: ['threshold'],
  swipe: ['distance', 'velocity', 'maxDuration'],
  transform: ['minPointers', 'maxPointers'],
  twoFingerTap: ['maxDuration', 'tolerance'],
  multiFingerSwipe: ['pointers', 'distance', 'velocity', 'maxDuration'],
  edgeSwipe: ['inset', 'distance', 'velocity', 'maxDuration'],
  multiTap: ['count', 'distance', 'interval', 'tolerance', 'maxDuration'],
  doubleTapPan: [
    'threshold',
    'interval',
    'distance',
    'tolerance',
    'maxDuration',
  ],
  longPressPan: ['delay', 'tolerance'],
  pressRepeat: ['delay', 'interval', 'tolerance'],
}

it.each(
  Object.entries(fields).flatMap(([key, names]) =>
    names.map(name => [key, name] as const),
  ),
)('rejects malformed %s.%s at setup', (key, name) => {
  for (const value of [NaN, -1, -Infinity, '1', null]) {
    expect(() =>
      createManager({
        plugins,
        [key]: {
          [name]: value,
        },
      }),
    ).toThrow(RangeError)
  }
})

it.each([
  {
    pan: {
      axis: 'bad',
    },
  },
  {
    pan: {
      shouldLockAxis: 1,
    },
  },
  {
    transform: {
      minPointers: 2,
      maxPointers: 1,
    },
  },
  {
    transform: {
      maxPointers: 3,
    },
  },
  {
    transform: {
      shouldPreserveMotion: 0,
    },
  },
  {
    pinch: {
      maxScale: 0,
    },
  },
  {
    pinch: {
      minScale: 2,
      maxScale: 1,
    },
  },
  {
    pinch: {
      minScale: Infinity,
    },
  },
  {
    edgeSwipe: {
      boundary: NaN,
    },
  },
  {
    edgeSwipe: {
      boundary: Infinity,
    },
  },
  {
    edgeSwipe: {
      edge: 'center',
    },
  },
  {
    pressRepeat: {
      delay: Infinity,
    },
  },
  {
    pressRepeat: {
      interval: Infinity,
    },
  },
  {
    longPress: {
      delay: Infinity,
    },
  },
  {
    longPressPan: {
      delay: Infinity,
    },
  },
  {
    doubleTap: {
      interval: Infinity,
    },
  },
  {
    multiTap: {
      count: 1.5,
    },
  },
  {
    multiFingerSwipe: {
      pointers: 2.5,
    },
  },
])('rejects invalid ranges and policies %j', (options: object) => {
  expect(() =>
    createManager({
      plugins,
      ...options,
    }),
  ).toThrow(RangeError)
})

it('accepts zero, unbounded comparisons and signed edge coordinates', () => {
  const manager = createManager({
    plugins,
    edgeSwipe: {
      boundary: -20,
    },
    pinch: {
      minScale: 0,
      maxScale: Infinity,
    },
    tap: {
      maxDuration: Infinity,
    },

    longPress: {
      delay: 0,
    },
    pan: {
      threshold: 0,
    },
    rotate: {
      threshold: Infinity,
    },
  })

  expect(manager.destroy).not.toThrow()
  expect(() =>
    createBasicGesture({
      doubleTap: {
        interval: 0,
      },
    }).destroy(),
  ).not.toThrow()
})

it('validates nested factory options and preserves a live gesture on rejected updates', () => {
  expect(() =>
    createManager({
      plugins: [
        createTap({
          doubleTap: {
            interval: NaN,
          },
        }),
      ],
    }),
  ).toThrow(RangeError)
  const onTap = vi.fn<() => void>()
  const gesture = createBasicGesture({
    onTap,
  })
  const points = [
    {
      id: 1,
      x: 0,
      y: 0,
    },
  ]
  const first = gesture.feed(
    createInput('start', {
      points,
    }),
  )

  expect(() =>
    gesture.updateOptions({
      pinch: {
        maxScale: 0,
      },
    }),
  ).toThrow(RangeError)
  expect(gesture.getState()).toBe(first)
  gesture.feed(
    createInput('end', {
      points: [],
      changedPoints: points,
    }),
  )
  expect(onTap).toHaveBeenCalledOnce()
  gesture.destroy()
})

it('captures pair thresholds at setup', () => {
  const rotate = {
    threshold: Infinity,
  }
  const twoFingerPan = {
    threshold: Infinity,
  }
  const notify = vi.fn<() => void>()
  const gesture = createBasicGesture({
    rotate,
    twoFingerPan,
    onRotateStart: notify,
    onTwoFingerPanStart: notify,
  })

  rotate.threshold = 0
  twoFingerPan.threshold = 0
  const points = [
    {
      id: 1,
      x: 0,
      y: 0,
    },
    {
      id: 2,
      x: 4,
      y: 0,
    },
  ]

  gesture.feed(
    createInput('start', {
      points,
    }),
  )
  gesture.feed(
    createInput('move', {
      points: [
        {
          id: 1,
          x: 0,
          y: 0,
        },
        {
          id: 2,
          x: 4,
          y: 5,
        },
      ],
    }),
  )
  expect(notify).not.toHaveBeenCalled()
  gesture.destroy()
})
