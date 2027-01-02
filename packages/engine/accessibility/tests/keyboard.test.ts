import { expect, it, vi } from 'vitest'
import {
  createKeyboardDrag,
  createKeyboardResize,
  createKeyboardSort,
  createKeyboardNavigation,
  createFocusManager,
  createReducedMotion,
  createAnnouncer,
} from '../src/index.ts'

const rect = {
  x: 5,
  y: 5,
  width: 10,
  height: 10,
}

it('captures a drag, accumulates small presses and cancels on blur', () => {
  const edit = createKeyboardDrag(2, {
    grid: {
      x: 5,
    },
  })

  expect(edit.handle('ArrowLeft', rect)).toBeUndefined()
  expect(edit.handle(' ', rect)?.phase).toBe('start')
  expect(edit.handle(' ', rect, true)).toBeUndefined()
  expect(edit.handle('Tab', rect)).toBeUndefined()
  expect(edit.handle('ArrowLeft', rect)?.value.x).toBe(5)
  expect(edit.handle('ArrowLeft', rect, true)?.value.x).toBe(0)
  expect(edit.cancel()).toStrictEqual({
    phase: 'cancel',
    initial: rect,
    value: rect,
  })
  expect(edit.cancel()).toBeUndefined()
  edit.handle('Enter', rect)
  expect(edit.handle('ArrowUp', rect)?.value.y).toBe(3)
  expect(edit.handle('Enter', rect)?.phase).toBe('commit')
})
it('uses pointer size limits and rolls back on Escape', () => {
  const edit = createKeyboardResize(8, {
    edges: {
      left: true,
    },
    minSize: {
      width: 6,
    },
  })

  edit.handle(' ', rect)
  expect(edit.handle('ArrowRight', rect)?.value).toStrictEqual({
    ...rect,
    x: 9,
    width: 6,
  })
  expect(edit.handle('Escape', rect)?.value).toStrictEqual(rect)
  expect(edit.handle('Enter', rect, true)).toBeUndefined()
})
it('commits the original and final sort positions once', () => {
  const sort = createKeyboardSort(5, 2)

  sort.handle(' ', 1)
  expect(sort.handle('ArrowDown', 1)?.value).toBe(3)
  expect(sort.handle('ArrowDown', 3)?.value).toBe(3)
  expect(sort.handle('End', 3)?.value).toBe(4)
  expect(sort.handle('Enter', 4)).toStrictEqual({
    initial: 1,
    value: 4,
    phase: 'commit',
  })
  expect(sort.cancel()).toBeUndefined()
  expect(() => sort.handle(' ', 5)).toThrow(RangeError)
})
it('skips disabled cells along the requested axis without wrapping', () => {
  const next = createKeyboardNavigation(8, 3, [0, 4, 7])

  expect(next(3, 'ArrowRight')).toBe(5)
  expect(next(5, 'ArrowRight')).toBe(5)
  expect(next(1, 'ArrowDown')).toBe(1)
  expect(next(6, 'ArrowUp')).toBe(3)
  expect(next(5, 'Home')).toBe(1)
  expect(next(1, 'End')).toBe(6)
  expect(next(2, 'Tab')).toBeUndefined()
})
it('maintains one tab stop, accepts pointer focus and restores state if focus fails', () => {
  const focus = vi.fn<(index: number) => void>()
  const group = createFocusManager(4, 2, focus, [0])

  expect(group.index).toBe(1)
  expect(group.tabIndex(1)).toBe(0)
  expect(group.sync(0)).toBe(false)
  expect(group.sync(2)).toBe(true)
  expect(group.handle('ArrowRight')).toBe(true)
  expect(focus).toHaveBeenCalledWith(3)
  expect(group.tabIndex(1)).toBe(-1)
  focus.mockImplementationOnce(() => {
    throw new Error('removed')
  })
  expect(() => group.handle('Home')).toThrow('removed')
  expect(group.index).toBe(3)
  expect(group.handle('Tab')).toBe(false)
})
it('leaves empty and disabled groups out of tab order', () => {
  for (const group of [
    createFocusManager(0, 1, vi.fn()),
    createFocusManager(1, 1, vi.fn(), [0]),
  ]) {
    expect(group.index).toBe(-1)
    expect(group.handle('Home')).toBe(false)
    expect(group.tabIndex(0)).toBe(-1)
  }
})
it('deduplicates announcements and reads motion preferences live', () => {
  const publish = vi.fn<(message: string) => void>()
  const announce = createAnnouncer(publish)

  expect(announce('Moved')).toBe(true)
  expect(announce('Moved')).toBe(false)
  announce('')
  expect(announce('Moved')).toBe(true)
  expect(publish).toHaveBeenCalledTimes(3)
  let reduce = false
  const duration = createReducedMotion(() => reduce)

  expect(duration(120)).toBe(120)
  reduce = true
  expect(duration(120)).toBe(0)
  expect(() => duration(-1)).toThrow(RangeError)
})
it('rejects invalid steps and grids during setup', () => {
  expect(() => createKeyboardDrag(0)).toThrow(RangeError)
  expect(() => createKeyboardSort(2, 0)).toThrow(RangeError)
  expect(() => createKeyboardNavigation(1, 1, [1])).toThrow(RangeError)
})

