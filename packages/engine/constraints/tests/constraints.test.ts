import { expect, it } from 'vitest'
import {
  composeConstraints,
  restrictAxis,
  restrictBounds,
  restrictCircle,
  restrictCircumference,
  restrictLine,
  restrictPath,
  restrictPolygon,
  restrictSize,
  snapToGrid,
  snapToGuides,
  snapToAnchors,
  snapToAngles,
} from '../src/index.ts'

function point(x: number, y: number) {
  return {
    x,
    y,
  }
}

it('applies constraints left to right and accepts empty composition', () => {
  const apply = composeConstraints(
    restrictAxis('x', point(0, 3)),
    snapToGrid({
      x: 10,
    }),
    restrictBounds({
      x: 1,
      y: 2,
      width: 18,
      height: 8,
    }),
  )

  expect(apply(point(17, 8))).toStrictEqual(point(19, 3))
  expect(restrictAxis('y')(point(1, 2))).toStrictEqual(point(0, 2))
  expect(composeConstraints<number>()(3)).toBe(3)
})

it('projects onto an infinite oblique line through a custom origin', () => {
  const result = restrictLine(45, point(1, 0))(point(-3, 0))

  expect(result.x).toBeCloseTo(-1)
  expect(result.y).toBeCloseTo(-2)
})

it('distinguishes disks, circles and zero radii', () => {
  const center = point(1, 1)
  const disk = restrictCircle(center, 5)

  expect(disk(center)).toStrictEqual(center)
  expect(disk(point(7, 9))).toStrictEqual(point(4, 5))
  expect(restrictCircumference(center, 5)(center)).toStrictEqual(point(6, 1))
  expect(restrictCircumference(center, 0)(point(2, 4))).toStrictEqual(center)
})

it('closes concave polygons and projects onto the nearest edge', () => {
  const vertices = [
    point(0, 0),
    point(5, 0),
    point(5, 2),
    point(2, 2),
    point(2, 5),
    point(0, 5),
  ]
  const apply = restrictPolygon(vertices)

  vertices.length = 0
  expect(apply(point(1, 4))).toStrictEqual(point(1, 4))
  expect(apply(point(3, 4))).toStrictEqual(point(2, 4))
  expect(apply(point(-1, 3))).toStrictEqual(point(0, 3))
  expect(apply(point(2, 2))).toStrictEqual(point(2, 2))
})

it('projects onto open paths with repeated or singleton vertices', () => {
  const p = point(1, 2)
  const project = restrictPath([p, p, point(5, 2)])

  p.x = 4
  expect(project(point(2, 3))).toStrictEqual(point(2, 2))
  expect(restrictPath([p])(point(7, 8))).toStrictEqual(p)
})

it('snaps coordinates independently and keeps the first target on ties', () => {
  expect(
    snapToGrid({
      x: 0,
      y: 5,
    })(point(4, -6)),
  ).toStrictEqual(point(4, -5))
  const guides = snapToGuides(
    {
      x: [5, 3],
      y: [2],
    },
    1,
  )

  expect(guides(point(4, 4))).toStrictEqual(point(5, 4))
  const anchor = point(0, 0)
  const apply = snapToAnchors([anchor, point(6, 8)], 5)

  anchor.x = 3
  expect(apply(point(3, 4))).toStrictEqual(point(0, 0))
  expect(apply(point(12, 8))).toStrictEqual(point(12, 8))
})

it('preserves revolutions and respects exact angular tolerance', () => {
  const apply = snapToAngles([0, 90], 5)

  expect(apply(445)).toBe(450)
  expect(apply(-721)).toBe(-720)
  expect(apply(444)).toBe(444)
  expect(snapToAngles([0], 0)(1)).toBe(1)
})

it('intersects ratio and size limits before evaluating a drag', () => {
  const apply = restrictSize({
    minSize: {
      height: 3,
    },
    maxSize: {
      width: 10,
    },
    aspectRatio: 2,
  })

  expect(
    apply({
      width: 0,
      height: 10,
    }),
  ).toStrictEqual({
    width: 6,
    height: 3,
  })
  expect(
    apply({
      width: 11,
      height: 0,
    }),
  ).toStrictEqual({
    width: 10,
    height: 5,
  })
  expect(
    restrictSize()({
      width: -1,
      height: 9,
    }),
  ).toStrictEqual({
    width: 0,
    height: 9,
  })
})

it('rejects incompatible bounds, insufficient vertices and nonfinite samples', () => {
  expect(() =>
    restrictSize({
      minSize: {
        height: 5,
      },
      maxSize: {
        width: 9,
      },
      aspectRatio: 2,
    }),
  ).toThrow(RangeError)
  expect(() =>
    restrictSize({
      minSize: {
        width: 3,
      },
      maxSize: {
        width: 2,
      },
    }),
  ).toThrow(RangeError)
  expect(() => restrictPolygon([point(0, 0)])).toThrow(RangeError)
  expect(() => restrictPath([])).toThrow(RangeError)
  expect(() => snapToAnchors([], 1)).toThrow(RangeError)
  expect(() =>
    snapToGuides(
      {
        x: [NaN],
      },
      0,
    ),
  ).toThrow(RangeError)
  expect(() => restrictLine(Infinity)).toThrow(RangeError)
  expect(() => restrictAxis('x')(point(NaN, 0))).toThrow(RangeError)
  expect(() => snapToAngles([0], 181)).toThrow(RangeError)
})

it.each([-1, Infinity, NaN])('rejects invalid geometry %s', value => {
  expect(() =>
    snapToGrid({
      y: value,
    }),
  ).toThrow(RangeError)
  expect(() => restrictCircle(point(0, 0), value)).toThrow(RangeError)
  expect(() =>
    restrictSize({
      aspectRatio: value,
    }),
  ).toThrow(RangeError)
  expect(() =>
    restrictBounds({
      x: 0,
      y: 0,
      width: value,
      height: 0,
    }),
  ).toThrow(RangeError)
})
