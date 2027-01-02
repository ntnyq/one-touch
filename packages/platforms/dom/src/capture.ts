import { INPUT_TYPE } from '@one-touch/core'
import type { InputType, TouchPoint } from '@one-touch/core'
import { POINTER_TYPE, POINTER_UPDATES } from './constants.ts'
import { getEventPath } from './filter.ts'
import { createListeners } from './listeners.ts'
import type { GestureTarget } from './types.ts'

/**
 * Number of bindings sharing each native capture on an element.
 */
const captureOwners = new WeakMap<GestureTarget, Map<number, number>>()

/**
 * Coordinates and button state supplied by pointer events.
 */
export interface PointerSample extends Partial<NonNullable<TouchPoint['pen']>> {
  /**
   * Identifier stable until release or cancellation.
   */
  pointerId: number
  /**
   * Device category used to filter mouse buttons.
   */
  pointerType: string
  /**
   * Changed button, zero for primary mouse down.
   */
  button: number
  /**
   * Bit mask of held buttons when reported by the host.
   */
  buttons?: number
  /**
   * Horizontal viewport position in CSS pixels.
   */
  clientX: number
  /**
   * Vertical viewport position in CSS pixels.
   */
  clientY: number
  /**
   * Normalized device pressure, including zero on release.
   */
  pressure: number
  /**
   * Event time in milliseconds.
   */
  timeStamp: number
}

/**
 * Track each binding's share of the element's native pointer captures.
 * @param target - Element that owns the browser capture.
 * @returns Local identifiers and operations on the shared counts.
 */
function createCaptureOwner(target: GestureTarget) {
  const captured = new Set<number>()
  const owners = captureOwners.get(target) ?? new Map<number, number>()

  captureOwners.set(target, owners)

  /**
   * Share native capture until the final binding retires this pointer.
   * @param id - Active pointer identifier.
   * @returns Whether this binding now owns capture.
   */
  function acquire(id: number) {
    const count = owners.get(id) ?? 0

    if (!count && !tryCapture(target, id)) {
      return false
    }

    captured.add(id)
    owners.set(id, count + 1)

    return true
  }

  /**
   * Release native capture only when the last binding stops tracking the pointer.
   * @param id - Pointer retiring from this binding.
   */
  function drop(id: number) {
    if (captured.delete(id)) {
      const count = owners.get(id) ?? 0

      if (count > 1) {
        owners.set(id, count - 1)

        return
      }

      owners.delete(id)

      try {
        target.releasePointerCapture?.(id)
      } catch {
        // The browser may already have retired this pointer.
      }
    }
  }

  return {
    captured,
    acquire,
    drop,
  }
}

/**
 * Manage pointer capture independently of the gesture session.
 * @param target - Element receiving pointer events.
 * @param handle - Forward updates observed by the window before descendants can stop propagation.
 * @param sync - Discard contacts reset by the application before requesting capture again.
 * @returns Capture operations and cleanup for contacts dropped by a reset.
 */
export function createCapture(
  target: GestureTarget,
  handle: (type: InputType, event: PointerSample) => void,
  sync: () => void,
) {
  const watched = new Set<number>()
  let detach: (() => void) | undefined
  const { captured, acquire, drop } = createCaptureOwner(target)

  function release(id: number) {
    if (watched.delete(id) && !watched.size) {
      const stop = detach

      detach = undefined
      stop?.()
    }

    drop(id)
  }

  function capture(event: PointerSample) {
    const id = event.pointerId
    const origin =
      getEventPath(event)?.[0] ?? ('target' in event ? event.target : undefined)

    // Register in pointerdown bubbling order so a child processes updates
    // before its parent, including when only the child holds capture.
    detach ??= listenForUpdates(target, watched, handle, enterFrame)
    watched.add(id)

    // Capturing a descendant's press redirects its release and native click.
    if (origin === undefined || origin === target) {
      acquire(id)
    }
  }

  function enterFrame(event: PointerSample) {
    const id = event.pointerId

    sync()

    if (!watched.has(id) || captured.has(id)) {
      return
    }

    // The child document will receive the release unless capture succeeds.
    if (!acquire(id)) {
      handle(INPUT_TYPE.cancel, event)
    }
  }

  function clear() {
    captured.forEach(release)
    watched.forEach(release)
  }

  return {
    capture,
    release,
    clear,
  }
}

