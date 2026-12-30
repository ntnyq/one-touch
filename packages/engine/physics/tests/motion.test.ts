import { expect, it } from 'vitest'
import {
  clamp,
  rubberband,
  snap,
  createDecay,
  createSpring,
} from '../src/index.ts'

it('compresses overscroll symmetrically and preserves the interior', () => {
  expect(clamp(-1, 0, 10)).toBe(0)
  expect(clamp(15, 10, 10)).toBe(10)
  expect(rubberband(-20, 0, 100, 20)).toBe(-10)
  expect(rubberband(120, 0, 100, 20)).toBe(110)
  expect(rubberband(35, 0, 100, 20)).toBe(35)
  expect(rubberband(1000, 0, 100, 20)).toBeLessThan(120)
  expect(snap(5, [10, 0, 30])).toBe(10)
  expect(snap(-1, [10, 0, -5])).toBe(0)
})

it.each([-1, 1])(
  'integrates velocity %s to the exact stop independent of frame rate',
  v => {
    const sample = createDecay(10, v)

    expect(sample(0)).toStrictEqual({
      value: 10,
      velocity: v,
      isDone: false,
    })
    expect(sample(100).velocity).toBeCloseTo(v * Math.exp(-0.5))

    for (let t = 0; t < 1000; t += 16) {
      sample(t)
    }

    expect(sample(1000)).toStrictEqual({
      value: 10 + 198 * v,
      velocity: 0,
      isDone: true,
    })
    expect(sample(10000)).toStrictEqual(createDecay(10, v)(1000))
    expect(createDecay(4, v * 0.01)(0)).toStrictEqual({
      value: 4,
      velocity: 0,
      isDone: true,
    })
  },
)

it('returns to the exact boundary and preserves initial momentum', () => {
  const rebound = createSpring(110, 100, {
    velocity: 1,
  })

  expect(rebound(0).velocity).toBe(1)
  expect(rebound(10).value).toBeGreaterThan(110)
  expect(rebound(200).velocity).toBeLessThan(0)
  expect(rebound(1000)).toStrictEqual({
    value: 100,
    velocity: 0,
    isDone: true,
  })
  expect(rebound(100000)).toStrictEqual(rebound(1000))
  expect(createSpring(0, 0)(0).isDone).toBe(true)
  expect(
    createSpring(0, 0, {
      velocity: 1,
    })(0).isDone,
  ).toBe(false)
})

it('rejects invalid bounds, rates, samples and targets', () => {
  for (const run of [
    () => clamp(0, 5, 1),
    () => rubberband(0, 1, 2, 0),
    () => snap(0, []),
    () => snap(1, [NaN]),
    () =>
      createDecay(0, 1, {
        friction: 0,
      }),
    () =>
      createSpring(0, 1, {
        frequency: -1,
      }),
    () => createSpring(0, 1)(-1),
    () => createDecay(0, 1)(Infinity),
  ]) {
    expect(run).toThrow(RangeError)
  }
})

it('preserves a decay trajectory when changing pixel units with its stopping threshold', () => {
  const css = createDecay(4, 1, {
    restSpeed: 0.01,
  })
  const backing = createDecay(8, 2, {
    restSpeed: 0.02,
  })

  for (const t of [0, 8, 33, 960, 2000]) {
    expect(backing(t).value).toBeCloseTo(css(t).value * 2)
    expect(backing(t).isDone).toBe(css(t).isDone)
  }
})
