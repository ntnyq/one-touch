import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

function bind(element: HTMLElement, ignore?: string) {
  let moves = 0
  let terminals = 0
  const gesture = createGesture({
    onInput(frame) {
      if (frame.type === 'move') {
        element.setAttribute('data-moves', String(++moves))
      }

      if (frame.type === 'end' || frame.type === 'cancel') {
        element.setAttribute('data-terminals', String(++terminals))
      }

      element.setAttribute('data-phase', frame.type)
    },
    onTap() {
      element.setAttribute('data-tap', 'yes')
      element.dispatchEvent(
        new CustomEvent('gesture-tap', {
          bubbles: true,
        }),
      )
    },
    onLongPress: () => element.setAttribute('data-held', 'yes'),
    onPanEnd: () => element.setAttribute('data-pan', 'end'),
  })
  const stop = bindGesture(element, gesture, {
    ...(ignore !== undefined
      ? {
          ignore,
        }
      : {}),
    preventClick: element.id === 'parent',
  })

  element.addEventListener('check', () => {
    element.setAttribute('data-active', String(Boolean(gesture.getState())))
  })
  window.addEventListener('pagehide', event => {
    if (!event.persisted) {
      stop()
      gesture.destroy()
    }
  })
}

for (const id of ['parent', 'nested', 'shadow', 'fallback']) {
  const surface = document.createElement('div')

  surface.id = id
  surface.style.cssText = 'width: 150px; height: 64px; touch-action: none'
  document.body.prepend(surface)
  bind(surface, id === 'shadow' ? 'button' : undefined)

  if (id === 'fallback') {
    surface.setPointerCapture = () => {
      surface.setAttribute('data-failed', 'yes')

      throw new Error('Capture rejected')
    }
    continue
  }

  const button = document.createElement('button')

  button.addEventListener('stop-release', () => {
    button.addEventListener('pointerup', event => event.stopPropagation())
  })
  button.innerHTML = '<span>Press</span>'
  button.addEventListener('click', () =>
    button.setAttribute('data-click', 'yes'),
  )

  if (id === 'shadow') {
    surface
      .attachShadow({
        mode: 'open',
      })
      .append(button)
  } else {
    surface.append(button)
  }

  if (id === 'nested') {
    const order: string[] = []

    surface.addEventListener('gesture-tap', event => {
      order.push(event.target === button ? 'child' : 'parent')
      surface.setAttribute('data-order', order.join(','))
    })
    bind(button)
  }
}

const host = document.createElement('div')
const closed = document.createElement('div')

host.id = 'closed'
closed.innerHTML = '<button style="width:120px;height:48px">Drag</button>'
host
  .attachShadow({
    mode: 'closed',
  })
  .append(closed)
document.body.prepend(host)
bind(closed)
host.addEventListener('check', () => {
  host.setAttribute('data-moves', closed.getAttribute('data-moves') ?? '0')
})

const shared = document.createElement('div')

shared.id = 'shared'
shared.style.cssText =
  'width: 120px; height: 48px; touch-action: pan-y !important'
document.body.prepend(shared)
const first = createGesture()
const second = createGesture({
  onInput: frame => shared.setAttribute('data-phase', frame.type),
})
const releaseFirst = bindGesture(shared, first, {
  touchAction: 'none',
})
const releaseSecond = bindGesture(shared, second, {
  touchAction: 'pan-x',
})

shared.addEventListener('release-first', releaseFirst)
shared.addEventListener('release-second', releaseSecond)
window.addEventListener(
  'pagehide',
  () => {
    releaseFirst()
    releaseSecond()
    first.destroy()
    second.destroy()
  },
  {
    once: true,
  },
)

const canvas = document.createElement('div')

canvas.id = 'continuous'
document.body.append(canvas)
const continuous = createGesture({
  pointerCancel: 'contact',
  pan: {
    resumeAfterMultiTouch: true,
  },
  onPinchCancel: () => canvas.setAttribute('data-pinch', 'cancel'),
  onPanEnd(event) {
    canvas.setAttribute('data-distance', String(event.movement.x))
  },
})
const stopContinuous = bindGesture(canvas, continuous)

window.addEventListener(
  'pagehide',
  () => {
    stopContinuous()
    continuous.destroy()
  },
  {
    once: true,
  },
)