/**
 * Identify the pointer event family before accessing pointer coordinates.
 * @param event - Value delivered by a pointer listener.
 * @returns Whether the event carries a pointer identifier.
 */
export function isPointer(event: unknown): event is PointerSample {
  return (
    typeof event === 'object'
    && event !== null
    && 'pointerId' in event
    && Number.isFinite(event.pointerId)
  )
}

/**
 * Share one set of temporary window listeners across watched contacts.
 * @param target - Surface used for exits when no window is available.
 * @param watched - Contacts that require window tracking.
 * @param handle - Dispatch a move, release or cancellation.
 * @param enterFrame - Secure capture before the pointer crosses documents.
 * @returns Cleanup for the final contact or unbind.
 */
function listenForUpdates(
  target: GestureTarget,
  watched: ReadonlySet<number>,
  handle: (type: InputType, event: PointerSample) => void,
  enterFrame: (event: PointerSample) => void,
) {
  const host = target.ownerDocument?.defaultView
  const listeners = createListeners()

  return listeners.bind(() => {
    listeners.listen(
      host ?? target,
      'pointerout',
      event => {
        if (!isPointer(event) || !watched.has(event.pointerId)) {
          return
        }

        // A pen can leave proximity without a final pointerup. Ignore transitions
        // between elements, including those caused by a change of capture.
        if (
          event.pointerType === POINTER_TYPE.pen
          && event.buttons === 0
          && (!('relatedTarget' in event) || event.relatedTarget == null)
        ) {
          handle(INPUT_TYPE.cancel, event)
        } else if (entersFrame(event)) {
          enterFrame(event)
        }
      },
      {
        capture: true,
      },
    )

    // The surface already receives move, up and cancel through its permanent listeners.
    if (!host) {
      return
    }

    for (const [name, type] of Object.entries(POINTER_UPDATES)) {
      listeners.listen(
        host,
        name,
        event => {
          if (isPointer(event) && watched.has(event.pointerId)) {
            handle(type, event)
          }
        },
        {
          capture: true,
        },
      )
    }
  })
}

/**
 * Check the pending capture override when the browser exposes it. A call
 * without active buttons can return normally without establishing capture.
 * @param target - Surface requesting capture.
 * @param id - Active pointer identifier.
 * @returns Whether the host accepted the request.
 */
function tryCapture(target: GestureTarget, id: number) {
  if (!target.setPointerCapture) {
    return false
  }

  try {
    target.setPointerCapture(id)

    return !canCheckCapture(target) || target.hasPointerCapture(id)
  } catch {
    return false
  }
}

/**
 * Detect capture verification on DOM elements and custom hosts.
 * @param target - Surface requesting capture.
 * @returns Whether pending capture can be queried.
 */
function canCheckCapture(
  target: GestureTarget,
): target is GestureTarget & { hasPointerCapture(id: number): boolean } {
  return (
    'hasPointerCapture' in target
    && typeof target.hasPointerCapture === 'function'
  )
}

/**
 * Identify a transition into an embedded document without accessing its contents.
 * @param event - Outgoing pointer event from the current document.
 * @returns Whether the destination is a frame element.
 */
function entersFrame(event: PointerSample) {
  const next = 'relatedTarget' in event ? event.relatedTarget : undefined

  return (
    typeof next === 'object'
    && next !== null
    && 'localName' in next
    && (next.localName === 'iframe' || next.localName === 'frame')
  )
}