it('reverses a constrained keyboard drag without consuming extra key presses', () => {
  const edit = createKeyboardDrag(5, {
    bounds: {
      x: 0,
      y: 0,
      width: 30,
      height: 30,
    },
  })

  edit.handle(' ', rect)

  for (let i = 0; i < 3; i++) {
    expect(edit.handle('ArrowLeft', rect)?.value.x).toBe(0)
  }

  expect(edit.handle('ArrowRight', rect)?.value.x).toBe(5)
})

it('reverses resize at either size limit and retains sub-grid movement', () => {
  const edit = createKeyboardResize(2, {
    edges: {
      left: true,
    },
    minSize: {
      width: 5,
    },
    maxSize: {
      width: 15,
    },
    grid: {
      x: 5,
    },
  })

  edit.handle('Enter', rect)

  for (const [key, reverse, limit] of [
    ['ArrowRight', 'ArrowLeft', 5],
    ['ArrowLeft', 'ArrowRight', 15],
  ] as const) {
    for (let i = 0; i < 6; i++) {
      edit.handle(key, rect)
    }

    expect(edit.handle(reverse, rect)?.value.width).toBe(limit)
    expect(edit.handle(reverse, rect)?.value.width).toBe(10)
  }
})

it('reaches off-grid limits and reverses without replaying excess movement', () => {
  const edit = createKeyboardDrag(1, {
    bounds: {
      x: 0,
      y: 0,
      width: 22,
      height: 22,
    },
    grid: {
      x: 10,
      y: 10,
    },
  })

  edit.handle('Enter', rect)

  for (let i = 0; i < 20; i++) {
    edit.handle('ArrowDown', rect)
  }

  expect(edit.handle('ArrowDown', rect)?.value.y).toBe(12)
  expect(edit.handle('ArrowUp', rect)?.value.y).toBe(10)
})

it('handles boundary keys without refocusing the same cell or inventing a focus target', () => {
  const focus = vi.fn<() => void>()
  const grid = createFocusManager(3, 2, focus, [1])

  expect(grid.handle('ArrowRight')).toBe(true)
  expect(grid.handle('Home')).toBe(true)
  expect(grid.index).toBe(0)
  expect(createFocusManager(1, 1, focus, [0]).handle('ArrowDown')).toBe(false)
  expect(focus).not.toHaveBeenCalled()
})

it('rejects stale focus indices while allowing the unfocused sentinel', () => {
  const next = createKeyboardNavigation(3, 2)

  expect(next(-1, 'ArrowRight')).toBe(-1)
  expect(next(-1, 'Home')).toBe(0)

  for (const index of [-2, 1.5, 3]) {
    expect(() => next(index, 'Home')).toThrow('Invalid focus index')
  }
})

it('reverses both trailing edges immediately after hitting the maximum size', () => {
  const resize = createKeyboardResize(4, {
    edges: {
      right: true,
      bottom: true,
    },
    maxSize: {
      width: 15,
      height: 15,
    },
  })

  resize.handle('Enter', rect)

  for (const key of ['ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowDown']) {
    resize.handle(key, rect)
  }

  expect(resize.handle('ArrowLeft', rect)?.value).toStrictEqual({
    ...rect,
    width: 11,
    height: 15,
  })
  expect(resize.handle('ArrowUp', rect)?.value).toStrictEqual({
    ...rect,
    width: 11,
    height: 11,
  })
})
