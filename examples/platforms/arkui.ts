import { createGesture, INPUT_TYPE } from 'one-touch'
import type { Contact, Surface } from './arkui/gesture.d.ts'

function snapshot({ id, x, y }: Contact) {
  return {
    id,
    x,
    y,
  }
}

export function createSurface(
  report: (phase: string, x: number, y: number) => void,
): Surface {
  const gesture = createGesture({
    onTap: ({ center }) => report('tap', center.x, center.y),
    onPan: ({ movement }) => report('pan', movement.x, movement.y),
    onPanEnd: ({ movement }) => report('end', movement.x, movement.y),
    onPanCancel: () => report('cancel', 0, 0),
    onPinch: ({ scale }) => report('pinch', scale, 0),
  })

  return {
    feed(phase, timestamp, touches, changed) {
      if (phase === INPUT_TYPE.cancel) {
        gesture.cancel()

        return
      }

      if (
        phase !== INPUT_TYPE.start
        && phase !== INPUT_TYPE.move
        && phase !== INPUT_TYPE.end
      ) {
        throw new RangeError('Unknown ArkUI touch phase')
      }

      const changedPoints = changed.map(snapshot)
      const lifted = new Set(
        phase === INPUT_TYPE.end ? changedPoints.map(point => point.id) : [],
      )

      gesture.feed({
        type: phase,
        timeStamp: timestamp / 1_000_000,
        points: touches.filter(point => !lifted.has(point.id)).map(snapshot),
        changedPoints,
      })
    },
    cancel: gesture.cancel,
    destroy() {
      try {
        gesture.cancel()
      } finally {
        gesture.destroy()
      }
    },
  }
}
