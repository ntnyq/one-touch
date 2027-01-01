import { expect, it } from 'vitest'
import { buildTracePlot } from '../../docs/.vitepress/playground/utils/plotTrace.ts'
import { runGeneratedGestureTests } from '../../scripts/runGenerated.ts'
import { replayRecording, generateReplayTest } from './inspect.ts'
import { createDefaultPolicy, modes } from './inspectPreset.ts'

it('compares deferred events by frame without firing beyond truncated input', () => {
  const point = {
    id: 1,
    x: 0,
    y: 0,
  }
  const start = {
    type: 'start',
    timeStamp: 0,
    points: [point],
    changedPoints: [point],
  }
  const end = {
    type: 'end',
    timeStamp: 600,
    points: [],
    changedPoints: [point],
  }
  const source = JSON.stringify({
    version: 1,
    frames: [start, end],
  })
  const run = replayRecording(source, 8, 500)

  expect(run.events).toStrictEqual([
    [[0, 'transformStart']],
    [
      [500, 'longPress'],
      [600, 'transformEnd'],
    ],
  ])
  expect(replayRecording(source, 8, 800).events).not.toStrictEqual(run.events)
  expect(
    replayRecording(
      JSON.stringify({
        version: 1,
        frames: [start],
      }),
      8,
      500,
    ).events,
  ).toStrictEqual([[[0, 'transformStart']]])
  expect(generateReplayTest(run)).toContain('[500,"longPress"]')
  expect(() => replayRecording('{}', 8, 500)).toThrow('Unsupported recording')
})

it('exports matrix and velocity snapshots alongside configured thresholds', () => {
  const frames = [0, 10].map((x, i) => {
    const points = [
      {
        id: 1,
        x,
        y: 0,
      },
      {
        id: 2,
        x: 10 + 2 * x,
        y: 0,
      },
    ]

    return {
      type: ['start', 'move'][i],
      points,
      changedPoints: points,
      timeStamp: i * 20,
    }
  })
  const run = replayRecording(
    JSON.stringify({
      version: 1,
      frames,
    }),
    8,
    500,
    {
      pinch: 2,
      rotate: 10,
      swipe: 1,
    },
  )

  expect(run.events[1]?.flat()).not.toContain('pinch')
  expect(run.details[1]).toContainEqual(
    expect.objectContaining({
      matrix: [2, 0, 0, 2, 10, 0],
      velocity: {
        x: 0.75,
        y: 0,
      },
    }),
  )
  expect(generateReplayTest(run)).toContain('"matrix":[2,0,0,2,10,0]')
})

it('replays custom travel with ordered arbitration and disabled recognizers', () => {
  const frames = [0, 12, 25, 25].map((x, i) => {
    const p = {
      id: 1,
      x,
      y: 0,
    }

    return {
      type: ['start', 'move', 'move', 'end'][i],
      points: [p].slice(0, Number(i !== 3)),
      changedPoints: [p],
      timeStamp: i * 30,
    }
  })
  const source = JSON.stringify({
    version: 1,
    frames,
  })
  const policy = {
    ...createDefaultPolicy(),
    mode: 'race' as const,
    first: 'travel' as const,
    second: 'pan' as const,
    disabled: ['swipe' as const],
    distance: 5,
  }
  const extra = {
    pinch: 0.02,
    rotate: 3,
    swipe: 0.3,
  }
  const winner = replayRecording(source, 20, 500, {
    ...extra,
    policy,
  })

  expect(winner.events.flat()).toContainEqual([30, 'travel'])
  expect(winner.events.flat()).not.toContainEqual([60, 'pan'])
  expect(() =>
    replayRecording(source, 8, 500, {
      ...extra,
      policy: {
        ...policy,
        first: 'pan',
      },
    }),
  ).toThrow(RangeError)
  expect(() =>
    replayRecording(source, 8, 500, {
      ...extra,
      policy: {
        ...policy,
        distance: -1,
      },
    }),
  ).toThrow(RangeError)
  runGeneratedGestureTests(
    modes.map(mode =>
      generateReplayTest(
        replayRecording(source, 20, 500, {
          ...extra,
          policy: {
            ...policy,
            mode,
          },
        }),
      ),
    ),
  )
}, 20000)

it.each([-1, Infinity, NaN])(
  'rejects invalid threshold %s before replay',
  value => {
    expect(() => replayRecording('{}', value, 500)).toThrow(
      'Invalid thresholds',
    )
    expect(() => replayRecording('{}', 8, value)).toThrow('Invalid thresholds')
  },
)

it('draws the release position with or without an intermediate move', () => {
  const point = {
    id: 1,
    x: 0,
    y: 0,
  }
  const moved = {
    ...point,
    x: 50,
  }
  const start = {
    type: 'start',
    timeStamp: 0,
    points: [point],
    changedPoints: [point],
  } as const
  const move = {
    type: 'move',
    timeStamp: 1,
    points: [moved],
    changedPoints: [moved],
  } as const
  const end = {
    type: 'end',
    timeStamp: 2,
    points: [],
    changedPoints: [
      {
        ...point,
        x: 100,
      },
    ],
  } as const

  const direct = buildTracePlot([start, end], 400, 200)
  const drag = buildTracePlot([start, move, end], 400, 200)

  expect(direct.origin).toStrictEqual({
    id: 1,
    x: 36,
    y: 100,
  })
  expect(direct.scale).toBe(3.28)
  expect(direct.path).toBe('M36,100L364,100')
  expect(direct.steps[1]?.activePoints).toStrictEqual([])
  expect(direct.steps[1]?.liftedPoints).toStrictEqual([
    {
      id: 1,
      x: 364,
      y: 100,
    },
  ])
  expect(drag.path.slice(0, drag.steps[1]?.pathLength)).toBe('M36,100L200,100')
  expect(drag.path).toBe('M36,100L200,100M200,100L364,100')
})

it('matches lifted contacts by id when release order differs', () => {
  const a = {
    id: 1,
    x: 0,
    y: 0,
  }
  const b = {
    id: 2,
    x: 100,
    y: 0,
  }
  const plot = buildTracePlot(
    [
      {
        type: 'start',
        timeStamp: 0,
        points: [a, b],
        changedPoints: [a, b],
      },
      {
        type: 'end',
        timeStamp: 1,
        points: [],
        changedPoints: [
          {
            ...b,
            x: 75,
          },
          {
            ...a,
            x: 25,
          },
        ],
      },
    ],
    400,
    200,
  )

  expect(plot.path).toBe('M364,100L282,100M36,100L118,100')
})
