import { createGesture } from 'one-touch'
import type { Point } from 'one-touch'
import { bindMiniGame } from 'one-touch/miniprogram'
import type { MiniGameTarget } from 'one-touch/miniprogram'

export function mountScene(
  target: MiniGameTarget,
  select: (point: Point) => void,
) {
  const gesture = createGesture({
    onTap: ({ center }) => select(center),
  })
  const unbind = bindMiniGame(target, gesture)

  return {
    onHide: () => gesture.cancel(),
    dispose() {
      try {
        unbind()
      } finally {
        gesture.destroy()
      }
    },
  }
}
