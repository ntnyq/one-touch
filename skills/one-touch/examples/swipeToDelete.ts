import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'
import { clamp } from 'one-touch/physics'

export function mountRow(
  content: HTMLElement,
  button: HTMLButtonElement,
  onDelete: () => void,
) {
  let open = false
  const { style } = content
  const previous = style.transform
  const offset = () => (open ? -button.offsetWidth : 0)

  function render(x: number) {
    style.transform = `translateX(${x}px)`
  }

  const gesture = createGesture({
    pan: {
      axis: 'x',
    },
    onPan({ movement }) {
      render(clamp(offset() + movement.x, -button.offsetWidth, 0))
    },
    onPanEnd({ movement }) {
      open = offset() + movement.x < -button.offsetWidth / 2
      render(offset())
    },
    onPanCancel: () => render(offset()),
  })
  const unbind = bindGesture(content, gesture, {
    touchAction: 'pan-y pinch-zoom',
  })

  button.addEventListener('click', onDelete)

  return () => {
    button.removeEventListener('click', onDelete)
    unbind()
    gesture.destroy()
    style.transform = previous
  }
}
