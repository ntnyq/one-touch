import type { GestureInput, TouchPoint } from '@one-touch/core'

/**
 * Convert normalized viewport coordinates to touch event fields.
 */
function createTouch({ id, x, y, pressure }: TouchPoint) {
  const point = {
    identifier: id,
    clientX: x,
    clientY: y,
    pageX: x,
    pageY: y,
    x,
    y,
  }

  return pressure === undefined
    ? point
    : {
        ...point,
        force: pressure,
      }
}

/**
 * Preserve lifted contacts only in the changed list.
 */
export function createTouchEvent({
  type,
  points,
  changedPoints,
  timeStamp,
}: GestureInput) {
  return {
    type: `touch${type}`,
    timeStamp,
    touches: points.map(createTouch),
    changedTouches: changedPoints.map(createTouch),
  }
}
