import { it, expect } from 'vitest'
import {
  createStroke,
  getStrokeOutline,
  hitTestStroke,
  replayStroke,
} from '../src/index.ts'

const first = {
  x: 0,
  y: 0,
  time: 10,
  pressure: 1,
}
const middle = {
  ...first,
  x: 10,
  time: 20,
}
const last = {
  ...first,
  x: 20,
  time: 30,
}
const samples = [first, middle, last]
const stroke = createStroke(samples, {
  minWidth: 4,
  maxWidth: 4,
})

it('maps pressure and speed to diameters', () => {
  expect(createStroke(samples).map(p => p.width)).toStrictEqual([6, 3.5, 3.5])
  expect(
    createStroke([
      {
        ...first,
        pressure: 0,
      },
    ])[0]?.width,
  ).toBe(1)
  expect(
    createStroke([
      {
        x: 0,
        y: 0,
        time: 0,
      },
    ])[0]?.width,
  ).toBe(3.5)
})
it('filters noise without changing endpoints or timestamps', () => {
  const path = [
    first,
    {
      ...middle,
      y: 4,
    },
    last,
  ]

  expect(createStroke(path)[1]).toMatchObject({
    y: 2,
    time: 20,
  })
  expect(
    createStroke(path, {
      smooth: false,
    })[1]?.y,
  ).toBe(4)
  expect(path[1]?.y).toBe(4)
})
it('tapers by path distance including overlapping ends', () => {
  expect(
    createStroke(samples, {
      taper: 20,
    }).map(p => p.width),
  ).toStrictEqual([0, 1.75, 0])
  expect(
    createStroke([first], {
      taper: 1,
    })[0]?.width,
  ).toBe(6)
})
it('uses the widest coincident sample for a pen dot', () => {
  const dot = createStroke([
    first,
    {
      ...first,
      pressure: 0,
    },
  ])

  expect(
    hitTestStroke(dot, {
      x: 3,
      y: 0,
    }),
  ).toBe(true)
  expect(
    hitTestStroke(dot, {
      x: 3.1,
      y: 0,
    }),
  ).toBe(false)
})
it('detects fill, edge, eraser tangency and round caps', () => {
  expect(
    hitTestStroke(stroke, {
      x: 5,
      y: 0,
    }),
  ).toBe(true)
  expect(
    hitTestStroke(stroke, {
      x: 5,
      y: 2,
    }),
  ).toBe(true)
  expect(
    hitTestStroke(
      stroke,
      {
        x: 5,
        y: -3,
      },
      1,
    ),
  ).toBe(true)
  expect(
    hitTestStroke(
      stroke,
      {
        x: 23,
        y: 0,
      },
      1,
    ),
  ).toBe(true)
  expect(
    hitTestStroke(stroke, {
      x: 22,
      y: 2,
    }),
  ).toBe(false)
})
it('interpolates position and diameter relative to the first timestamp', () => {
  const path = createStroke(samples)

  expect(replayStroke(path, 0)).toStrictEqual(path.slice(0, 1))
  expect(replayStroke(path, 5).at(-1)).toStrictEqual({
    x: 5,
    y: 0,
    width: 4.75,
    time: 15,
  })
  expect(replayStroke(path, 10)).toStrictEqual(path.slice(0, 2))
  expect(replayStroke(path, 100)).toStrictEqual(path)
})
it('includes simultaneous observations in replay', () => {
  const path = createStroke([
    first,
    {
      ...middle,
      time: 10,
    },
  ])

  expect(replayStroke(path, 0)).toStrictEqual(path)
  expect(path[1]?.width).toBe(6)
})
it('handles empty input', () => {
  expect(createStroke([])).toStrictEqual([])
  expect(getStrokeOutline([])).toStrictEqual([])
  expect(hitTestStroke([], first)).toBe(false)
  expect(replayStroke([], 1)).toStrictEqual([])
})
it('validates geometry, time and pressure', () => {
  expect(() => createStroke([middle, first])).toThrow(RangeError)
  expect(() =>
    createStroke([
      {
        ...first,
        pressure: 1.1,
      },
    ]),
  ).toThrow(RangeError)
  expect(() =>
    getStrokeOutline([
      {
        ...first,
        width: -1,
      },
    ]),
  ).toThrow(RangeError)
  expect(() => hitTestStroke(stroke, first, -1)).toThrow(RangeError)
  expect(() => replayStroke(stroke, NaN)).toThrow(RangeError)
})
it.each([
  {
    minWidth: -1,
  },
  {
    minWidth: 3,
    maxWidth: 2,
  },
  {
    speedScale: 0,
  },
  {
    taper: Infinity,
  },
])('validates brush %j', options => {
  expect(() => createStroke([], options)).toThrow(RangeError)
})

it('keeps a two-point stroke visible between tapered ends', () => {
  const path = createStroke([first, last], {
    minWidth: 4,
    maxWidth: 4,
    taper: 5,
  })

  expect(path.map(p => p.width)).toStrictEqual([0, 4, 4, 0])
  expect(path.map(p => p.time)).toStrictEqual([10, 15, 25, 30])
  expect(hitTestStroke(path, middle)).toBe(true)
})

it('keeps the crossing of a single stroke filled', () => {
  const crossing = [
    {
      x: 0,
      y: 0,
    },
    {
      x: 20,
      y: 20,
    },
    {
      x: 0,
      y: 20,
    },
    {
      x: 20,
      y: 0,
    },
  ].map(({ x, y }, time) => ({
    x,
    y,
    time,
    width: 4,
  }))

  expect(
    hitTestStroke(crossing, {
      x: 10,
      y: 10,
    }),
  ).toBe(true)
})

it('keeps the full brush width when retracing a line', () => {
  const retraced = [0, 20, 0].map((x, time) => ({
    x,
    y: 0,
    time,
    width: 4,
  }))

  expect(
    hitTestStroke(retraced, {
      x: 21,
      y: 0,
    }),
  ).toBe(true)
  expect(
    hitTestStroke(retraced, {
      x: 18,
      y: 1.5,
    }),
  ).toBe(true)
})

it('preserves the widest stationary sample when pressure rises before moving', () => {
  const narrow = {
    ...first,
    width: 2,
  }
  const wide = {
    ...first,
    width: 8,
  }
  const end = {
    ...last,
    width: 2,
  }

  expect(getStrokeOutline([narrow, wide, narrow, end])).toStrictEqual(
    getStrokeOutline([wide, end]),
  )
})

it('keeps a shallow leftward bend local when its heading crosses the angle boundary', () => {
  const bend = (
    [
      [20, 0],
      [10, -1],
      [0, 0],
    ] as const
  ).map(([x, y], time) => ({
    x,
    y,
    time,
    width: 4,
  }))
  const rotated = bend.map(p => ({
    ...p,
    x: -p.x,
    y: -p.y,
  }))
  const outline = getStrokeOutline(bend)
  const opposite = getStrokeOutline(rotated)

  expect(outline).toHaveLength(opposite.length)

  for (const [index, vertex] of outline.entries()) {
    expect(opposite[index]?.x).toBeCloseTo(-vertex.x)
    expect(opposite[index]?.y).toBeCloseTo(-vertex.y)
  }
})
