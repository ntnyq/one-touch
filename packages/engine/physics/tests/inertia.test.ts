import { expect, it } from 'vitest'
import { createDecay, createInertia, getDecayTarget } from '../src/index.ts'

it.each([1, -1, 0, 0.1, -0.1])(
  'predicts the sampled decay endpoint at velocity %s',
  velocity => {
    const options = {
      friction: 0.01,
      restSpeed: 0.1,
    }
    const end = getDecayTarget(20, velocity, options)

    expect(end).toBeCloseTo(
      20 + Math.sign(velocity) * Math.max(0, Math.abs(velocity) - 0.1) * 100,
    )
    const free = createDecay(20, velocity, options)
    const motion = createInertia(20, velocity, options)

    expect(motion(10000)).toStrictEqual({
      value: end,
      velocity: 0,
      isDone: true,
    })
    expect(motion(10)).toStrictEqual(free(10))
  },
)

it('supports one-sided bounds, asymmetric limits and overscroll recovery', () => {
  expect(
    createInertia(20, -1, {
      min: 5,
    })(2000).value,
  ).toBe(5)
  expect(
    createInertia(20, 1, {
      max: 75,
    })(2000).value,
  ).toBe(75)
  const sample = createInertia(100, -1, {
    min: 5,
    max: 75,
    snapPoints: [10],
  })

  expect(sample(0).value).toBe(100)
  expect(sample(2000)).toStrictEqual({
    value: 75,
    velocity: 0,
    isDone: true,
  })
  expect(
    createInertia(10, 1, {
      min: 10,
      max: 10,
    })(0).isDone,
  ).toBe(true)
})

it('snaps the projection before clamping and resolves ties in input order', () => {
  expect(
    createInertia(120, 1.2, {
      min: 0,
      max: 600,
      snapPoints: [0, 200, 400, 600],
    })(2000).value,
  ).toBe(400)
  expect(
    createInertia(10, 0, {
      snapPoints: [20, 0],
    })(2000).value,
  ).toBe(20)
  expect(
    createInertia(0, 1, {
      max: 100,
      snapPoints: [60, 200],
    })(2000).value,
  ).toBe(100)
})

it('validates configuration before sampling and rejects invalid clocks', () => {
  expect(() =>
    getDecayTarget(0, 1, {
      friction: 0,
    }),
  ).toThrow(RangeError)
  expect(() =>
    createInertia(0, 1, {
      max: 1,
      min: 2,
    }),
  ).toThrow(RangeError)
  expect(() =>
    createInertia(0, 1, {
      snapPoints: [],
    }),
  ).toThrow(RangeError)
  expect(() =>
    createInertia(0, 1, {
      snapPoints: [NaN],
    }),
  ).toThrow(RangeError)
  expect(() => createInertia(0, 1)(-1)).toThrow(RangeError)
})
