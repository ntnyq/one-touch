import { it, expect } from 'vitest'
import { createTween, createSpring2D, createSpring } from '../src/index.ts'

it('samples a descending tween independently of frame order', () => {
  const tween = createTween(20, 0, {
    duration: 100,
  })
  const done = {
    value: 0,
    velocity: 0,
    isDone: true,
  }

  expect(tween(120)).toStrictEqual(done)
  expect(tween(100)).toStrictEqual(done)
  expect(tween(25)).toStrictEqual({
    value: 15,
    velocity: -0.2,
    isDone: false,
  })
  expect(tween(0).value).toBe(20)
  expect(
    createTween(20, 0, {
      duration: 0,
    })(0),
  ).toStrictEqual(done)
})

it('estimates eased velocity without sampling outside the domain', () => {
  const tween = createTween(0, 100, {
    duration: 200,
    easing(t) {
      expect(t).toBeGreaterThanOrEqual(0)
      expect(t).toBeLessThanOrEqual(1)

      return t * t
    },
  })

  expect(tween(0).velocity).toBeCloseTo(0, 4)
  expect(tween(50).value).toBe(6.25)
  expect(tween(50).velocity).toBeCloseTo(0.25)
  expect(tween(199.9999).velocity).toBeCloseTo(1)
  expect(tween(200).velocity).toBe(0)
})

it('combines scalar springs and waits for both axes', () => {
  const spring = createSpring2D(
    {
      x: 2,
      y: 3,
    },
    {
      x: 2,
      y: 9,
    },
    {
      velocity: {
        x: 0,
        y: -1,
      },
    },
  )
  const y = createSpring(3, 9, {
    velocity: -1,
  })

  expect(spring(0).velocity.y).toBeCloseTo(-1)
  expect(spring(20)).toStrictEqual({
    value: {
      x: 2,
      y: y(20).value,
    },
    velocity: {
      x: 0,
      y: y(20).velocity,
    },
    isDone: false,
  })
  expect(spring(2000)).toStrictEqual({
    value: {
      x: 2,
      y: 9,
    },
    velocity: {
      x: 0,
      y: 0,
    },
    isDone: true,
  })
})

it('validates fixed parameters and each sample time', () => {
  const origin = {
    x: 0,
    y: 0,
  }

  expect(() =>
    createSpring2D(origin, origin, {
      frequency: 0,
    }),
  ).toThrow(RangeError)
  expect(() => createSpring2D(origin, origin)(-1)).toThrow(RangeError)
  expect(() =>
    createTween(0, 1, {
      duration: -1,
    }),
  ).toThrow(RangeError)
  expect(() =>
    createTween(0, 1, {
      duration: Infinity,
    }),
  ).toThrow(RangeError)
  expect(() =>
    createTween(0, 1, {
      duration: 1,
    })(NaN),
  ).toThrow(RangeError)
  expect(() =>
    createTween(0, 1, {
      duration: 1,
      easing: () => Infinity,
    })(0.5),
  ).toThrow(RangeError)
})
