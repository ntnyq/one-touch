import { createGesture } from 'one-touch'
import { bindGesture, bindTrackpad } from 'one-touch/dom'
import { createCanvasMapper } from 'one-touch/math'

const surface = document.querySelector<HTMLElement>('#surface')
const output = document.querySelector('output')

if (!surface || !output) {
  throw new Error('Missing gesture surface or output')
}

let project: ReturnType<typeof createCanvasMapper>
const gesture = createGesture({
  mapPoint: point => project(point),
  onInput({ changedPoints }) {
    const point = changedPoints[0]

    if (point?.pen) {
      output.textContent = `Pen ${point.pressure} · ${point.pen.tiltX}° · ${point.pen.tiltY}° · ${point.pen.twist}°`
    }
  },
  onTransform({ movement, scale, rotation }) {
    output.textContent = [movement.x, movement.y, scale, rotation]
      .map(value => value.toFixed(2))
      .join(' · ')
  },
  onTap({ center }) {
    output.textContent = `Tap (${Math.round(center.x)}, ${Math.round(center.y)})`
  },
})

const measure = () => {
  if (!gesture.getState()) {
    project = createCanvasMapper(surface.getBoundingClientRect())
  }
}

const startEvent = 'onpointerdown' in surface ? 'pointerdown' : 'touchstart'

surface.addEventListener(startEvent, measure)

const unbind = bindGesture(surface, gesture, {
  touchAction: 'none',
})

const stopTrackpad = bindTrackpad(
  surface,
  ({ deltaX, deltaY, scale }, event) => {
    if (event.cancelable === true) {
      event.preventDefault?.()
    }

    output.textContent = `Wheel ${deltaX} · ${deltaY} · ${scale.toFixed(2)}`
  },
  {
    passive: false,
  },
)

window.addEventListener('pagehide', event => {
  if (event.persisted) {
    gesture.cancel()
  } else {
    surface.removeEventListener(startEvent, measure)
    stopTrackpad()
    unbind()
    gesture.destroy()
  }
})
