import { expect, it } from 'vitest'
import { containsPoint, getIntersectionArea } from '../src/index.ts'

it('includes shared edges for pointers but excludes them from area', () => {
  const a = {
    x: -10,
    y: 5,
    width: 20,
    height: 10,
  }

  expect(
    containsPoint(a, {
      x: 10,
      y: 15,
    }),
  ).toBe(true)
  expect(
    containsPoint(a, {
      x: -11,
      y: 6,
    }),
  ).toBe(false)
  expect(
    getIntersectionArea(a, {
      ...a,
      x: 10,
    }),
  ).toBe(0)
  expect(
    getIntersectionArea(a, {
      ...a,
      x: 0,
      y: 10,
    }),
  ).toBe(50)
})
