import { expect, it } from 'vitest'
import { createResize } from '../src/index.ts'

const rect = {
  x: 20,
  y: 20,
  width: 80,
  height: 40,
}

it.each([
  [
    {
      left: true,
    },
    [30, 20, 70, 40],
  ],
  [
    {
      right: true,
    },
    [20, 20, 90, 40],
  ],
  [
    {
      top: true,
    },
    [20, 30, 80, 30],
  ],
  [
    {
      bottom: true,
    },
    [20, 20, 80, 50],
  ],
  [
    {
      left: true,
      top: true,
    },
    [30, 30, 70, 30],
  ],
  [
    {
      right: true,
      top: true,
    },
    [20, 30, 90, 30],
  ],
  [
    {
      left: true,
      bottom: true,
    },
    [30, 20, 70, 50],
  ],
  [
    {
      right: true,
      bottom: true,
    },
    [20, 20, 90, 50],
  ],
] as const)('anchors opposite edges for %o', (edges, [x, y, width, height]) => {
  const resize = createResize({
    edges,
  })
  const result = resize(rect, {
    x: 10,
    y: 10,
  })

  expect(result.rect).toStrictEqual({
    x,
    y,
    width,
    height,
  })
  expect(result.deltaRect).toStrictEqual({
    x: x - 20,
    y: y - 20,
    width: width - 80,
    height: height - 40,
  })
  expect(result.initialRect).toStrictEqual(rect)
})

it('snaps the dominant dimension and clamps both axes against bounds', () => {
  const resize = createResize({
    edges: {
      left: true,
      top: true,
    },
    aspectRatio: 2,
    grid: {
      x: 10,
      y: 5,
    },
    bounds: {
      x: 5,
      y: 0,
      width: 120,
      height: 80,
    },
    minSize: {
      height: 25,
    },
    maxSize: {
      width: 98,
    },
  })

  expect(
    resize(rect, {
      x: -7,
      y: 0,
    }).rect,
  ).toStrictEqual({
    x: 10,
    y: 15,
    width: 90,
    height: 45,
  })
  expect(
    resize(rect, {
      x: 0,
      y: -32,
    }).rect,
  ).toStrictEqual({
    x: 5,
    y: 12.5,
    width: 95,
    height: 47.5,
  })
  expect(
    resize(rect, {
      x: 200,
      y: 10,
    }).rect,
  ).toStrictEqual({
    x: 50,
    y: 35,
    width: 50,
    height: 25,
  })
})

it('limits size at a single edge without flipping', () => {
  const resize = createResize({
    edges: {
      bottom: true,
    },
    maxSize: {
      height: 55,
    },
  })

  expect(
    resize(rect, {
      x: 100,
      y: 100,
    }).rect.height,
  ).toBe(55)
  expect(
    resize(rect, {
      x: 100,
      y: -100,
    }).rect.height,
  ).toBe(0)
})

it.each([
  {
    edges: {},
  },
  {
    edges: {
      left: true,
      right: true,
    },
  },
  {
    aspectRatio: 0,
  },
  {
    aspectRatio: Infinity,
  },
  {
    grid: {
      x: NaN,
    },
  },
  {
    minSize: {
      width: 30,
    },
    maxSize: {
      width: 20,
    },
  },
  {
    aspectRatio: 2,
    minSize: {
      height: 50,
    },
    maxSize: {
      width: 80,
    },
  },
])('rejects incompatible options %o', options => {
  expect(() =>
    createResize({
      edges: {
        left: true,
      },
      ...options,
    }),
  ).toThrow(RangeError)
})
