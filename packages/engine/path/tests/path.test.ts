import { it, expect } from 'vitest'
import {
  getPathLength,
  getPathDirection,
  getPathBounds,
  getPointAtLength,
  getClosestPoint,
  resamplePath,
  smoothPath,
  simplifyPath,
  isClosedPath,
  getSignedArea,
} from '../src/index.ts'

const a = {
  x: 1,
  y: 2,
}
const b = {
  x: 4,
  y: 2,
}
const c = {
  x: 4,
  y: 6,
}
const points = [a, b, b, c]

it('measures open segments and closes only the area calculation', () => {
  expect(getPathLength(points)).toBe(7)
  expect(getPathBounds(points)).toStrictEqual({
    ...a,
    width: 3,
    height: 4,
  })
  expect(getPathDirection(points)).toBeCloseTo(53.1301)
  expect(getSignedArea(points)).toBe(6)
  expect(getSignedArea(points.toReversed())).toBe(-6)
  expect(isClosedPath(points)).toBe(false)
  expect(isClosedPath(points, 5)).toBe(true)
  expect(isClosedPath([a, b, c, a])).toBe(true)
  expect(getPathDirection([a, b, a])).toBe(0)
})

it('handles missing vertices and stationary samples', () => {
  expect(getPathLength([])).toBe(0)
  expect(getSignedArea([])).toBe(0)
  expect(getPathBounds([])).toBeUndefined()
  expect(getPathDirection([a])).toBeUndefined()
  expect(getClosestPoint([], a)).toBeUndefined()
  expect(getClosestPoint([a], b)).toStrictEqual(a)
  expect(getPointAtLength([], 1)).toBeUndefined()
  expect(isClosedPath([a, a])).toBe(false)
  expect(resamplePath([], 2)).toStrictEqual([])
  expect(resamplePath([a, a, a], 1)).toStrictEqual([a])
  expect(smoothPath([a])).toStrictEqual([a])
  expect(simplifyPath([a, b], 0)).toStrictEqual([a, b])
})

it('projects onto segments with clamping and traversal-order ties', () => {
  expect(
    getClosestPoint(points, {
      x: 6,
      y: 4,
    }),
  ).toStrictEqual({
    x: 4,
    y: 4,
  })
  expect(
    getClosestPoint(points, {
      x: 3,
      y: 3,
    }),
  ).toStrictEqual({
    x: 3,
    y: 2,
  })
  expect(
    getClosestPoint([a, a, b], {
      x: -1,
      y: 2,
    }),
  ).toStrictEqual(a)
  expect(
    getClosestPoint(points, {
      x: 4,
      y: 9,
    }),
  ).toStrictEqual(c)
})

it('carries distances across corners and retains a short last interval', () => {
  expect(getPointAtLength(points, -1)).toStrictEqual(a)
  expect(getPointAtLength(points, 3)).toStrictEqual(b)
  expect(getPointAtLength(points, 4)).toStrictEqual({
    x: 4,
    y: 3,
  })
  expect(getPointAtLength(points, 8)).toStrictEqual(c)
  expect(resamplePath(points, 2)).toStrictEqual([
    a,
    {
      x: 3,
      y: 2,
    },
    {
      x: 4,
      y: 3,
    },
    {
      x: 4,
      y: 5,
    },
    c,
  ])
  expect(resamplePath(points, 7)).toStrictEqual([a, c])
  expect(resamplePath(points, 3)).toStrictEqual([
    a,
    b,
    {
      x: 4,
      y: 5,
    },
    c,
  ])
})

it('preserves endpoints while smoothing or simplifying a stroke', () => {
  const peak = {
    x: 2,
    y: 3,
  }
  const end = {
    x: 3,
    y: 2,
  }
  const stroke = Object.freeze([a, peak, end])

  expect(smoothPath(stroke)).toStrictEqual([
    a,
    {
      x: 2,
      y: 2.5,
    },
    end,
  ])
  expect(simplifyPath(stroke, 1)).toStrictEqual([a, end])
  expect(simplifyPath(stroke, 0.99)).toStrictEqual(stroke)
  expect(simplifyPath([...points, a], 0)).toStrictEqual([a, b, c, a])
  expect(simplifyPath([a, b, end], 0)).toStrictEqual([a, b, end])
})

it('rejects invalid distances, coordinates and excessive sample counts', () => {
  expect(() =>
    getClosestPoint(points, {
      x: NaN,
      y: 0,
    }),
  ).toThrow(RangeError)
  expect(() =>
    getPathLength([
      {
        x: 0,
        y: Infinity,
      },
    ]),
  ).toThrow(RangeError)
  expect(() => getPointAtLength(points, NaN)).toThrow(RangeError)
  expect(() => simplifyPath([], -1)).toThrow(RangeError)
  expect(() => isClosedPath([], Infinity)).toThrow(RangeError)
  expect(() => resamplePath(points, 0)).toThrow(RangeError)
  expect(() => resamplePath(points, 1e-10)).toThrow(RangeError)
})

it('removes an exactly collinear diagonal midpoint at zero tolerance', () => {
  const start = {
    x: 0,
    y: 0,
  }
  const middle = {
    x: 1,
    y: 1,
  }
  const end = {
    x: 2,
    y: 2,
  }

  expect(simplifyPath([start, middle, end], 0)).toStrictEqual([start, end])
})
