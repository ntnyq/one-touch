import { createGestureDriver } from '@one-touch/test-utils'
import { expect, expectTypeOf, it } from 'vitest'
import { replay } from '../../src/devtools.ts'
import { bindHover, bindKeyboard, bindWheel } from '../../src/dom.ts'
import { createGesture } from '../../src/index.ts'
import { createManager, createExclusiveRule } from '../../src/manager.ts'
import * as physics from '../../src/physics.ts'
import type { MotionEvent } from '../../src/plugin.ts'
import {
  createLongPressPan,
  createPressRepeat,
  createDoubleTapPan,
} from '../../src/recognizers.ts'

it('limits advanced callbacks to installed plugins and exposes only physics functions', () => {
  const gesture = createGesture({
    plugins: [createDoubleTapPan()],
  })

  gesture.subscribe('doubleTapPan', event =>
    expectTypeOf(event).toEqualTypeOf<MotionEvent>(),
  )
  expectTypeOf<'pressRepeat'>().not.toExtend<
    Parameters<typeof gesture.subscribe>[0]
  >()
  expect(Object.keys(physics).toSorted()).toStrictEqual([
    'clamp',
    'createBounce',
    'createDecay',
    'createFollow',
    'createFriction',
    'createInertia',
    'createSnap',
    'createSpring',
    'createSpring2D',
    'createTransformMapper',
    'createTween',
    'createViewport',
    'getDecayTarget',
    'rubberband',
    'snap',
  ])
  expect(bindKeyboard).toBeTypeOf('function')
  expect(bindHover).toBeTypeOf('function')
  expect(bindWheel).toBeTypeOf('function')
  gesture.destroy()
})

it('replays timed repeats and commits a reorder after a hold drag', async () => {
  const point = {
    id: 1,
    x: 0,
    y: 0,
  }
  const end = {
    ...point,
    y: 85,
  }
  const rows = ['a', 'b', 'c']
  let repeats = 0
  let index = 0

  await replay(
    {
      version: 1,
      frames: [
        {
          type: 'start',
          timeStamp: 0,
          points: [point],
          changedPoints: [point],
        },
        {
          type: 'move',
          timeStamp: 710,
          points: [end],
          changedPoints: [end],
        },
        {
          type: 'end',
          timeStamp: 720,
          points: [],
          changedPoints: [end],
        },
      ],
    },
    clock =>
      createManager({
        clock,
        plugins: [createPressRepeat(), createLongPressPan()],
        onPressRepeat() {
          repeats++
        },
        onLongPressPan({ movement }) {
          index = physics.clamp(Math.round(movement.y / 40), 0, rows.length - 1)
        },
        onLongPressPanEnd() {
          rows.splice(index, 0, ...rows.splice(0, 1))
        },
      }),
  )
  expect(repeats).toBe(3)
  expect(rows).toStrictEqual(['b', 'c', 'a'])
})

it('zooms on the second drag in an exclusive pan group and clears history on reset', () => {
  const scales: number[] = []
  const pans: number[] = []
  const driver = createGestureDriver(clock =>
    createGesture({
      clock,
      plugins: [createDoubleTapPan()],
      options: {
        doubleTapPan: {
          threshold: 10,
        },
      },
      rules: [createExclusiveRule('doubleTapPan', 'pan')],
      onDoubleTapPan({ movement }) {
        scales.push(physics.clamp(2 ** (-movement.y / 150), 0.5, 8))
      },
      onPan({ movement }) {
        pans.push(movement.y)
      },
    }),
  )

  function dragVertically(y: number) {
    driver.press()
    driver.advance(10)
    driver.move({
      y,
    })
    driver.advance(10)
    driver.release()
  }

  driver.tap({
    duration: 20,
  })
  driver.advance(80)
  dragVertically(-150)
  driver.advance(380)
  driver.tap({
    duration: 20,
  })
  driver.reset()
  driver.advance(80)
  dragVertically(-150)
  expect(scales).toStrictEqual([2])
  expect(pans).toStrictEqual([-150])
  driver.destroy()
})
