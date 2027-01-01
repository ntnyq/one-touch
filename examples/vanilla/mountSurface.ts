import type { GestureInstance } from 'one-touch'
import { bindGesture } from 'one-touch/dom'
import type { GestureTarget } from 'one-touch/dom'

export function mountSurface(
  target: GestureTarget,
  gesture: GestureInstance,
  touchAction = 'none',
) {
  const unbind = bindGesture(target, gesture, {
    touchAction,
  })

  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
