import type { InputType } from '@one-touch/core'
import { expect, it, vi } from 'vitest'
import { createGestureFrame } from '../../../../tests/shared/gestureInput.ts'
import {
  createSplitPanePreset,
  createImageCropPreset,
  createBoardPreset,
} from '../src/index.ts'
import type { BoardColumn, BoardMove } from '../src/index.ts'

function createEditingFrame(
  type: InputType,
  x: number,
  y: number,
  timeStamp = 0,
) {
  return createGestureFrame(type, timeStamp, [x, y, 1])
}

it('snaps split previews, clamps final positions and rolls back after a resize', () => {
  const render = vi.fn<() => void>()
  let width = 200
  const split = createSplitPanePreset({
    size: () => width,
    min: 0.2,
    max: 0.8,
    snapPoints: [0.6],
    render,
  })

  split.feed(createEditingFrame('start', 100, 0))
  split.feed(createEditingFrame('move', 117, 0, 10))
  expect(render).toHaveBeenLastCalledWith(0.6, false)
  split.feed(createEditingFrame('end', 240, 0, 20))
  expect(render).toHaveBeenLastCalledWith(0.8, true)
  width = 100
  split.feed(createEditingFrame('start', 80, 0, 30))
  split.feed(createEditingFrame('move', 10, 0, 40))
  expect(render).toHaveBeenLastCalledWith(0.2, false)
  split.cancel()
  expect(render).toHaveBeenLastCalledWith(0.8, true)
  split.destroy()
})

it('limits vertical split changes to the chosen axis and preserves zero options', () => {
  const render = vi.fn<() => void>()
  const split = createSplitPanePreset({
    axis: 'y',
    size: 100,
    ratio: 0,
    snapDistance: 0,
    snapPoints: [0.5],
    render,
  })

  split.feed(createEditingFrame('start', 20, 10))
  split.feed(createEditingFrame('move', 60, 11, 10))
  split.feed(createEditingFrame('end', 80, 12, 20))
  expect(render).not.toHaveBeenCalled()
  split.feed(createEditingFrame('start', 20, 10, 30))
  split.feed(createEditingFrame('move', 22, 30, 40))
  split.feed(createEditingFrame('end', 22, 59, 50))
  expect(render).toHaveBeenLastCalledWith(0.49, true)
})

it.each([
  {
    size: 0,
  },
  {
    size: NaN,
  },
  {
    min: 0.7,
    max: 0.2,
  },
  {
    ratio: Infinity,
  },
  {
    snapPoints: [-1],
  },
  {
    snapDistance: -0.1,
  },
])('rejects invalid split geometry %o', options => {
  expect(() =>
    createSplitPanePreset({
      size: 100,
      render: vi.fn<() => void>(),
      ...options,
    }),
  ).toThrow(RangeError)
})

const bounds = {
  x: 10,
  y: 20,
  width: 300,
  height: 200,
}
const initial = {
  x: 60,
  y: 60,
  width: 100,
  height: 80,
}

it('moves a mapped crop in source units and clamps at both image edges', () => {
  const render = vi.fn<() => void>()
  const crop = createImageCropPreset(
    {
      initial,
      bounds,
      render,
    },
    {
      mapPoint({ x, y }) {
        return {
          x: (x - 100) * 2,
          y: (y - 40) * 2,
        }
      },
    },
  )

  crop.feed(createEditingFrame('start', 150, 90))
  crop.feed(createEditingFrame('move', 155, 99, 10))
  expect(render).toHaveBeenLastCalledWith(
    {
      ...initial,
      x: 70,
      y: 78,
    },
    false,
  )
  crop.feed(createEditingFrame('end', 400, 300, 20))
  expect(render).toHaveBeenLastCalledWith(
    {
      ...initial,
      x: 210,
      y: 140,
    },
    true,
  )
  crop.feed(createEditingFrame('start', 230, 130, 30))
  crop.feed(createEditingFrame('move', 80, 25, 40))
  expect(render).toHaveBeenLastCalledWith(
    {
      ...initial,
      x: 10,
      y: 20,
    },
    false,
  )
  crop.cancel()
  expect(render).toHaveBeenLastCalledWith(
    {
      ...initial,
      x: 210,
      y: 140,
    },
    true,
  )
})

