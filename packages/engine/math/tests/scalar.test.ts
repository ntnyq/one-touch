import { expect, it } from 'vitest'
import {
  lerp,
  inverseLerp,
  mapRange,
  getAngleDelta,
  normalizeAngle,
} from '../src/index.ts'

it('preserves directed ranges and extrapolates beyond endpoints', () => {
  expect(lerp(5, 1, 0.25)).toBe(4)
  expect(inverseLerp(5, 1, 4)).toBe(0.25)
  expect(mapRange(6, 5, 1, 0, 100)).toBe(-25)
  expect(mapRange(2, 0, 1, 10, 0)).toBe(-10)
  expect(inverseLerp(1, 1, 5)).toBe(0)
  expect(mapRange(2, 1, 1, 3, 4)).toBe(3)
})

it('wraps both ways and chooses negative half turns', () => {
  expect(normalizeAngle(-720)).toBe(0)
  expect(normalizeAngle(-541)).toBe(179)
  expect(normalizeAngle(540)).toBe(-180)
  expect(getAngleDelta(179, -179)).toBe(2)
  expect(getAngleDelta(-179, 179)).toBe(-2)
  expect(getAngleDelta(90, -90)).toBe(-180)
})
