import { assert, expect, it } from 'vitest'
import {
  createStroke,
  getStrokeOutline,
  hitTestStroke,
  replayStroke,
} from '../../src/ink.ts'
import { getBoundingRect } from '../../src/math.ts'
import {
  createScroll,
  createScrollInertia,
  scrollBy,
} from '../../src/scroll.ts'
import { createSpatialIndex } from '../../src/spatial.ts'

it('indexes a replayed stroke and tests a pointer in scrolled coordinates', () => {
  const index = createSpatialIndex()
  const states = scrollBy([createScroll(100, 40)], 20).states
  const frame = createScrollInertia(states, 0)(0)
  const pen = {
    x: 10,
    y: 20,
    time: 10,
  }
  const [surface] = frame.states

  assert.isDefined(surface)

  const pointer = {
    x: 10,
    y: surface.offset,
  }
  const stroke = replayStroke(createStroke([pen]), 0)
  const rect = getBoundingRect(getStrokeOutline(stroke))

  assert.isDefined(rect)

  index.insert('pen', rect)
  expect(index.queryPoint(pointer)).toStrictEqual(['pen'])
  expect(hitTestStroke(stroke, pointer)).toBe(true)
})
