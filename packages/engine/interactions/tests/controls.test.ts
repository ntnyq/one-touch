import { expect, it } from 'vitest'
import {
  createGroupTransform,
  createLasso,
  createJoystick,
  createRange,
  createPathDrag,
  createReorder,
  createAutoScroll,
} from '../src/index.ts'

const origin = {
  x: 0,
  y: 0,
}
const a = {
  ...origin,
  width: 2,
  height: 2,
}
const b = {
  ...a,
  x: 4,
  y: 4,
}

it('selects centers on a lasso boundary in input order', () => {
  const points = [
    origin,
    {
      x: 2,
      y: 0,
    },
    {
      x: 0,
      y: 2,
    },
  ]
  const select = createLasso(points)

  points.length = 0
  expect(select([b, a])).toStrictEqual([a])
  expect(select([a])[0]).toBe(a)
  expect(createLasso([])([a])).toStrictEqual([])
})
it('rotates and scales the original layout around a shared nonzero pivot', () => {
  const group = createGroupTransform([a, b], {
    x: 1,
    y: 1,
  })
  const result = group(
    {
      x: 10,
      y: 10,
    },
    2,
    90,
  )

  expect(result.rects[0]?.x).toBeCloseTo(8)
  expect(result.rects[1]?.x).toBeCloseTo(0)
  expect(result.rects[1]?.y).toBeCloseTo(16)
  expect(group(origin, 1, 0).rects[0]).toStrictEqual({
    ...a,
    x: -1,
    y: -1,
  })
  expect(() => group(origin, 0, 1)).toThrow(RangeError)
})
it('swaps grid cells without inserting or mutating, ignoring gaps', () => {
  const grid = [
    a,
    {
      ...a,
      x: 4,
    },
    b,
  ]
  const reorder = createReorder()

  expect(reorder(grid, 0, b).items).toStrictEqual([b, grid[1], a])
  expect(
    reorder(grid, 0, {
      x: 3,
      y: 3,
    }).items,
  ).toStrictEqual(grid)
  expect(grid[0]).toBe(a)
  expect(() => reorder(grid, -1, b)).toThrow(RangeError)
})
it('projects a grabbed handle and clamps to path endpoints', () => {
  const drag = createPathDrag([
    origin,
    {
      x: 4,
      y: 0,
    },
    b,
  ])

  expect(
    drag(
      {
        x: 4,
        y: 1,
      },
      {
        x: 2,
        y: 1,
      },
    ),
  ).toStrictEqual({
    x: 2,
    y: 0,
  })
  expect(
    drag({
      x: 10,
      y: 20,
    }),
  ).toStrictEqual({
    x: 4,
    y: 4,
  })
  expect(() => createPathDrag([])).toThrow(RangeError)
})
it('rescales the active annulus and saturates diagonal vectors', () => {
  const stick = createJoystick({
    radius: 10,
    deadZone: 2,
  })

  expect(
    stick(origin, {
      x: 2,
      y: 0,
    }).strength,
  ).toBe(0)
  expect(
    stick(origin, {
      x: 0,
      y: -6,
    }),
  ).toStrictEqual({
    strength: 0.5,
    angle: -90,
    vector: {
      x: 0,
      y: -0.5,
    },
  })
  expect(
    stick(origin, {
      x: 30,
      y: 40,
    }).vector,
  ).toStrictEqual({
    x: 0.6,
    y: 0.8,
  })
  expect(() =>
    createJoystick({
      radius: 2,
      deadZone: 2,
    }),
  ).toThrow(RangeError)
})
it('snaps from the minimum and keeps both thumbs ordered', () => {
  const move = createRange({
    min: 1,
    max: 11,
    step: 3,
  })

  expect(move(1, 0.5)).toBe(7)
  expect(move(1, 1)).toBe(11)
  expect(move([4, 7], 2, 0)).toStrictEqual([7, 7])
  expect(move([4, 7], -1, 1)).toStrictEqual([4, 4])
  expect(() => move([7, 4], 0, 1)).toThrow(RangeError)
  expect(() =>
    createRange({
      min: 2,
      max: 1,
    }),
  ).toThrow(RangeError)
  expect(
    createRange({
      min: 1,
      max: 5,
    })(1, 0.125),
  ).toBe(1.5)
})
it('integrates both axes with frame duration and stops on release', () => {
  const frame = {
    x: 40,
    y: 50,
    width: 200,
    height: 200,
  }
  const scroll = createAutoScroll()

  expect(
    scroll(
      frame,
      {
        x: 70,
        y: 250,
      },
      20,
    ),
  ).toStrictEqual({
    x: -4,
    y: 16,
  })
  expect(scroll(frame, null, 20)).toStrictEqual(origin)
  expect(
    scroll(
      frame,
      {
        x: 140,
        y: 150,
      },
      20,
    ),
  ).toStrictEqual(origin)
  expect(() => scroll(frame, a, -1)).toThrow(RangeError)
})
