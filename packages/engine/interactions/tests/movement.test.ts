import { expect, it } from 'vitest'
import { createMove, createRotate } from '../src/index.ts'

const box = {
  x: 20,
  y: 30,
  width: 100,
  height: 80,
}
const bounds = {
  x: 5,
  y: 15,
  width: 250,
  height: 180,
}
const center = {
  x: 10,
  y: 10,
}
const right = {
  x: 11,
  y: 10,
}
const down = {
  x: 10,
  y: 11,
}

it('snaps position then clamps the whole rectangle using captured options', () => {
  const grid = {
    x: 10,
    y: 10,
  }
  const move = createMove({
    bounds: {
      ...bounds,
    },
    grid,
  })

  grid.x = 100
  expect(
    move(box, {
      x: 126,
      y: 83,
    }).rect,
  ).toStrictEqual({
    ...box,
    x: 150,
    y: 110,
  })
  expect(
    move(box, {
      x: -100,
      y: 200,
    }),
  ).toStrictEqual({
    initialRect: box,
    rect: {
      ...box,
      x: 5,
      y: 115,
    },
    deltaRect: {
      x: -15,
      y: 85,
      width: 0,
      height: 0,
    },
  })
  expect(
    createMove({
      grid: {
        y: 0,
      },
    })(box, {
      x: -25,
      y: 0.5,
    }).rect,
  ).toStrictEqual({
    ...box,
    x: -5,
    y: 30.5,
  })
})

it('rejects malformed fixed geometry and invalid drag samples', () => {
  expect(() =>
    createMove({
      grid: {
        x: -1,
      },
    }),
  ).toThrow(RangeError)
  expect(() =>
    createMove({
      bounds: {
        ...bounds,
        width: NaN,
      },
    }),
  ).toThrow(RangeError)
  expect(() =>
    createMove({
      bounds,
    })(bounds, right),
  ).not.toThrow()
  expect(() =>
    createMove({
      bounds,
    })(
      {
        ...box,
        x: 0,
      },
      right,
    ),
  ).toThrow(RangeError)
  expect(() =>
    createMove()(box, {
      x: 0,
      y: Infinity,
    }),
  ).toThrow(RangeError)
})

it('keeps full turns and sub-tolerance changes while snapping only the display', () => {
  const rotate = createRotate({
    center,
    snapAngles: [90],
  })
  const first = rotate(right, down, 356)

  expect(first).toStrictEqual({
    deltaRotation: 90,
    rawRotation: 446,
    rotation: 450,
  })
  expect(rotate(down, right, first.rawRotation).rotation).toBe(356)
  expect(rotate(right, down, 5).rotation).toBe(90)
  expect(rotate(right, down, 6).rotation).toBe(96)
  expect(
    createRotate({
      center,
      snapAngles: [90],
      snapTolerance: 0,
    })(right, down, 1).rotation,
  ).toBe(91)
})

it('crosses the angle seam and ignores undefined pivot directions', () => {
  const rotate = createRotate({
    center,
  })

  expect(
    rotate(
      {
        x: 9,
        y: 11,
      },
      {
        x: 9,
        y: 9,
      },
    ).deltaRotation,
  ).toBe(90)
  expect(rotate(center, right, 50).rotation).toBe(50)
  expect(rotate(down, center).deltaRotation).toBe(0)
  expect(() =>
    createRotate({
      center,
      snapTolerance: 181,
    }),
  ).toThrow(RangeError)
  expect(() =>
    createRotate({
      center: {
        x: NaN,
        y: 2,
      },
    }),
  ).toThrow(RangeError)
  expect(() =>
    rotate(right, {
      x: NaN,
      y: 2,
    }),
  ).toThrow(RangeError)
})
