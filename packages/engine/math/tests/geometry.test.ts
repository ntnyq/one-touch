import { expect, it } from 'vitest'
import {
  getBoundingRect,
  getUnionRect,
  getIntersectionRect,
  intersectsRect,
  getIntersectionArea,
  invertMatrix,
  multiplyMatrix,
  transformPoint,
  transformRect,
} from '../src/index.ts'
import type { Matrix } from '../src/index.ts'

const box = {
  x: -1,
  y: 2,
  width: 4,
  height: 3,
}

it('applies the right matrix first and reverses a translated shear', () => {
  const left: Matrix = [2, 1, -1, 3, 4, -2]
  const right: Matrix = [1, 0, 0, 1, 3, 4]
  const product = multiplyMatrix(left, right)

  expect(product).toStrictEqual([2, 1, -1, 3, 6, 13])
  const point = transformPoint(product, box)

  expect(point).toStrictEqual({
    x: 2,
    y: 18,
  })
  const restored = transformPoint(invertMatrix(product), point)

  expect(restored.x).toBeCloseTo(-1)
  expect(restored.y).toBeCloseTo(2)
})

it('rejects singular and nonfinite inverses', () => {
  expect(() => invertMatrix([1, 2, 2, 4, 0, 0])).toThrow(RangeError)
  expect(() => invertMatrix([1, 0, 0, 1, Infinity, 0])).toThrow(RangeError)
})

it('bounds all corners after skew, reflection, rotation and collapse', () => {
  expect(transformRect([2, 1, -1, 3, 4, -2], box)).toStrictEqual({
    x: -3,
    y: 3,
    width: 11,
    height: 13,
  })
  expect(transformRect([0, 1, -1, 0, 0, 0], box)).toStrictEqual({
    x: -5,
    y: -1,
    width: 3,
    height: 4,
  })
  expect(transformRect([-1, 0, 0, 0, 0, 1], box)).toStrictEqual({
    x: -3,
    y: 1,
    width: 4,
    height: 0,
  })
})

it('encloses empty, single and unordered point sets', () => {
  expect(getBoundingRect([])).toBeUndefined()
  expect(getBoundingRect([box])).toStrictEqual({
    ...box,
    width: 0,
    height: 0,
  })
  expect(
    getBoundingRect([
      {
        x: 1,
        y: 5,
      },
      box,
      {
        x: 3,
        y: 4,
      },
    ]),
  ).toStrictEqual(box)
})

it('computes union bounds and symmetric positive intersections', () => {
  const other = {
    x: 1,
    y: 1,
    width: 3,
    height: 3,
  }

  expect(getUnionRect(box, other)).toStrictEqual({
    x: -1,
    y: 1,
    width: 5,
    height: 4,
  })
  expect(getIntersectionRect(box, other)).toStrictEqual({
    x: 1,
    y: 2,
    width: 2,
    height: 2,
  })
  expect(getIntersectionRect(other, box)).toStrictEqual(
    getIntersectionRect(box, other),
  )
  expect(intersectsRect(other, box)).toBe(true)
  expect(getIntersectionArea(box, other)).toBe(4)
})

it.each([
  {
    ...box,
    x: 3,
  },
  {
    ...box,
    y: 6,
  },
  {
    ...box,
    width: 0,
  },
])('requires positive area for %o', other => {
  expect(getIntersectionRect(box, other)).toBeUndefined()
  expect(intersectsRect(box, other)).toBe(false)
})
