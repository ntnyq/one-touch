import { it, expect } from 'vitest'
import { createScroll, scrollBy, createScrollInertia } from '../src/index.ts'

const inner = createScroll(30, 20, 5)
const outer = createScroll(500, 100, 20)

it('clamps to the available range', () => {
  expect(createScroll(1, 10, 9)).toStrictEqual({
    max: 0,
    offset: 0,
  })
  expect(createScroll(10, 1, 10).offset).toBe(9)
  expect(createScroll(10, 1, -1).offset).toBe(0)
})
it('passes signed remainder through multiple edges without mutation', () => {
  const states = [inner, createScroll(0, 0), outer]
  const result = scrollBy(states, 12)

  expect(result.states.map(s => s.offset)).toStrictEqual([10, 0, 27])
  expect(result.activeIndex).toBe(2)
  expect(scrollBy(states, -30)).toMatchObject({
    remaining: -5,
    activeIndex: -1,
  })
  expect(inner.offset).toBe(5)
  expect(outer.offset).toBe(20)
})
it('transfers at exact contact and starts inside again on reversal', () => {
  const result = scrollBy([inner, outer], 5)

  expect(result.activeIndex).toBe(1)
  expect(result.remaining).toBe(0)
  expect(scrollBy(result.states, -1).activeIndex).toBe(0)
  expect(scrollBy([], 10).remaining).toBe(10)
})
it('samples a continuous decay across boundaries even when frames are skipped', () => {
  const states = [inner, outer]
  const sample = createScrollInertia(states, 1)

  states.length = 0
  expect(sample(0).activeIndex).toBe(0)
  expect(sample(2000).states.map(s => s.offset)).toStrictEqual([10, 213])
  const frame = sample(20)

  expect(frame.activeIndex).toBe(1)
  expect(frame.velocity).toBeCloseTo(Math.exp(-0.1))
  expect(frame.states[1]?.offset).toBeCloseTo(15 + 200 * (1 - Math.exp(-0.1)))
  expect(sample(20)).toStrictEqual(frame)
})
it('stops when travel runs out, even with residual speed', () => {
  expect(createScrollInertia([inner, outer], -1)(100)).toMatchObject({
    velocity: 0,
    isDone: true,
    activeIndex: -1,
  })
  expect(createScrollInertia([], 1)(0).isDone).toBe(true)
  expect(createScrollInertia([inner], 0)(0).isDone).toBe(true)
})
it('honors custom decay settings', () => {
  expect(
    createScrollInertia([outer], 1, {
      friction: 0.01,
      restSpeed: 0.5,
    })(1000).states[0]?.offset,
  ).toBeCloseTo(70)
})
it('rejects invalid states, times and motion settings', () => {
  expect(() => createScroll(-1, 0)).toThrow(RangeError)
  expect(() => createScroll(1, Infinity)).toThrow(RangeError)
  expect(() =>
    scrollBy(
      [
        {
          max: 1,
          offset: 2,
        },
      ],
      1,
    ),
  ).toThrow(RangeError)
  expect(() => scrollBy([], NaN)).toThrow(RangeError)
  expect(() =>
    createScrollInertia([], 1, {
      friction: 0,
    }),
  ).toThrow(RangeError)
  expect(() => createScrollInertia([], 1)(-1)).toThrow(RangeError)
})
