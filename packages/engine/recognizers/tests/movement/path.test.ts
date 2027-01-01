import type { Point } from '@one-touch/core'
import { createManager } from '@one-touch/manager'
import { createInput } from '@one-touch/test-utils'
import { expect, it } from 'vitest'
import { createCircle, createPathGesture } from '../../src/index.ts'
import { createSingleContact as single } from '../singleContact.ts'

const template = [
  {
    x: 0,
    y: 0,
  },
  {
    x: 1,
    y: 0,
  },
  {
    x: 1,
    y: 1,
  },
]

function draw(
  feed: (input: ReturnType<typeof single>) => void,
  points: Point[],
) {
  for (const [i, { x, y }] of points.entries()) {
    feed(
      single(
        i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'move',
        i,
        x,
        y,
      ),
    )
  }
}

function circle(radius = 12, count = 32) {
  return Array.from(
    {
      length: count + 1,
    },
    (_, i) => ({
      x: 30 + radius * Math.cos((i * Math.PI) / 16),
      y: 50 + radius * Math.sin((i * Math.PI) / 16),
    }),
  )
}

it('reports one turn in either direction at the minimum radius', () => {
  const turns: boolean[] = []
  const gesture = createManager({
    plugins: [createCircle()],
    onCircle(event) {
      expect(event.circleCenter).toStrictEqual({
        x: 30,
        y: 50,
      })
      expect(event.radius).toBe(12)
      expect(event.isLast).toBe(true)
      turns.push(event.clockwise)
    },
  })

  draw(gesture.feed, circle())
  draw(gesture.feed, circle().toReversed())
  expect(turns).toStrictEqual([true, false])
})

it('rejects small, open, elongated, retraced and multiple turns', () => {
  const gesture = createManager({
    plugins: [createCircle()],
    onCircle: () => expect.fail(),
  })

  draw(gesture.feed, circle(11))
  draw(gesture.feed, circle(20, 27))
  draw(
    gesture.feed,
    circle(20).map(({ x, y }) => ({
      x,
      y: y * 2,
    })),
  )
  draw(gesture.feed, [...circle(), ...circle().toReversed(), ...circle()])
  draw(gesture.feed, circle(20, 64))
  draw(
    gesture.feed,
    circle(20).filter((_, i) => i % 8 === 0),
  )
})

it('matches translated, scaled, uneven samples including the release vertex', () => {
  const matches: number[] = []
  const gesture = createManager({
    plugins: [
      createPathGesture({
        template: [...template, ...template.slice(-1)],
        maxError: 0,
      }),
    ],
    onPathGesture(event) {
      expect(event.error).toBe(0)
      matches.push(event.pathLength)
    },
  })
  const points = [
    {
      x: 4,
      y: 6,
    },
    {
      x: 5,
      y: 6,
    },
    {
      x: 5,
      y: 6,
    },
    {
      x: 16,
      y: 6,
    },
    {
      x: 16,
      y: 18,
    },
  ]

  draw(gesture.feed, points)
  draw(gesture.feed, points.toReversed())
  draw(
    gesture.feed,
    points.map(({ x, y }) => ({
      x: y,
      y: x,
    })),
  )
  draw(gesture.feed, template)
  expect(matches).toStrictEqual([24])
})

it('clears interrupted and oversized strokes and accepts the next contact', () => {
  const matches: number[] = []
  const gesture = createManager({
    plugins: [
      createPathGesture({
        template: template.slice(0, 2),
      }),
    ],
    onPathGesture: e => matches.push(e.pathLength),
  })

  gesture.feed(single('start', 0))
  gesture.feed(single('move', 1, 30))
  gesture.cancel()
  gesture.feed(single('start', 2))
  gesture.feed(
    createInput('start', {
      timeStamp: 3,
      points: [
        {
          id: 1,
          x: 0,
          y: 0,
        },
        {
          id: 2,
          x: 2,
          y: 0,
        },
      ],
    }),
  )
  gesture.feed(single('end', 4, 40))
  gesture.reset()
  draw(
    gesture.feed,
    Array.from(
      {
        length: 2049,
      },
      (_, x) => ({
        x,
        y: 0,
      }),
    ),
  )
  draw(gesture.feed, [
    {
      x: 0,
      y: 0,
    },
    {
      x: 40,
      y: 0,
    },
  ])
  expect(matches).toStrictEqual([40])
})

it('validates options when installed', () => {
  for (const plugin of [
    createCircle({
      maxGap: -1,
    }),
    createCircle({
      maxDeviation: NaN,
    }),
    createPathGesture({
      template: [],
    }),
    createPathGesture({
      template: [
        {
          x: 0,
          y: 0,
        },
        {
          x: 0,
          y: 0,
        },
      ],
    }),
    createPathGesture({
      template: [
        ...template,
        {
          x: Infinity,
          y: 1,
        },
      ],
    }),
    createPathGesture({
      template,
      maxError: -1,
    }),
  ]) {
    expect(() =>
      createManager({
        plugins: [plugin],
      }),
    ).toThrow(RangeError)
  }
})

it('honors zero closure tolerance and accepts a noisy single turn', () => {
  const turns: boolean[] = []
  const gesture = createManager({
    plugins: [createCircle()],
    options: {
      circle: {
        maxGap: 0,
      },
    },
    onCircle: event => turns.push(event.clockwise),
  })
  const points = circle(30, 31).map(({ x, y }, index) => ({
    x: x + Math.sin(index),
    y,
  }))

  draw(gesture.feed, points)
  expect(turns).toStrictEqual([])
  draw(gesture.feed, [
    ...points,
    {
      x: 60,
      y: 50,
    },
  ])
  expect(turns).toStrictEqual([true])
})

it('matches a noisy path and rejects it with a stricter error limit', () => {
  const errors: number[] = []
  const gesture = createManager({
    plugins: [
      createPathGesture({
        template,
      }),
      createCircle(),
    ],
    onPathGesture: event => errors.push(event.error),
    onCircle: () => expect.fail(),
  })
  const points = [
    {
      x: 0,
      y: 0,
    },
    {
      x: 40,
      y: 1,
    },
    {
      x: 40,
      y: 40,
    },
  ]

  draw(gesture.feed, points)
  expect(errors[0]).toBeGreaterThan(0)
  expect(errors[0]).toBeLessThan(0.06)
  gesture.updateOptions({
    pathGesture: {
      template,
      maxError: 0,
    },
  })
  draw(gesture.feed, points)
  expect(errors).toHaveLength(1)
})
