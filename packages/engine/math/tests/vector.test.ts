import { expect, it } from 'vitest'
import {
  add,
  subtract,
  multiply,
  dot,
  cross,
  normalize,
  containsCirclePoint,
  containsPolygonPoint,
  getClosestPointOnSegment,
} from '../src/index.ts'

const origin = {
  x: 0,
  y: 0,
}
const a = {
  x: 3,
  y: 4,
}
const b = {
  x: 4,
  y: -3,
}

it('preserves signed orientation and handles zero or extreme lengths', () => {
  expect(add(a, b)).toStrictEqual({
    x: 7,
    y: 1,
  })
  expect(subtract(a, b)).toStrictEqual({
    x: -1,
    y: 7,
  })
  expect(multiply(a, -2)).toStrictEqual({
    x: -6,
    y: -8,
  })
  expect(dot(a, b)).toBe(0)
  expect(cross(a, b)).toBe(-25)
  expect(cross(b, a)).toBe(25)
  expect(normalize(origin)).toStrictEqual(origin)
  expect(normalize(a)).toStrictEqual({
    x: 0.6,
    y: 0.8,
  })
  expect(
    normalize({
      x: Number.MAX_VALUE,
      y: Number.MAX_VALUE,
    }).x,
  ).toBeCloseTo(Math.SQRT1_2)
})
it('includes circle boundaries and validates the radius', () => {
  expect(containsCirclePoint(origin, 5, a)).toBe(true)
  expect(containsCirclePoint(origin, 4, a)).toBe(false)
  expect(containsCirclePoint(a, 0, a)).toBe(true)
  expect(() => containsCirclePoint(origin, -1, a)).toThrow(RangeError)
})
it('handles concavity, repeated endpoints and both windings', () => {
  const outline = [
    origin,
    {
      x: 6,
      y: 0,
    },
    {
      x: 6,
      y: 6,
    },
    {
      x: 3,
      y: 3,
    },
    {
      x: 0,
      y: 6,
    },
    origin,
  ]

  for (const points of [outline, outline.toReversed()]) {
    expect(containsPolygonPoint(points, a)).toBe(false)
    expect(
      containsPolygonPoint(points, {
        x: 3,
        y: 2,
      }),
    ).toBe(true)
    expect(
      containsPolygonPoint(points, {
        x: 2,
        y: 4,
      }),
    ).toBe(true)
    expect(containsPolygonPoint(points, origin)).toBe(true)
    expect(
      containsPolygonPoint(points, {
        x: -1,
        y: 0,
      }),
    ).toBe(false)
  }

  expect(containsPolygonPoint([origin, a], a)).toBe(false)
})
it('clamps projections and preserves coincident endpoints', () => {
  expect(getClosestPointOnSegment(origin, a, b)).toStrictEqual(origin)
  expect(getClosestPointOnSegment(a, a, b)).toStrictEqual(a)
  expect(getClosestPointOnSegment(origin, a, multiply(a, 2))).toStrictEqual(a)
  expect(
    getClosestPointOnSegment(
      origin,
      {
        x: 4,
        y: 4,
      },
      {
        x: 4,
        y: 0,
      },
    ),
  ).toStrictEqual({
    x: 2,
    y: 2,
  })
})
