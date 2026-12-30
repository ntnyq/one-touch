import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mountDrag(element: HTMLElement, render: (x: number) => void) {
  let x = 0
  const gesture = createGesture({
    pan: {
      axis: 'x',
      threshold: 6,
    },
    onPan: ({ movement }) => render(x + movement.x),
    onPanEnd({ movement }) {
      x += movement.x
      render(x)
    },
    onPanCancel: () => render(x),
  })
  const unbind = bindGesture(element, gesture, {
    touchAction: 'pan-y',
  })

  function onVisibilityChange() {
    if (document.hidden) {
      gesture.cancel()
    }
  }

  document.addEventListener('visibilitychange', onVisibilityChange)

  return () => {
    document.removeEventListener('visibilitychange', onVisibilityChange)
    unbind()
    gesture.destroy()
  }
}
