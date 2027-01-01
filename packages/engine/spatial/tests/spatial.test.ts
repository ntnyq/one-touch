import { it, expect, vi } from 'vitest'
import { createSpatialIndex } from '../src/index.ts'

const box = {
  x: -10,
  y: -10,
  width: 20,
  height: 20,
}
const origin = {
  x: 0,
  y: 0,
}

it('includes point edges but requires area for rectangle overlap', () => {
  const index = createSpatialIndex(10)

  index.insert('a', box)
  index.insert('b', {
    ...box,
    x: 10,
  })
  expect(
    index.queryPoint({
      x: 10,
      y: 10,
    }),
  ).toStrictEqual(['a', 'b'])
  expect(index.queryRect(box)).toStrictEqual(['a'])
  expect(
    index.queryRect({
      ...box,
      width: 0,
    }),
  ).toStrictEqual([])
})
it('keeps insertion order across cell changes and copies bounds', () => {
  const index = createSpatialIndex<number>(2)
  const source = {
    ...box,
    x: 300,
  }

  index.insert(1, source)
  source.x = 0
  index.insert(2, box)
  expect(index.queryPoint(origin)).toStrictEqual([2])
  index.update(1, box)
  expect(index.queryRect(box)).toStrictEqual([1, 2])
  expect(
    index.queryPoint({
      x: 301,
      y: 0,
    }),
  ).toStrictEqual([])
  expect(index.nearest(origin, 0)).toBe(1)
  expect(index.size).toBe(2)
})
it('handles huge bounds and unsafe cell indices without iterating the grid', () => {
  const index = createSpatialIndex(1)
  const huge = {
    ...box,
    width: 1e20,
  }

  index.insert('big', huge)
  index.insert('dot', {
    ...box,
    x: 1e18,
    width: 0,
  })
  expect(
    index.queryPoint({
      x: 1e18,
      y: 0,
    }),
  ).toStrictEqual(['big', 'dot'])
  expect(index.queryRect(huge)).toStrictEqual(['big'])
  index.update('big', box)
  expect(
    index.queryPoint({
      x: 100,
      y: 0,
    }),
  ).toStrictEqual([])
  expect(index.remove('dot')).toBe(true)
  expect(index.remove('dot')).toBe(false)
  index.clear()
  expect(index.queryPoint(origin)).toStrictEqual([])
  expect(index.nearest(origin)).toBeUndefined()
})
it('measures distance from corners and includes the search limit', () => {
  const index = createSpatialIndex()

  index.insert('a', box)
  const point = {
    x: 13,
    y: 14,
  }

  expect(index.nearest(point, 4)).toBeUndefined()
  expect(index.nearest(point, 5)).toBe('a')
})
it('rejects invalid edits atomically', () => {
  const index = createSpatialIndex()

  index.insert('a', box)
  expect(() => index.insert('a', box)).toThrow('Duplicate spatial identifier')
  expect(() => index.update('b', box)).toThrow('Unknown spatial identifier')
  expect(() =>
    index.update('a', {
      ...box,
      width: -1,
    }),
  ).toThrow(RangeError)
  expect(index.queryPoint(origin)).toStrictEqual(['a'])
  expect(() =>
    index.queryPoint({
      x: Infinity,
      y: 0,
    }),
  ).toThrow(RangeError)
  expect(() => index.nearest(origin, -1)).toThrow(RangeError)
})
it.each([0, -1, Infinity, NaN])('rejects grid spacing %s', size => {
  expect(() => createSpatialIndex(size)).toThrow(RangeError)
})

it.each([5, Infinity])(
  'skips distant rows and columns and measures each candidate once with radius %s',
  radius => {
    const index = createSpatialIndex(1)

    index.insert('near', {
      x: -2,
      y: 3,
      width: 4,
      height: 2,
    })

    for (let i = 100; i < 200; i++) {
      index.insert(`row${i}`, {
        ...box,
        y: i,
      })
      index.insert(`column${i}`, {
        ...box,
        x: i,
      })
    }

    const distance = vi.spyOn(Math, 'hypot')

    try {
      const result = index.nearest(origin, radius)

      expect(distance).toHaveBeenCalledTimes(1)
      expect(result).toBe('near')
    } finally {
      distance.mockRestore()
    }
  },
)

it('crosses empty cells and resolves equal distances by original rank', () => {
  const index = createSpatialIndex(1)
  const dot = {
    ...origin,
    width: 0,
    height: 0,
  }
  const gap = 1e12

  index.insert('first', {
    ...dot,
    x: gap,
  })
  index.insert('second', {
    ...dot,
    y: -gap,
  })
  expect(index.nearest(origin)).toBe('first')
  expect(index.nearest(origin, gap - 1)).toBeUndefined()
  index.update('first', {
    ...dot,
    x: -gap,
  })
  expect(index.nearest(origin, gap)).toBe('first')
  index.remove('first')
  expect(index.nearest(origin)).toBe('second')
  index.clear()
  index.insert('new', dot)
  expect(index.nearest(origin, 0)).toBe('new')
})

it('compares unbucketed objects with grid candidates across updates', () => {
  const index = createSpatialIndex(1)
  const huge = {
    ...box,
    x: 2,
    width: 1e20,
  }

  index.insert('a', huge)
  index.insert('b', {
    ...box,
    x: 1,
  })
  expect(index.nearest(origin)).toBe('b')
  index.update('b', {
    ...box,
    x: 2,
  })
  expect(index.nearest(origin, 2)).toBe('a')
  index.update('a', {
    ...box,
    x: 20,
  })
  expect(index.nearest(origin)).toBe('b')
  const far = {
    x: 1e18,
    y: 0,
  }

  index.update('a', {
    ...box,
    ...far,
  })
  expect(index.nearest(far, 0)).toBe('a')
  index.remove('a')
  expect(index.nearest(far)).toBe('b')
})

it('matches an exhaustive search across fractional cells and negative coordinates', () => {
  const index = createSpatialIndex<number>(0.1)
  const rects = Array.from(
    {
      length: 60,
    },
    (_, i) => ({
      x: (((i * 37) % 83) - 40) / 10,
      y: (((i * 13) % 67) - 30) / 10,
      width: (i % 5) / 10,
      height: (i % 7) / 10,
    }),
  )

  rects.forEach((rect, i) => index.insert(i, rect))

  for (let i = 0; i < 100; i++) {
    const point = {
      x: (i - 50) / 10,
      y: (((i * 17) % 91) - 45) / 10,
    }
    const distances = rects.map(({ x, y, width, height }) =>
      Math.hypot(
        point.x - Math.max(x, Math.min(point.x, x + width)),
        point.y - Math.max(y, Math.min(point.y, y + height)),
      ),
    )
    const min = Math.min(...distances)
    const expected = distances.indexOf(min)

    expect(index.nearest(point)).toBe(expected)
    expect(index.nearest(point, min)).toBe(expected)
  }
})

it('validates nearest inputs even when empty', () => {
  const index = createSpatialIndex()

  expect(() => index.nearest(origin, NaN)).toThrow(RangeError)
  expect(() =>
    index.nearest({
      ...origin,
      x: Infinity,
    }),
  ).toThrow(RangeError)
})
