import { createManager } from '@one-touch/manager'
import { createInput } from '@one-touch/test-utils'
import { it, expect, vi } from 'vitest'
import {
  createDefaultPlugins,
  createPinch,
  createBasicGesture,
  createTap,
  createFlick,
  createPanHold,
  createMultiFingerMultiTap,
  createEdgePan,
  createForcePress,
  createPressRepeat,
  createLongPressPan,
  createEdgeSwipe,
  createDoubleTapPan,
  createMultiTap,
  createMultiFingerLongPress,
  createMultiFingerPan,
  createMultiFingerTap,
  createMultiFingerSwipe,
  createTwoFingerTap,
} from '../../src/index.ts'

const plugins = [
  ...createDefaultPlugins(),
  createFlick(),
  createPanHold(),
  createMultiFingerMultiTap(),
  createEdgePan(),
  createForcePress(),
  createPressRepeat(),
  createLongPressPan(),
  createEdgeSwipe(),
  createDoubleTapPan(),
  createMultiTap(),
  createMultiFingerLongPress(),
  createMultiFingerPan(),
  createMultiFingerTap(),
  createMultiFingerSwipe(),
  createTwoFingerTap(),
] as const

const fields = {
  tap: ['minDuration', 'maxDuration', 'tolerance'],
  longPress: ['delay', 'tolerance'],
  pan: [
    'axisAngle',
    'activationDelay',
    'maxPointers',
    'velocityWindow',
    'threshold',
    'axisThreshold',
  ],
  rotate: ['threshold'],
  pinch: ['threshold', 'minScale', 'maxScale'],
  twoFingerPan: ['threshold'],
  edgePan: ['inset', 'threshold'],
  flick: ['velocity'],
  panHold: ['delay', 'threshold', 'tolerance'],
  forcePress: ['pressure'],
  multiFingerMultiTap: [
    'minDuration',
    'count',
    'interval',
    'distance',
    'tolerance',
    'maxDuration',
    'pointers',
    'maxPressInterval',
    'maxReleaseInterval',
  ],
  swipe: ['minDuration', 'maxAngle', 'distance', 'velocity', 'maxDuration'],
  transform: ['minPointers', 'maxPointers'],
  twoFingerTap: [
    'minDuration',
    'maxPressInterval',
    'maxReleaseInterval',
    'maxDuration',
    'tolerance',
  ],
  multiFingerLongPress: ['maxPressInterval', 'pointers', 'delay', 'tolerance'],
  multiFingerPan: ['maxPressInterval', 'pointers', 'threshold'],
  multiFingerTap: [
    'minDuration',
    'maxPressInterval',
    'maxReleaseInterval',
    'pointers',
    'maxDuration',
    'tolerance',
  ],
  multiFingerSwipe: [
    'maxPressInterval',
    'maxReleaseInterval',
    'pointers',
    'distance',
    'velocity',
    'maxDuration',
  ],
  edgeSwipe: ['inset', 'distance', 'velocity', 'maxDuration'],
  multiTap: [
    'minDuration',
    'count',
    'distance',
    'interval',
    'tolerance',
    'maxDuration',
  ],
  doubleTapPan: [
    'minDuration',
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
        options: {
          [key]: {
            [name]: value,
          },
        },
      }),
    ).toThrow(RangeError)
  }
})

it.each(['interval', 'distance'])(
  'rejects malformed tap.doubleTap.%s at setup',
  name => {
    for (const value of [NaN, -1, -Infinity, '1', null]) {
      expect(() =>
        createManager({
          plugins,
          options: {
            tap: {
              doubleTap: {
                [name]: value,
              },
            },
          },
        }),
      ).toThrow(RangeError)
    }
  },
)

