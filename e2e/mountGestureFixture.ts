import { createGesture } from 'one-touch'
import type { GestureOptions } from 'one-touch'
import { bindGesture } from 'one-touch/dom'
import type { BindGestureOptions } from 'one-touch/dom'

export function mountGestureFixture(
  id: string,
  height: number,
  setup: (surface: HTMLDivElement) => GestureOptions,
  options: BindGestureOptions = {},
) {
  const surface = document.createElement('div')

  surface.id = id
  surface.style.height = `${height}px`
  const gesture = createGesture(setup(surface))

  document.body.prepend(surface)
  const detach = bindGesture(surface, gesture, {
    touchAction: 'none',
    ...options,
  })

  window.addEventListener(
    'pagehide',
    () => {
      try {
        detach()
      } finally {
        gesture.destroy()
      }
    },
    {
      once: true,
    },
  )
}
