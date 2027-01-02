import { bindGesture } from 'one-touch/dom'
import { createPressSurface } from '../shared/pressSurface.ts'

export function mountPressSurface(surface: HTMLElement) {
  const gesture = createPressSurface(result => {
    surface.replaceChildren(result)
  })
  const unbind = bindGesture(surface, gesture, {
    touchAction: 'pan-y pinch-zoom',
    preventContextMenu: true,
  })

  return {
    cancel: () => gesture.cancel(),
    destroy() {
      try {
        unbind()
      } finally {
        gesture.destroy()
      }
    },
  }
}
