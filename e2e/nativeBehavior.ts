import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'
import { createImagePreviewPreset } from 'one-touch/presets'

const container = document.createElement('div')

container.style.cssText =
  'position:fixed;inset:0;overflow:auto;background:white;z-index:1000'
const surface = document.createElement('div')

surface.id = 'native-surface'
surface.style.cssText = 'height:200vh;touch-action:pan-x !important'
container.append(surface)
document.body.append(container)
const track = createGesture({
  only: ['pan'],
  pan: {
    axis: 'x',
  },
})
const map = createGesture({
  only: ['pan', 'pinch'],
  onPinch: () => surface.setAttribute('data-zoom', 'map'),
})
const preview = createImagePreviewPreset({
  bounds: () => surface.getBoundingClientRect(),
  maxScale: 4,
  render(view) {
    if (view.scale > 1) {
      surface.setAttribute('data-zoom', 'preview')
    }
  },
})
let stop = bindGesture(surface, track, {
  touchAction: 'compute',
})

surface.addEventListener('vertical', () =>
  track.updateOptions({
    pan: {
      axis: 'y',
    },
  }),
)
surface.addEventListener('horizontal', () =>
  track.updateOptions({
    pan: {
      axis: 'x',
    },
  }),
)
surface.addEventListener('detach', () => stop())

for (const [name, manager] of [
  ['preview', preview],
  ['map', map],
] as const) {
  surface.addEventListener(name, () => {
    stop()
    stop = bindGesture(surface, manager, {
      touchAction: 'compute',
    })
  })
}

window.addEventListener(
  'pagehide',
  () => {
    stop()
    track.destroy()
    map.destroy()
    preview.destroy()
  },
  {
    once: true,
  },
)
