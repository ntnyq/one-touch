import { expect, it } from 'vitest'
import {
  createSelection,
  createAlignment,
  createSortable,
} from '../src/index.ts'

const box = {
  x: 0,
  y: 0,
  width: 10,
  height: 10,
  id: 'first',
}
const next = {
  ...box,
  x: 10,
  y: 10,
  id: 'next',
}
const last = {
  ...box,
  x: 20,
  y: 20,
  id: 'last',
}
const items = Object.freeze([box, next, last])

it('normalizes reverse drags and excludes edge contact', () => {
  const result = createSelection()(
    last,
    {
      x: 5,
      y: 5,
    },
    items,
  )

  expect(result.rect).toStrictEqual({
    x: 5,
    y: 5,
    width: 15,
    height: 15,
  })
  expect(result.selected).toStrictEqual([box, next])
  expect(result.selected[0]).toBe(box)
  expect(
    createSelection({
      contain: true,
    })(next, last, items).selected,
  ).toStrictEqual([next])
  expect(createSelection()(box, box, items).selected).toStrictEqual([])
})

it('snaps the nearest edge or center on each axis independently', () => {
  const align = createAlignment({
    tolerance: 2,
  })
  const result = align(box, [
    {
      ...box,
      x: 12,
      y: 100,
    },
    {
      ...box,
      x: 100,
      y: 6,
    },
  ])

  expect(result.delta).toStrictEqual({
    x: 2,
    y: 1,
  })
  expect(result.guides).toStrictEqual({
    x: 12,
    y: 6,
  })
  expect(result.rect).toMatchObject({
    x: 2,
    y: 1,
    width: 10,
    height: 10,
  })
  expect(align(box, []).guides).toStrictEqual({
    x: undefined,
    y: undefined,
  })
})

it('breaks ties by target order and honors zero tolerance', () => {
  const left = {
    ...box,
    x: -12,
  }
  const right = {
    ...box,
    x: 12,
  }

  expect(createAlignment()(box, [left, right]).delta.x).toBe(-2)
  expect(createAlignment()(box, [right, left]).delta.x).toBe(2)
  expect(
    createAlignment({
      tolerance: 0,
    })(box, [right]).guides,
  ).toStrictEqual({
    x: undefined,
    y: 0,
  })
})

it('uses remaining item centers and keeps the original layout intact', () => {
  const sort = createSortable()

  expect(
    sort(items, 0, {
      x: 100,
      y: 14,
    }).toIndex,
  ).toBe(0)
  expect(
    sort(items, 0, {
      x: 0,
      y: 15,
    }).items,
  ).toStrictEqual([next, box, last])
  expect(sort(items, 2, box).items).toStrictEqual([last, box, next])
  expect(
    createSortable({
      horizontal: true,
    })(items, 0, {
      x: 25,
      y: 0,
    }).items,
  ).toStrictEqual([next, last, box])
  expect(items[0]).toBe(box)
})

it('rejects invalid rectangles, coordinates and indices', () => {
  expect(() =>
    createSelection()(box, next, [
      {
        ...box,
        width: -1,
      },
    ]),
  ).toThrow(RangeError)
  expect(() =>
    createAlignment({
      tolerance: -1,
    }),
  ).toThrow(RangeError)
  expect(() =>
    createAlignment({
      tolerance: NaN,
    }),
  ).toThrow(RangeError)
  expect(() =>
    createSortable()(items, 0, {
      x: Infinity,
      y: 0,
    }),
  ).toThrow(RangeError)
  expect(() => createSortable()(items, 0.5, box)).toThrow(RangeError)
  expect(() => createSortable()([], 0, box)).toThrow(RangeError)
})
