import { expect, it } from 'vitest'
import { createBasicGesture } from '../../src/index.ts'

it('measures the final pair once and continues from the surviving finger', () => {
  const values: number[] = []
  const gesture = createBasicGesture({
    onPinchEnd: e => values.push(e.scale),
    onRotateEnd: e => values.push(e.rotation),
    onTwoFingerPanEnd: e => values.push(e.movement.x, e.movement.y),
    onTransformEnd(e) {
      return values.push(
        e.movement.x,
        e.movement.y,
        e.scale,
        e.rotation,
        ...e.matrix,
      )
    },
  })
  const a = {
    id: 1,
    x: 0,
    y: 0,
  }
  const b = {
    id: 2,
    x: 10,
    y: 0,
  }
  const survivor = {
    ...a,
    x: 40,
  }

  gesture.feed({
    type: 'start',
    timeStamp: 0,
    points: [a, b],
    changedPoints: [a, b],
  })
  gesture.feed({
    type: 'move',
    timeStamp: 20,
    points: [
      {
        ...a,
        x: 20,
      },
      {
        ...b,
        x: 20,
        y: 20,
      },
    ],
    changedPoints: [],
  })
  gesture.feed({
    type: 'end',
    timeStamp: 30,
    points: [survivor],
    changedPoints: [
      {
        ...b,
        x: 10,
      },
    ],
  })
  gesture.feed({
    type: 'end',
    timeStamp: 40,
    points: [],
    changedPoints: [
      {
        ...survivor,
        x: 45,
      },
    ],
  })
  expect(values.slice(0, 8)).toStrictEqual([3, 180, 20, 0, 25, 0, 3, 180])
  const matrix = values.slice(8)

  expect(matrix).toHaveLength(6)

  for (const [i, n] of [-3, 0, 0, -3, 45, 0].entries()) {
    expect(matrix[i]).toBeCloseTo(n)
  }

  gesture.destroy()
})
