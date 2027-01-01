import type { TransformEvent } from 'one-touch'
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'
import { getCenter } from 'one-touch/math'
import { createViewport } from 'one-touch/physics'

export function mountPreview(frame: HTMLElement, image: HTMLElement) {
  const bounds = () => frame.getBoundingClientRect()
  const viewport = createViewport(bounds, 4)
  let start = viewport.getState()
  const { style } = image
  const previous = style.transform

  function render({ x, y, scale }: typeof start) {
    style.transform = `translate(${x}px, ${y}px) scale(${scale})`
  }

  function update(event: TransformEvent) {
    const { delta, deltaScale } = event
    const center =
      event.type === 'end'
        ? (getCenter([...event.points, ...event.changedPoints]) ?? event.center)
        : event.center
    const { left, top, width, height } = bounds()
    const pivot = {
      x: center.x - left - width / 2,
      y: center.y - top - height / 2,
    }

    render(
      viewport.zoom(viewport.getState().scale * deltaScale, {
        pivot,
        delta,
      }),
    )
  }

  const gesture = createGesture({
    onTransformStart() {
      start = viewport.getState()
    },
    onTransform: update,
    onTransformEnd: update,
    onTransformCancel: () => render(viewport.restore(start)),
  })

  render(start)
  const unbind = bindGesture(frame, gesture, {
    touchAction: 'none',
  })

  return () => {
    unbind()
    gesture.destroy()
    style.transform = previous
  }
}
