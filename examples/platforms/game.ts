import { createGesture } from 'one-touch'
import { createCanvasMapper } from 'one-touch/math'
import { bindMiniGame } from 'one-touch/miniprogram'
import type { MiniGameTarget } from 'one-touch/miniprogram'

export function mountGame(
  host: MiniGameTarget,
  pixelRatio: number,
  report: (label: string) => void = console.log,
) {
  const gesture = createGesture({
    mapPoint: createCanvasMapper({
      pixelRatio,
    }),
    onTap: ({ center }) => report(`tap ${center.x}, ${center.y}`),
    onLongPress: () => report('longPress'),
    onPan: ({ movement }) => report(`pan ${movement.x}, ${movement.y}`),
  })
  const stop = bindMiniGame(host, gesture)

  return {
    hide: gesture.cancel,
    dispose() {
      try {
        stop()
      } finally {
        gesture.destroy()
      }
    },
  }
}
