import type { GestureInstance, TouchPoint } from 'one-touch'
import { bindKeyboard } from 'one-touch/dom'
import { getArrowDelta } from './keyboard'

/**
 * Simulate one touch while Space is held without interrupting a pointer session.
 * @param node - Surface whose center anchors the initial contact.
 * @param gesture - Manager receiving the simulated frames.
 * @returns Keyboard press, release and cancellation callbacks.
 */
function createKeyboardContact(node: HTMLElement, gesture: GestureInstance) {
  let point: TouchPoint | undefined

  function release(type: 'cancel' | 'end') {
    if (!point) {
      return
    }

    const previous = point

    point = undefined
    gesture.feed({
      type,
      timeStamp: performance.now(),
      points: [],
      changedPoints: [previous],
    })
  }

  function cancel() {
    release('cancel')
  }

  function handleKey(key: string, repeat: boolean) {
    if (key === 'Escape' && point) {
      cancel()

      return true
    }

    const delta = getArrowDelta(key)
    const start = key === ' '

    if (start) {
      if (repeat || point || gesture.getState()) {
        return true
      }

      const bounds = node.getBoundingClientRect()

      point = {
        id: -1,
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2,
      }
    } else if (delta && point) {
      point = {
        id: point.id,
        x: point.x + delta.x,
        y: point.y + delta.y,
      }
    } else {
      return false
    }

    gesture.feed({
      type: start ? 'start' : 'move',
      timeStamp: performance.now(),
      points: [point],
      changedPoints: [point],
    })

    return true
  }

  return {
    handleKey,
    cancel,
    release,
  }
}

/**
 * Cancel a keyboard contact before pointer input or a change of focus.
 * @param node - Focusable live inspector surface.
 * @param gesture - Manager shared with the surface binding.
 * @returns Cleanup for listeners and any pending contact.
 */
export function bindLiveKeyboard(node: HTMLElement, gesture: GestureInstance) {
  const { handleKey, cancel, release } = createKeyboardContact(node, gesture)
  const controller = new AbortController()
  const { signal } = controller

  const detach = bindKeyboard(node, handleKey)

  node.addEventListener(
    'keyup',
    event => {
      if (event.key === ' ') {
        release('end')
      }
    },
    {
      signal,
    },
  )
  node.addEventListener('blur', cancel, {
    signal,
  })
  window.addEventListener('blur', cancel, {
    signal,
  })
  document.addEventListener('visibilitychange', cancel, {
    signal,
  })
  node.addEventListener('pointerdown', cancel, {
    signal,
    capture: true,
  })
  node.addEventListener('touchstart', cancel, {
    signal,
    capture: true,
  })

  return () => {
    controller.abort()
    detach()
    cancel()
  }
}