it.each([
  {
    pan: {
      threshold: [4],
    },
  },
  {
    pan: {
      threshold: [4, -1],
    },
  },
  {
    pan: {
      axisAngle: 46,
    },
  },
  {
    pan: {
      activationDelay: Infinity,
    },
  },
  {
    pan: {
      velocityWindow: Infinity,
    },
  },
  {
    pan: {
      filterTaps: 1,
    },
  },
  {
    pan: {
      maxPointers: 0,
    },
  },
  {
    pan: {
      maxPointers: 1.2,
    },
  },
  {
    swipe: {
      velocityMode: 'bad',
    },
  },
  {
    tap: {
      minDuration: 251,
    },
  },
  {
    swipe: {
      axis: 'bad',
    },
  },
  {
    swipe: {
      direction: 'none',
    },
  },
  {
    swipe: {
      maxAngle: 46,
    },
  },
  {
    swipe: {
      minDuration: 501,
    },
  },
  {
    forcePress: {
      pressure: 0,
    },
  },
  {
    forcePress: {
      pressure: 1.1,
    },
  },
  {
    edgePan: {
      edge: 'up',
    },
  },
  {
    edgePan: {
      boundary: Infinity,
    },
  },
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
    tap: {
      doubleTap: {
        interval: Infinity,
      },
    },
  },
  {
    multiTap: {
      count: 1.5,
    },
  },
  {
    multiFingerLongPress: {
      delay: Infinity,
    },
  },
  {
    multiFingerLongPress: {
      pointers: 1,
    },
  },
  {
    multiFingerPan: {
      pointers: 1,
    },
  },
  {
    multiFingerTap: {
      pointers: 2.5,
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
      options,
    }),
  ).toThrow(RangeError)
})

it('accepts zero, unbounded comparisons and signed edge coordinates', () => {
  const manager = createManager({
    plugins,
    options: {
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

it('preserves factory scale limits when installation and updates change other fields', () => {
  const pinch = createPinch({
    minScale: 0.5,
    maxScale: 3,
  })
  const manager = createManager({
    plugins: [pinch],
    options: {
      pinch: {
        threshold: 0,
      },
    },
  })

  expect(() =>
    manager.updateOptions({
      pinch: {
        maxScale: 0.4,
      },
    }),
  ).toThrow('Invalid pinch scale range')
  expect(() =>
    manager.updateOptions({
      pinch: {
        minScale: 4,
      },
    }),
  ).toThrow('Invalid pinch scale range')
  manager.destroy()
})

it('publishes recognition metadata and defaults on configurable registrations', () => {
  for (const plugin of plugins) {
    expect(plugin.meta?.tags).toContain('recognizer')
  }

  for (const plugin of plugins.filter(entry => entry.name !== 'multiTouch')) {
    expect(plugin.defaults).toBeDefined()
    expect(plugin.resolveOptions).toBeTypeOf('function')
  }
})

it('keeps omitted pair limits out of factory settings and ignores inherited limits', () => {
  const preset = createBasicGesture()

  expect(preset.getPluginOptions('tap').factory).toStrictEqual({})
  preset.destroy()
  const doubleTap = {
    distance: 4,
  }

  Object.setPrototypeOf(doubleTap, {
    interval: 1,
  })
  const manager = createManager({
    plugins: [
      createTap({
        doubleTap: {
          interval: 180,
        },
      }),
    ],
    options: {
      tap: {
        doubleTap,
      },
    },
  })

  expect(manager.getPluginOptions('tap').resolved.doubleTap).toStrictEqual({
    interval: 180,
    distance: 4,
  })
  manager.destroy()
})

it('rejects malformed pair limits without changing the installed settings', () => {
  const manager = createBasicGesture()
  const initial = manager.getPluginOptions('tap')

  for (const doubleTap of [null, false, 0, 'invalid', []]) {
    const patch = {
      tap: {
        doubleTap,
      },
    }

    // @ts-expect-error JavaScript callers can supply a non-object pair window.
    expect(() => manager.updateOptions(patch)).toThrow(TypeError)
  }

  expect(manager.getPluginOptions('tap')).toStrictEqual(initial)
  manager.destroy()
})
