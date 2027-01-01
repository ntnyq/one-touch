import { expect, it } from 'vitest'
import {
  getAngle,
  createCanvasMapper,
  getCenter,
  composeTransform,
  getDistance,
} from '../src/index.ts'

it('uses screen coordinates and handles empty input and coincident points', () => {
  const origin = {
    x: 0,
    y: 0,
  }

  expect(
    getDistance(origin, {
      x: 3,
      y: -4,
    }),
  ).toBe(5)
  expect(
    getAngle(origin, {
      x: 0,
      y: -1,
    }),
  ).toBe(-90)
  expect(
    getAngle(origin, {
      x: 0,
      y: 1,
    }),
  ).toBe(90)
  expect(getAngle(origin, origin)).toBe(0)
  expect(getCenter([])).toBeUndefined()
  expect(
    getCenter([
      origin,
      {
        x: 6,
        y: 9,
      },
      origin,
    ]),
  ).toStrictEqual({
    x: 2,
    y: 3,
  })
})

it('maps the previous pivot and composes rotation after a translation', () => {
  const matrix = composeTransform(
    [1, 0, 0, 1, 5, 2],
    {
      x: 10,
      y: 4,
    },
    {
      x: 20,
      y: 8,
    },
    {
      deltaScale: 2,
      deltaRotation: 90,
    },
  )
  const [a, b, c, d, e, f] = matrix

  expect(a * 5 + c * 2 + e).toBeCloseTo(20)
  expect(b * 5 + d * 2 + f).toBeCloseTo(8)
  expect(a * 6 + c * 2 + e).toBeCloseTo(20)
  expect(b * 6 + d * 2 + f).toBeCloseTo(10)
})

it('retains fractional viewport coordinates and negative offsets', () => {
  const a = {
    x: -1.25,
    y: -2.5,
  }
  const b = {
    x: 0.25,
    y: -0.5,
  }

  expect(getCenter([a, b])).toStrictEqual({
    x: -0.5,
    y: -1.5,
  })
  expect(getDistance(a, b)).toBe(2.5)
})

it('preserves pair distance and center when a platform reverses contact order', () => {
  const a = {
    x: -3,
    y: 4,
  }
  const b = {
    x: 5,
    y: -2,
  }

  expect(getDistance(a, b)).toBe(10)
  expect(getDistance(b, a)).toBe(10)
  expect(getCenter([a, b])).toStrictEqual(getCenter([b, a]))
})

it('measures a half turn in degrees', () => {
  const origin = {
    x: 0,
    y: 0,
  }
  const left = {
    x: -1,
    y: 0,
  }

  expect(getAngle(origin, left)).toBe(180)
})

it('composes a scaled surface without mutating a shared initial transform', () => {
  const initial = [1, 0, 0, 1, 0, 0] as const
  const pivot = {
    x: 12,
    y: 4,
  }
  const change = {
    deltaScale: 2,
    deltaRotation: 0,
  }
  const left = composeTransform(initial, pivot, pivot, change)
  const right = composeTransform(
    initial,
    pivot,
    {
      x: 22,
      y: 4,
    },
    change,
  )

  expect(initial).toStrictEqual([1, 0, 0, 1, 0, 0])
  expect(right[4] - left[4]).toBe(10)
  expect(left[5]).toBe(right[5])
})

it('preserves fractional contact geometry in a cloned snapshot', () => {
  const pair = [
    {
      x: -0.75,
      y: 1.25,
    },
    {
      x: 1.25,
      y: -2.75,
    },
  ]
  const restored = structuredClone(pair)

  expect(getCenter(restored)).toStrictEqual({
    x: 0.25,
    y: -0.75,
  })
})

it('undoes offset, backing scale, translation, rotation and skew in order', () => {
  const map = createCanvasMapper({
    left: 10,
    top: 20,
    pixelRatio: 2,
    matrix: [0, 2, -2, 1, 8, 4],
  })

  expect(
    map({
      x: 12,
      y: 26,
    }),
  ).toStrictEqual({
    x: 3,
    y: 2,
  })
  expect(
    createCanvasMapper()({
      x: -2,
      y: 3,
    }),
  ).toStrictEqual({
    x: -2,
    y: 3,
  })
})

it.each([0, -1, Infinity, NaN])('rejects pixel ratio %s', pixelRatio => {
  expect(() =>
    createCanvasMapper({
      pixelRatio,
    }),
  ).toThrow(RangeError)
})

it('rejects singular transforms and invalid origins', () => {
  expect(() =>
    createCanvasMapper({
      matrix: [1, 2, 2, 4, 0, 0],
    }),
  ).toThrow(RangeError)
  expect(() =>
    createCanvasMapper({
      left: NaN,
    }),
  ).toThrow(RangeError)
})

it('converts top-left CSS coordinates to a bottom-left WebGL buffer', () => {
  const project = createCanvasMapper({
    left: 30,
    top: 15,
    pixelRatio: 2,
    matrix: [1, 0, 0, -1, 0, 600],
  })

  expect(
    project({
      x: 42.5,
      y: 35,
    }),
  ).toStrictEqual({
    x: 25,
    y: 560,
  })
})

it('translates a scaled and rotated mapping without changing its linear part', () => {
  const previous = [0, 2, -2, 0, 5, 10] as const
  const result = composeTransform(
    previous,
    {
      x: 10,
      y: 7,
    },
    {
      x: 14,
      y: 3,
    },
    {
      deltaScale: 1,
      deltaRotation: 0,
    },
  )

  expect(result).toStrictEqual([0, 2, -2, 0, 9, 6])
  expect(result).not.toBe(previous)
})
