import { expect, it } from 'vitest'
import { createTransformMapper } from '../src/index.ts'

const sample = {
  scale: 4,
  rotation: 224,
  center: {
    x: 80,
    y: 40,
  },
}

it('maps cumulative scale and rotation around a copied origin across turns', () => {
  const origin = {
    x: 1,
    y: 2,
  }
  const snapAngles = [0, 90, -90]
  const map = createTransformMapper({
    scaleSensitivity: 0.5,
    rotationSensitivity: 2,
    snapTolerance: 2,
    snapAngles,
    origin,
  })

  origin.x = 9
  snapAngles.length = 0
  expect(map(sample)).toStrictEqual({
    scale: 2,
    rotation: 450,
    origin: {
      x: 1,
      y: 2,
    },
  })
  expect(
    map({
      ...sample,
      rotation: -224,
    }).rotation,
  ).toBe(-450)
  expect(
    map({
      ...sample,
      rotation: 223,
    }).rotation,
  ).toBe(446)
  expect(sample.center.x).toBe(80)
})

it('uses the current center and preserves raw values by default', () => {
  const map = createTransformMapper()

  expect(map(sample)).toStrictEqual({
    scale: 4,
    rotation: 224,
    origin: sample.center,
  })
  expect(map(sample).origin).not.toBe(sample.center)
  expect(
    createTransformMapper({
      scaleSensitivity: 0,
      rotationSensitivity: 0,
    })(sample),
  ).toStrictEqual({
    scale: 1,
    rotation: 0,
    origin: sample.center,
  })
})

it('snaps across zero with deterministic ties', () => {
  const map = createTransformMapper({
    snapAngles: [0, 10],
    snapTolerance: 5,
  })

  expect(
    map({
      ...sample,
      rotation: 359,
    }).rotation,
  ).toBe(360)
  expect(
    map({
      ...sample,
      rotation: 5,
    }).rotation,
  ).toBe(0)
})

it.each([
  {
    scaleSensitivity: -1,
  },
  {
    rotationSensitivity: NaN,
  },
  {
    snapAngles: [Infinity],
  },
  {
    snapTolerance: 181,
  },
  {
    origin: {
      x: 0,
      y: Infinity,
    },
  },
])('rejects invalid transform policy %o', options => {
  expect(() => createTransformMapper(options)).toThrow(RangeError)
})
