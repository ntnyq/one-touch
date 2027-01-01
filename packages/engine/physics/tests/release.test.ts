import { expect, it } from 'vitest'
import {
  createBounce,
  createSnap,
  createFriction,
  createFollow,
} from '../src/index.ts'

const walls = {
  min: -5,
  max: 5,
}

it('respects target order, flick threshold, direction and projection', () => {
  const points = [100, 0, 200]
  const select = createSnap(points)

  points.length = 0
  expect(select(50, 0)).toBe(100)
  expect(select(1, 0.49)).toBe(0)
  expect(select(1, 0.5)).toBe(100)
  expect(select(1, 2)).toBe(200)
  expect(select(100, -0.5)).toBe(0)
  expect(select(201, 1)).toBe(200)
  expect(
    createSnap([0, 10], {
      projection: 0,
      threshold: 0,
    })(1, 0.01),
  ).toBe(10)
})
it('integrates dry friction up to the exact stopping time', () => {
  const sample = createFriction(10, -2, 0.5)

  expect(sample(2)).toStrictEqual({
    value: 7,
    velocity: -1,
    isDone: false,
  })
  expect(sample(4)).toStrictEqual({
    value: 6,
    velocity: 0,
    isDone: true,
  })
  expect(sample(100)).toStrictEqual(sample(4))
  expect(createFriction(1, 0, 1)(0).isDone).toBe(true)
})
it('follows changing targets independently of frame subdivision', () => {
  const step = createFollow(0, 50)

  step(20, 20)
  expect(step(20, 30)).toBeCloseTo(10)
  expect(step(-10, 0)).toBeCloseTo(10)
  expect(step(-10, 50)).toBeCloseTo(0)
})
it('samples collisions at exact wall times, out of order and after rest', () => {
  const sample = createBounce(0, 1, {
    ...walls,
    restSpeed: 0.125,
  })

  expect(sample(65)).toStrictEqual({
    value: 5,
    velocity: 0,
    isDone: true,
  })
  expect(sample(5)).toStrictEqual({
    value: 5,
    velocity: -0.5,
    isDone: false,
  })
  expect(sample(15).value).toBe(0)
  expect(sample(25)).toStrictEqual({
    value: -5,
    velocity: 0.25,
    isDone: false,
  })
  expect(sample(64).value).toBeCloseTo(4.75)
  expect(sample(1e9)).toStrictEqual(sample(65))
})
it('supports elastic, stationary, outward and absorbing releases', () => {
  expect(createBounce(-5, -1, walls)(0).velocity).toBe(0.5)
  expect(createBounce(0, 0, walls)(0).isDone).toBe(true)
  expect(
    createBounce(0, -1, {
      ...walls,
      restitution: 0,
    })(5),
  ).toStrictEqual({
    value: -5,
    velocity: 0,
    isDone: true,
  })
  expect(
    createBounce(0, -1, {
      ...walls,
      restitution: 1,
    })(1000005),
  ).toStrictEqual({
    value: -5,
    velocity: 1,
    isDone: false,
  })
})
it.each([
  () => createSnap([]),
  () => createSnap([NaN]),
  () =>
    createSnap([1], {
      projection: -1,
    }),
  () => createFollow(0, 0),
  () => createFollow(0, 1)(1, -1),
  () => createFriction(0, 1, Infinity),
  () => createBounce(6, 1, walls),
  () =>
    createBounce(0, 1, {
      ...walls,
      min: 5,
    }),
  () =>
    createBounce(0, 1, {
      ...walls,
      restitution: 1.1,
    }),
  () => createBounce(0, 1, walls)(NaN),
])('rejects invalid motion %#', run => {
  expect(run).toThrow(RangeError)
})

it.each([0.7, 0.9, 0.95, 0.99])(
  'stays at the first resting wall for restitution %s',
  restitution => {
    for (const impacts of [2, 3, 4, 5]) {
      const sample = createBounce(0, 1, {
        min: 0,
        max: 1,
        restitution,
        restSpeed: restitution ** impacts,
      })

      expect(sample(10000)).toStrictEqual({
        value: impacts % 2,
        velocity: 0,
        isDone: true,
      })
    }
  },
)
