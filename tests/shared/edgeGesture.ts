import { createGestureDriver } from '@one-touch/test-utils'
import { createGesture } from 'one-touch'
import type { GestureInstance } from 'one-touch/core'
import { createNestedGesture } from 'one-touch/manager'

export function createEdgeGestureDriver(
  parent: GestureInstance,
): ReturnType<typeof createGestureDriver> {
  return createGestureDriver(() =>
    createNestedGesture([
      {
        gesture: createGesture(),
        accepts: shouldChildHandleGesture,
      },
      {
        gesture: parent,
      },
    ]),
  )
}

function shouldChildHandleGesture(
  frame: { isFirst: boolean; center: { x: number } },
  delta: { x: number },
) {
  return frame.isFirst ? frame.center.x > 24 : delta.x < 0
}
