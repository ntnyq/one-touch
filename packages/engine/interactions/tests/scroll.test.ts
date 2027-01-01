import { expect, it } from 'vitest'
import { createEdgeVelocity } from '../src/index.ts'

it('caps outside speed, avoids overlapping bands and supports zero speed', () => {
  const speed = createEdgeVelocity()

  expect([-1, 0, 30, 60, 100, 170, 200].map(x => speed(x, 200))).toStrictEqual([
    -800, -800, -200, 0, 0, 200, 800,
  ])
  expect(speed(10, 20)).toBe(0)
  expect(
    createEdgeVelocity({
      maxSpeed: 0,
    })(200, 200),
  ).toBe(0)
})
it.each([
  {
    threshold: 0,
  },
  {
    maxSpeed: -1,
  },
  {
    acceleration: Infinity,
  },
  {
    threshold: NaN,
  },
])('rejects invalid velocity options %o', options => {
  expect(() => createEdgeVelocity(options)).toThrow(RangeError)
})