it('resizes from the pressed corner using the opposite anchor and locked ratio', () => {
  const render = vi.fn<() => void>()
  const crop = createImageCropPreset({
    initial,
    bounds,
    render,
    aspectRatio: 1.25,
    minSize: {
      width: 50,
    },
    grid: {
      x: 10,
      y: 8,
    },
  })

  crop.feed(createEditingFrame('start', 60, 60))
  crop.feed(createEditingFrame('move', 77, 60, 10))
  expect(render).toHaveBeenLastCalledWith(
    {
      x: 80,
      y: 76,
      width: 80,
      height: 64,
    },
    false,
  )
  crop.feed(createEditingFrame('end', 220, 80, 20))
  expect(render).toHaveBeenLastCalledWith(
    {
      x: 110,
      y: 100,
      width: 50,
      height: 40,
    },
    true,
  )
  crop.feed(createEditingFrame('start', 20, 25, 30))
  crop.feed(createEditingFrame('move', 140, 120, 40))
  crop.feed(createEditingFrame('end', 200, 120, 50))
  expect(render).toHaveBeenCalledTimes(2)
})

it('preserves the committed crop after a silent reset', () => {
  const render = vi.fn<() => void>()
  const crop = createImageCropPreset({
    initial,
    bounds,
    render,
  })

  crop.feed(createEditingFrame('start', 160, 100))
  crop.feed(createEditingFrame('move', 240, 100, 10))
  crop.reset()
  crop.feed(createEditingFrame('start', 160, 100, 20))
  crop.feed(createEditingFrame('move', 180, 100, 30))
  crop.feed(createEditingFrame('end', 190, 100, 40))
  expect(render).toHaveBeenLastCalledWith(
    {
      ...initial,
      width: 130,
    },
    true,
  )
})

it.each([
  {
    initial: {
      ...initial,
      x: 9,
    },
  },
  {
    aspectRatio: 2,
  },
  {
    minSize: {
      width: 0,
    },
  },
  {
    maxSize: {
      height: 60,
    },
  },
  {
    grid: {
      x: -1,
    },
  },
  {
    handleSize: NaN,
  },
])('rejects invalid crop setup %o', options => {
  expect(() =>
    createImageCropPreset({
      initial,
      bounds,
      render: vi.fn<() => void>(),
      ...options,
    }),
  ).toThrow(RangeError)
})

function boardFixture() {
  let top = 10
  let enabled = true
  const preview = vi.fn<(move: BoardMove<string> | null) => void>()
  const commit = vi.fn<() => void>()
  const columns: BoardColumn<string>[] = ['todo', 'done', 'empty'].map(
    (id, i) => {
      const x = 120 * i
      const items = [['a', 'b', 'c'], ['d'], []][i]!

      return {
        id,
        getRect() {
          return {
            x,
            y: 0,
            width: 100,
            height: 240,
          }
        },
        getCards() {
          return items.map((item, index) => ({
            item,
            rect: {
              x,
              y: top + index * 60,
              width: 100,
              height: 40,
            },
          }))
        },
        accept: () => enabled,
      }
    },
  )
  const board = createBoardPreset({
    columns,
    preview,
    commit,
  })

  return {
    board,
    preview,
    commit,
    columns,
    scroll() {
      top = -20
    },
    disable() {
      enabled = false
    },
  }
}

it('previews variable positions after scrolling and rechecks an empty column on release', () => {
  const fixture = boardFixture()
  const { board, preview, commit } = fixture

  board.feed(createEditingFrame('start', 40, 20))
  board.feed(createEditingFrame('move', 160, 20, 10))
  expect(preview).toHaveBeenLastCalledWith({
    item: 'a',
    from: {
      column: 'todo',
      index: 0,
    },
    to: {
      column: 'done',
      index: 0,
    },
    rect: {
      x: 120,
      y: 10,
      width: 100,
      height: 40,
    },
  })
  fixture.scroll()
  board.refresh()
  expect(preview.mock.lastCall?.[0]?.to).toStrictEqual({
    column: 'done',
    index: 1,
  })
  board.feed(createEditingFrame('end', 260, 40, 20))
  expect(preview).toHaveBeenLastCalledWith(null)
  expect(commit).toHaveBeenCalledExactlyOnceWith(
    'a',
    {
      column: 'todo',
      index: 0,
    },
    {
      column: 'empty',
      index: 0,
    },
  )
  board.refresh()
  expect(preview).toHaveBeenLastCalledWith(null)
})

it('removes the source before indexing a same-column move', () => {
  const { board, commit } = boardFixture()

  board.feed(createEditingFrame('start', 40, 20))
  board.feed(createEditingFrame('move', 40, 80, 10))
  board.feed(createEditingFrame('end', 40, 180, 20))
  expect(commit).toHaveBeenCalledExactlyOnceWith(
    'a',
    {
      column: 'todo',
      index: 0,
    },
    {
      column: 'todo',
      index: 2,
    },
  )
})

