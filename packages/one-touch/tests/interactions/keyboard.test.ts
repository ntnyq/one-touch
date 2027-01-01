import {
  createKeyboardDrag,
  createReducedMotion,
} from 'one-touch/accessibility'
import { createLasso, createRange } from 'one-touch/interactions'
import { containsCirclePoint } from 'one-touch/math'
import { createSnap } from 'one-touch/physics'
import { expect, it } from 'vitest'

it('selects, moves and snaps through the published subpaths', () => {
  const box = {
    x: 0,
    y: 0,
    width: 4,
    height: 4,
  }
  const select = createLasso([
    box,
    {
      x: 6,
      y: 0,
    },
    {
      x: 0,
      y: 6,
    },
  ])

  expect(select([box])).toStrictEqual([box])
  const edit = createKeyboardDrag(4)

  edit.handle(' ', box)
  edit.handle('ArrowRight', box)
  const result = edit.handle('Enter', box)!

  expect(containsCirclePoint(box, 4, result.value)).toBe(true)
  expect(createSnap([0, 5])(result.value.x, 0)).toBe(5)
  expect(createReducedMotion(() => true)(100)).toBe(0)
  expect(
    createRange({
      min: 0,
      max: 10,
    })([1, 9], 0.4, 0),
  ).toStrictEqual([4, 9])
})
