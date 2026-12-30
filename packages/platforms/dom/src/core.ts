import { normalizeTouch, INPUT_TYPE } from '@one-touch/core'
import type {
  GestureInstance,
  InputType,
  TouchEventLike,
  TouchPoint,
} from '@one-touch/core'

/**
 * PointerEvent.button value for the primary mouse button.
 */
const PRIMARY_BUTTON = 0

/**
 * Browser operations used by the binding, independent of global DOM declarations.
 */
export interface GestureTarget {
  /**
   * Inline styles restored on cleanup.
   */
  readonly style: { touchAction: string }
  /**
   * Register a listener on this interaction area.
   */
  addEventListener(type: string, listener: (event: unknown) => void): void
  /**
   * Remove the same listener on cleanup.
   */
  removeEventListener(type: string, listener: (event: unknown) => void): void
  /**
   * Keep receiving events outside the element when supported.
   */
  setPointerCapture?(id: number): void
  /**
   * Drop capture when the session ends or the binding is removed.
   */
  releasePointerCapture?(id: number): void
}

/**
 * Options for a single browser interaction area.
 */
export interface BindGestureOptions {
  /**
   * Inline touch-action value. Omit to keep the element's CSS policy.
   */
  touchAction?: string
}

/**
 * Coordinates and button state supplied by pointer events.
 */