it('ignores gaps, unchanged positions, disabled targets and outside releases', () => {
  const fixture = boardFixture()
  const { board, preview, commit } = fixture

  board.feed(createEditingFrame('start', 40, 60))
  board.feed(createEditingFrame('move', 160, 60, 10))
  board.feed(createEditingFrame('end', 160, 60, 20))
  expect(preview).not.toHaveBeenCalled()
  board.feed(createEditingFrame('start', 40, 20, 30))
  board.feed(createEditingFrame('move', 65, 20, 40))
  board.feed(createEditingFrame('end', 70, 20, 50))
  board.feed(createEditingFrame('start', 40, 20, 60))
  board.feed(createEditingFrame('move', 120, 20, 70))
  board.feed(createEditingFrame('end', 115, 20, 80))
  board.feed(createEditingFrame('start', 40, 20, 90))
  board.feed(createEditingFrame('move', 160, 20, 100))
  fixture.disable()
  board.feed(createEditingFrame('end', 160, 20, 110))
  expect(commit).not.toHaveBeenCalled()
})

it('clears cancelled previews and ignores refresh after reset or destroy', () => {
  const { board, preview, commit } = boardFixture()

  board.feed(createEditingFrame('start', 40, 20))
  board.feed(createEditingFrame('move', 160, 20, 10))
  board.cancel()
  expect(preview).toHaveBeenLastCalledWith(null)
  board.feed(createEditingFrame('start', 40, 20, 20))
  board.feed(createEditingFrame('move', 160, 20, 30))
  board.reset()
  preview.mockClear()
  board.refresh()
  board.destroy()
  board.refresh()
  expect(preview).not.toHaveBeenCalled()
  expect(commit).not.toHaveBeenCalled()
})

it('rejects duplicate column identifiers', () => {
  const { columns, preview, commit } = boardFixture()

  expect(() =>
    createBoardPreset({
      columns: [...columns, ...columns],
      preview,
      commit,
    }),
  ).toThrow(RangeError)
})

it('includes the exact decimal snap distance and releases outside it', () => {
  const render = vi.fn<() => void>()
  const split = createSplitPanePreset({
    size: 1000,
    snapPoints: [0.5],
    render,
  })

  split.feed(createEditingFrame('start', 0, 0))
  split.feed(createEditingFrame('move', 30, 0, 10))
  expect(render).toHaveBeenLastCalledWith(0.5, false)
  split.feed(createEditingFrame('end', 31, 0, 20))
  expect(render).toHaveBeenLastCalledWith(0.531, true)
})

it('resolves overlapping columns by priority and uses live card midpoints', () => {
  const { columns, preview, commit } = boardFixture()
  const destination = columns[1]!
  const board = createBoardPreset({
    columns: [
      columns[0]!,
      {
        ...destination,
        priority: 4,
        getCards() {
          return [
            {
              item: 'short',
              rect: {
                x: 120,
                y: 0,
                width: 100,
                height: 20,
              },
            },
            {
              item: 'tall',
              rect: {
                x: 120,
                y: 20,
                width: 100,
                height: 140,
              },
            },
          ]
        },
      },
      {
        ...destination,
        id: 'other',
      },
    ],
    preview,
    commit,
  })

  board.feed(createEditingFrame('start', 40, 20))
  board.feed(createEditingFrame('move', 145, 89, 10))
  expect(preview.mock.lastCall?.[0]?.to).toStrictEqual({
    column: 'done',
    index: 1,
  })
  board.feed(createEditingFrame('end', 145, 90, 20))
  expect(commit).toHaveBeenCalledExactlyOnceWith(
    'a',
    {
      column: 'todo',
      index: 0,
    },
    {
      column: 'done',
      index: 2,
    },
  )
})

it('moves from a corner when handles are disabled and cancels on extra contact', () => {
  const render = vi.fn<() => void>()
  const crop = createImageCropPreset({
    initial,
    bounds,
    handleSize: 0,
    render,
  })

  crop.feed(createEditingFrame('start', 60, 60))
  crop.feed(createEditingFrame('move', 80, 65, 10))
  expect(render).toHaveBeenLastCalledWith(
    {
      ...initial,
      x: 80,
      y: 65,
    },
    false,
  )
  const extra = {
    id: 2,
    x: 130,
    y: 125,
  }

  crop.feed({
    type: 'start',
    timeStamp: 20,
    points: [
      {
        id: 1,
        x: 80,
        y: 65,
      },
      extra,
    ],
    changedPoints: [extra],
  })
  expect(render).toHaveBeenLastCalledWith(initial, true)
})
