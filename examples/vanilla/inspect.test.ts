import { expect, it } from 'vitest'
import { buildTracePlot } from '../../docs/.vitepress/playground/utils/plotTrace.ts'
import { runGenerated } from '../../scripts/runGenerated.ts'
import { compareRun, generateTest } from './inspect.ts'
import { defaults, modes } from './inspectPreset.ts'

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
  const run = compareRun(source, 8, 500)

  expect(run.events).toStrictEqual([
    [[0, 'transformStart']],
    [
      [500, 'longPress'],
      [600, 'transformEnd'],
    ],
  ])
  expect(compareRun(source, 8, 800).events).not.toStrictEqual(run.events)
  expect(
    compareRun(
      JSON.stringify({
        version: 1,
        frames: [start],
      }),
      8,
      500,
    ).events,
  ).toStrictEqual([[[0, 'transformStart']]])
  expect(generateTest(run)).toContain('[500,"longPress"]')
  expect(() => compareRun('{}', 8, 500)).toThrow('Unsupported recording')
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
  const run = compareRun(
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
  expect(generateTest(run)).toContain('"matrix":[2,0,0,2,10,0]')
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
    ...defaults(),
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
  const winner = compareRun(source, 20, 500, {
    ...extra,
    policy,
  })

  expect(winner.events.flat()).toContainEqual([30, 'travel'])
  expect(winner.events.flat()).not.toContainEqual([60, 'pan'])
  expect(() =>
    compareRun(source, 8, 500, {
      ...extra,
      policy: {
        ...policy,
        first: 'pan',
      },
    }),
  ).toThrow(RangeError)
  expect(() =>
    compareRun(source, 8, 500, {
      ...extra,
      policy: {
        ...policy,
        distance: -1,
      },
    }),
  ).toThrow(RangeError)
  runGenerated(
    modes.map(mode =>
      generateTest(
        compareRun(source, 20, 500, {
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
    expect(() => compareRun('{}', value, 500)).toThrow('Invalid thresholds')
    expect(() => compareRun('{}', 8, value)).toThrow('Invalid thresholds')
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

  expect(buildTracePlot([start, end], 1)).toStrictEqual({
    segments: ['30,100 450,100'],
    activePoints: [],
  })
  expect(buildTracePlot([start, move, end], 2).segments).toStrictEqual([
    '30,100 240,100',
    '240,100 450,100',
  ])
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
    1,
  )

  expect(plot.segments).toStrictEqual(['30,100 135,100', '450,100 345,100'])
})