interface PointerSample extends Partial<NonNullable<TouchPoint['pen']>> {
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
 * Manage pointer capture independently of the gesture session.
 * @param target - Element receiving pointer events.
 * @returns Capture operations and cleanup for contacts dropped by a reset.
 */
function createCapture(target: GestureTarget) {
  const captured = new Set<number>()

  function release(id: number) {
    if (captured.delete(id)) {
      try {
        target.releasePointerCapture?.(id)
      } catch {
        // The browser may already have retired this pointer.
      }
    }
  }

  function capture(id: number) {
    try {
      if (target.setPointerCapture) {
        target.setPointerCapture(id)
        captured.add(id)
      }
    } catch {
      // Detached elements and inactive pointers can reject capture.
    }
  }

  function clear() {
    captured.forEach(release)
  }

  function sync(pointers: ReadonlyMap<number, TouchPoint>) {
    for (const capturedId of captured) {
      if (!pointers.has(capturedId)) {
        release(capturedId)
      }
    }
  }

  return {
    capture,
    release,
    clear,
    sync,
  }
}

/**
 * Copy stylus axes only for pen input. Older devices report neutral values.
 * @param event - Browser sample before coordinate mapping.
 * @returns Detached viewport point.
 */
function pointerPoint(event: PointerSample): TouchPoint {
  return {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    pressure: event.pressure,
    ...(event.pointerType === 'pen'
      ? {
          pen: {
            tiltX: event.tiltX ?? 0,
            tiltY: event.tiltY ?? 0,
            twist: event.twist ?? 0,
            tangentialPressure: event.tangentialPressure ?? 0,
          },
        }
      : {}),
  }
}

/**
 * Build complete contact snapshots from individual pointer updates.
 * @param target - Element receiving pointer input.
 * @param gesture - Session supplying the current contact snapshot.
 * @returns Pointer event forwarding and capture cleanup.
 */
function createPointers(target: GestureTarget, gesture: GestureInstance) {
  const { capture, release, clear, sync } = createCapture(target)

  // Retain viewport samples for stationary fingers. Session points may already
  // have been transformed into scene coordinates.
  const pointers = new Map<number, TouchPoint>()

  function syncPointers() {
    // Read the session each time so reset and disable also discard old contacts.
    const active = gesture.getState()?.points ?? []

    for (const id of pointers.keys()) {
      if (!active.some(point => point.id === id)) {
        pointers.delete(id)
      }
    }

    sync(pointers)
  }

  function handle(type: InputType, event: PointerSample) {
    const id = event.pointerId

    syncPointers()

    if (type === INPUT_TYPE.start) {
      if (
        pointers.has(id)
        || (event.pointerType === 'mouse' && event.button !== PRIMARY_BUTTON)
      ) {
        return
      }

      capture(id)
    } else if (!pointers.has(id)) {
      // Includes the automatic lostpointercapture following pointerup.
      return
    }

    const point = pointerPoint(event)

    if (type === INPUT_TYPE.cancel) {
      clear()
    } else if (type === INPUT_TYPE.end) {
      pointers.delete(id)
      release(id)
    } else {
      pointers.set(id, point)
    }

    gesture.feed({
      type,
      points: [...pointers.values()],
      changedPoints: [point],
      timeStamp: event.timeStamp,
      rawEvent: event,
    })

    if (!gesture.getState()) {
      pointers.clear()
      clear()
    }
  }

  return {
    handle,
    clear() {
      pointers.clear()
      clear()
    },
  }
}

/**
 * Identify the pointer event family before accessing pointer coordinates.
 * @param event - Value delivered by a pointer listener.
 * @returns Whether the event carries a pointer identifier.
 */
function isPointer(event: unknown): event is PointerSample {
  return typeof event === 'object' && event !== null && 'pointerId' in event
}

/**
 * Identify touch snapshots delivered by the fallback listeners.
 * @param event - Value delivered by a touch listener.
 * @returns Whether both contact lists are present.
 */
function isTouch(event: unknown): event is TouchEventLike {
  return (
    typeof event === 'object'
    && event !== null
    && 'touches' in event
    && 'changedTouches' in event
  )
}

/**
 * Bind one session to a browser element using exactly one input source.
 * @param target - Element receiving pointer or touch events.
 * @param gesture - Caller-owned session, reset silently on unbind.
 * @param options - Optional browser scrolling policy.
 * @returns Idempotent cleanup function. Destroy the session separately on unmount.
 * @example
 * ```typescript
 * import { createGesture } from 'one-touch'
 * import { bindGesture } from 'one-touch/dom'
 * const gesture = createGesture()
 * const unbind = bindGesture(document.body, gesture, { touchAction: 'pan-y' })
 * unbind()
 * gesture.destroy()
 * ```
 */
export function bindGesture(
  target: GestureTarget,
  gesture: GestureInstance,
  options: BindGestureOptions = {},
) {
  const { style } = target
  const previous = style.touchAction
  const listeners = new Map<string, (event: unknown) => void>()
  const pointers = createPointers(target, gesture)

  if (options.touchAction !== undefined) {
    style.touchAction = options.touchAction
  }

  function listen(name: string, listener: (event: unknown) => void) {
    listeners.set(name, listener)
    target.addEventListener(name, listener)
  }

  function createPointerHandler(type: InputType) {
    return (event: unknown) => {
      if (isPointer(event)) {
        pointers.handle(type, event)
      }
    }
  }

  if ('onpointerdown' in target) {
    listen('pointerdown', createPointerHandler(INPUT_TYPE.start))
    listen('pointermove', createPointerHandler(INPUT_TYPE.move))
    listen('pointerup', createPointerHandler(INPUT_TYPE.end))
    listen('pointercancel', createPointerHandler(INPUT_TYPE.cancel))
    listen('lostpointercapture', createPointerHandler(INPUT_TYPE.cancel))
  } else {
    for (const type of Object.values(INPUT_TYPE)) {
      listen(`touch${type}`, event => {
        if (!isTouch(event)) {
          return
        }

        gesture.feed(
          normalizeTouch(type, event, gesture.getState()?.points ?? []),
        )
      })
    }
  }

  return () => {
    if (!listeners.size) {
      return
    }

    for (const [name, listener] of listeners) {
      target.removeEventListener(name, listener)
    }

    listeners.clear()
    pointers.clear()

    // Restore the element even if a custom recognizer throws during reset.
    if (options.touchAction !== undefined) {
      style.touchAction = previous
    }

    gesture.reset()
  }
}
