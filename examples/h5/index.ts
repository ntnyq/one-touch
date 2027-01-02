import { createGesture } from 'one-touch'
import { createGestureProfiler } from 'one-touch/devtools'
import { bindGesture, bindTrackpad } from 'one-touch/dom'
import { createCanvasMapper } from 'one-touch/math'
import { bindSurfaceMapping } from './bindSurfaceMapping.ts'
import { mountPressSurface } from './press.ts'

const press = document.querySelector<HTMLElement>('#press')
const surface = document.querySelector<HTMLElement>('#surface')
const output = document.querySelector('output')

if (!press || !surface || !output) {
  throw new Error('Missing gesture surface or output')
}

const pressSurface = mountPressSurface(press)
const profile = createGestureProfiler({
  now: () => performance.now(),
  sharedTimeOrigin: true,
})
const record = document.querySelector<HTMLButtonElement>('#record')
const download = document.querySelector<HTMLAnchorElement>('#download')
const stats = document.querySelector<HTMLElement>('#stats')

if (!record || !download || !stats) {
  throw new Error('Missing recording controls')
}

const format = (value: number | null) =>
  value === null ? 'N/A' : `${value.toFixed(2)} ms`
let recording = false
const clearDownload = () => {
  if (download.href) {
    URL.revokeObjectURL(download.href)
  }

  download.removeAttribute('href')
  download.hidden = true
}
const toggleRecording = () => {
  if (!recording) {
    clearDownload()
    profile.start()
    stats.textContent = 'Recording gestures inside the surface…'
    record.textContent = 'Stop recording'
  } else {
    gesture.cancel()
    const result = profile.stop()
    const { recognitionMs, inputLatencyMs, dispatches, truncated } =
      result.metrics

    stats.textContent = [
      truncated ? 'Frame limit reached' : 'Recording stopped',
      `${result.frames.length} frames`,
      `${dispatches} events`,
      `Recognition P95 ${format(recognitionMs.p95)}`,
      `Input P95 ${format(inputLatencyMs.p95)}`,
    ].join(' · ')
    record.textContent = 'Start recording'

    if (result.frames.length) {
      const data = JSON.stringify({
        ...result,
        device: {
          pixelRatio: window.devicePixelRatio,
          width: surface.clientWidth,
          height: surface.clientHeight,
        },
      })

      download.href = URL.createObjectURL(
        new Blob([data], {
          type: 'application/json',
        }),
      )
      download.hidden = false
    }
  }

  recording = !recording
}

record.addEventListener('click', toggleRecording)

let mapToSurface: ReturnType<typeof createCanvasMapper>
const gesture = createGesture({
  mapPoint: point => mapToSurface(point),
  trace: entry => profile.trace(entry),
  onInput(frame) {
    profile.onInput(frame)
    const { changedPoints } = frame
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

const refreshSurfaceMapper = () => {
  if (!gesture.getState()) {
    mapToSurface = createCanvasMapper(surface.getBoundingClientRect())
  }
}

const unbindMapping = bindSurfaceMapping(surface, refreshSurfaceMapper)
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
    pressSurface.cancel()
    gesture.cancel()
  } else {
    pressSurface.destroy()
    unbindMapping()
    record.removeEventListener('click', toggleRecording)
    clearDownload()
    stopTrackpad()
    unbind()
    gesture.destroy()
  }
})
