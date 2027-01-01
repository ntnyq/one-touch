import { expect, test } from 'vitest'
import { fitTile } from './tile.ts'

test('keeps the original snap point and stops at the bottom edge', () => {
  expect(
    fitTile(
      {
        width: 354,
        height: 260,
      },
      {
        x: 96,
        y: 104,
      },
      1,
      0,
    ),
  ).toStrictEqual({
    x: 96,
    y: 84,
    scale: 1,
  })
})

test('bounds both axes after simultaneous scaling and rotation', () => {
  const tile = fitTile(
    {
      width: 354,
      height: 260,
    },
    {
      x: -96,
      y: 84,
    },
    1.8,
    Math.PI / 4,
  )
  const radius = 46 * 1.8 * Math.SQRT2

  expect(tile.x).toBeCloseTo(radius - 177)
  expect(tile.y).toBeCloseTo(130 - radius)
  expect(tile.scale).toBe(1.8)
})

test('fits a rotated tile into a shorter stage', () => {
  const tile = fitTile(
    {
      width: 320,
      height: 125,
    },
    {
      x: 20,
      y: -84,
    },
    1.8,
    Math.PI / 4,
  )

  expect(tile.x).toBe(20)
  expect(tile.y).toBeCloseTo(0)
  expect(tile.scale).toBeCloseTo(125 / (92 * Math.SQRT2))
})
