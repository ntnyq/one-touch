import { INPUT_TYPE } from 'one-touch/core'
import type { GestureInstance, Point, TouchPoint } from 'one-touch/core'
import { ARTWORK } from './artwork'

/**
 * Send evenly spaced samples through the same session as user input.
 * Optional SVG bounds convert artwork coordinates back to client pixels.
 * @param gesture - Idle input session.
 * @param frames - Contact positions in stable identifier order.
 * @param durationMs - Simulated time from contact to release.
 * @param canvas - SVG displaying the shared artwork view box.
 */
export function feedSample(
  gesture: GestureInstance,
  frames: readonly (readonly Point[])[],
  durationMs: number,
  canvas?: SVGSVGElement,
) {
  if (gesture.getState() || frames.length < 2) {
    return
  }

  const bounds = canvas?.getBoundingClientRect()
  const start = performance.now()
  let points: TouchPoint[] = []

  for (const [i, frame] of frames.entries()) {
    points = frame.map(({ x, y }, id) => ({
      id,
      x: bounds ? bounds.left + (x * bounds.width) / ARTWORK.width : x,
      y: bounds ? bounds.top + (y * bounds.height) / ARTWORK.height : y,
    }))
    gesture.feed({
      type: i ? INPUT_TYPE.move : INPUT_TYPE.start,
      timeStamp: start + (i * durationMs) / (frames.length - 1),
      points,
      changedPoints: points,
    })
  }

  gesture.feed({
    type: INPUT_TYPE.end,
    timeStamp: start + durationMs,
    points: [],
    changedPoints: points,
  })
}
