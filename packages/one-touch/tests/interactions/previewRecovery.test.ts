import { expect, it, vi } from 'vitest'
import {
  createPreview,
  initialView,
} from '../../../../examples/vanilla/playground.ts'
import { createPreviewRecovery } from '../../../../examples/vanilla/previewRecovery.ts'
import type { GestureInput } from '../../src/core.ts'

function createPreviewPoint(id: number, x: number) {
  return {
    id,
    x,
    y: 50,
  }
}

const left = createPreviewPoint(1, 25)
const right = createPreviewPoint(2, 75)
const wide = createPreviewPoint(2, 100)
const zoom: GestureInput[] = [
  {
    type: 'start',
    timeStamp: 0,
    points: [left],
    changedPoints: [left],
  },
  {
    type: 'start',
    timeStamp: 10,
    points: [left, right],
    changedPoints: [right],
  },
  {
    type: 'move',
    timeStamp: 20,
    points: [left, wide],
    changedPoints: [wide],
  },
]
const loss: GestureInput = {
  type: 'cancel',
  timeStamp: 30,
  points: [left],
  changedPoints: [wide],
}

function createMoveInput(x: number, id = 1) {
  const sample = createPreviewPoint(id, x)

  return {
    type: 'move',
    timeStamp: 40,
    points: [sample],
    changedPoints: [sample],
  } as const
}

function replayPreviewRecovery(factor = 1) {
  const views = [initialView]
  const preview = createPreview(
    () => ({
      width: 100,
      height: 100,
      left: 0,
      top: 0,
    }),
    view => views.push(view),
  )
  const recovery = createPreviewRecovery(preview, ({ x, y }) => ({
    x: x * factor,
    y,
  }))
  const input = vi.spyOn(preview.gesture, 'feed')

  for (const frame of zoom) {
    recovery.feed(frame)
  }

  return {
    ...recovery,
    view: () => views.at(-1)!,
    input,
  }
}

it('continues normal preview motion immediately after a partial release', () => {
  const demo = replayPreviewRecovery()
  const previous = demo.view()

  expect(previous.scale).toBe(1.5)
  demo.feed({
    ...loss,
    type: 'end',
  })
  expect(demo.view()).toStrictEqual(previous)
  demo.feed(createMoveInput(28))
  expect(demo.view().x).toBe(previous.x + 3)
  demo.destroy()
})

it('compares full cancellation with captured pan recovery from the last mapped position', () => {
  const baseline = replayPreviewRecovery()

  baseline.feed(loss)
  baseline.feed(createMoveInput(45))
  expect(baseline.view()).toStrictEqual(initialView)
  baseline.destroy()
  const demo = replayPreviewRecovery(0.5)
  const previous = demo.view()

  demo.feed(loss, 1)
  expect(demo.view()).toStrictEqual(previous)
  expect(demo.feed(createMoveInput(NaN), 1)).toBeUndefined()
  demo.feed(createMoveInput(37), 1)
  expect(demo.view()).toStrictEqual(previous)
  demo.feed(createMoveInput(5), 1)
  expect(demo.view().x).toBe(previous.x - 10)
  expect(demo.input.mock.calls.map(([frame]) => frame.type)).toStrictEqual([
    'start',
    'start',
    'move',
    'cancel',
  ])
  demo.feed({
    ...loss,
    type: 'end',
    points: [],
    changedPoints: [createPreviewPoint(1, 5)],
  })
  demo.destroy()
})

it.each([
  'cancel',
  'hidden',
  'replacement',
  'capture',
  'nested',
  'release',
] as const)('abandons pending recovery on %s', reason => {
  const demo = replayPreviewRecovery()

  demo.feed(loss, 1)
  const view = demo.view()

  const interrupt = {
    cancel() {
      return demo.feed({
        ...loss,
        points: [],
        changedPoints: [left],
      })
    },
    hidden: demo.cancel,
    nested: demo.cancel,
    replacement: () => demo.feed(createMoveInput(40, 3), 3),
    capture: () => demo.feed(createMoveInput(42)),
    release() {
      return demo.feed({
        ...loss,
        type: 'end',
        points: [],
        changedPoints: [left],
      })
    },
  }

  interrupt[reason]()
  expect(demo.feed(createMoveInput(50), 1)).toBeUndefined()
  expect(demo.view()).toStrictEqual(view)
  demo.destroy()
})

it('rejects a three-to-two cancellation and ambiguous ownership', () => {
  const demo = replayPreviewRecovery()
  const third = createPreviewPoint(3, 60)

  demo.feed({
    type: 'start',
    timeStamp: 25,
    points: [left, wide, third],
    changedPoints: [third],
  })
  demo.feed(
    {
      ...loss,
      points: [left, wide],
      changedPoints: [third],
    },
    1,
  )
  expect(demo.feed(createMoveInput(50), 1)).toBeUndefined()
  demo.destroy()
})

it('applies the last release delta only after a recovered pan starts', () => {
  const demo = replayPreviewRecovery()
  const previous = demo.view()

  demo.feed(loss, 1)
  demo.feed(createMoveInput(15), 1)
  expect(demo.view().x).toBe(previous.x - 10)
  demo.feed({
    type: 'end',
    timeStamp: 60,
    points: [],
    changedPoints: [createPreviewPoint(1, 10)],
  })
  expect(demo.view().x).toBe(previous.x - 15)
  expect(demo.feed(createMoveInput(50), 1)).toBeUndefined()
  demo.destroy()
})
