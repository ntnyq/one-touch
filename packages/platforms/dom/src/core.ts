import { normalizeTouch, INPUT_TYPE } from '@one-touch/core'
import type {
  GestureInput,
  GestureInstance,
  InputType,
  TouchEventLike,
  TouchPoint,
} from '@one-touch/core'
import { createListeners } from './listeners.ts'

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
   * @param type - Browser event name.
   * @param listener - Receives the original host event.
   * @param options - Optional passive policy for wheel input.
   * @example
   * ```typescript
   * import type { GestureTarget } from 'one-touch/dom'
   * const target: GestureTarget = document.body
   * target.addEventListener('wheel', console.log, { passive: true })
   * target.removeEventListener('wheel', console.log)
   * ```
   */
  addEventListener(
    type: string,
    listener: (event: unknown) => void,
    options?: { passive?: boolean },
  ): void
  /**
   * Hosting window for mouse interruption when focus leaves the page.
   */
  readonly ownerDocument?: {
    readonly defaultView: Pick<
      GestureTarget,
      'addEventListener' | 'removeEventListener'
    > | null
  }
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

  return {
    capture,
    release,
    clear,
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
 * Reconcile locally captured contacts with the session after external resets.
 * @param gesture - Source of live contact identifiers.
 * @param release - Drop capture when an identifier disappears.
 * @returns Raw viewport samples, mouse identifiers and a synchronization callback.
 */
function createContacts(
  gesture: GestureInstance,
  release: (id: number) => void,
) {
  // Retain viewport samples for stationary fingers. Session points may already
  // have been transformed into scene coordinates.
  const pointers = new Map<number, TouchPoint>()

  const mice = new Set<number>()

  function remove(id: number) {
    mice.delete(id)
    pointers.delete(id)
    release(id)
  }

  function syncPointers() {
    // Read the session each time so reset and disable also discard old contacts.
    const active = gesture.getState()?.points ?? []

    for (const id of pointers.keys()) {
      if (!active.some(point => point.id === id)) {
        remove(id)
      }
    }
  }

  function interruptMouse() {
    syncPointers()

    if (mice.size) {
      try {
        gesture.cancel()
      } finally {
        syncPointers()
      }
    }
  }

  return {
    interruptMouse,
    remove,
    pointers,
    mice,
    syncPointers,
  }
}

/**
 * Discard a rejected terminal sample when the browser has retired the contact.
 * A callback error after acceptance leaves the new frame intact.
 * @param gesture - Session bound to the browser surface.
 * @param input - Pointer or touch snapshot in viewport coordinates.
 */
function feedSample(gesture: GestureInstance, input: GestureInput) {
  if (input.type !== INPUT_TYPE.end && input.type !== INPUT_TYPE.cancel) {
    gesture.feed(input)

    return
  }

  const before = gesture.getState()

  try {
    gesture.feed(input)
  } catch (error) {
    if (before && gesture.getState() === before) {
      gesture.reset()
    }

    throw error
  }
}

/**
 * Build complete contact snapshots from individual pointer updates.
 * @param target - Element receiving pointer input.
 * @param gesture - Session supplying the current contact snapshot.
 * @returns Pointer event forwarding and capture cleanup.
 */
function createPointers(target: GestureTarget, gesture: GestureInstance) {
  const { capture, release, clear } = createCapture(target)

  const contacts = createContacts(gesture, release)
  const { pointers, mice, syncPointers } = contacts

  function handle(type: InputType, event: unknown) {
    syncPointers()

    try {
      if (isPointer(event)) {
        if (!acceptsPointer(type, event, pointers)) {
          return
        }

        if (type === INPUT_TYPE.move && lostPrimaryButton(event, mice)) {
          gesture.cancel()

          return
        }

        if (validSample(event)) {
          forward(type, event)

          return
        }
      }

      if (type === INPUT_TYPE.end || type === INPUT_TYPE.cancel) {
        gesture.cancel()
      }
    } finally {
      // Managers reset on errors. Bare sessions may retain accepted contacts.
      syncPointers()
    }
  }

  function forward(type: InputType, event: PointerSample) {
    const point = pointerPoint(event)
    const { id } = point

    if (type === INPUT_TYPE.end) {
      contacts.remove(id)
    } else if (type !== INPUT_TYPE.cancel) {
      if (type === INPUT_TYPE.start) {
        if (event.pointerType === 'mouse') {
          mice.add(id)
        }

        capture(id)
      }

      pointers.set(id, point)
    }

    feedSample(gesture, {
      type,
      points: [...pointers.values()],
      changedPoints: [point],
      timeStamp: event.timeStamp,
      rawEvent: event,
    })
  }

  return {
    handle,
    interruptMouse: contacts.interruptMouse,
    clear() {
      mice.clear()
      pointers.clear()
      clear()
    },
  }
}

/**
 * A missed mouseup can leave secondary buttons held. Bit zero tracks primary.
 * @param event - Movement sample from an active pointer.
 * @param mice - Identifiers recorded on mouse down.
 * @returns Whether the host explicitly reports a released primary button.
 */
function lostPrimaryButton(event: PointerSample, mice: ReadonlySet<number>) {
  return (
    mice.has(event.pointerId)
    && typeof event.buttons === 'number'
    && Number.isFinite(event.buttons)
    && (event.buttons & 1) === 0
  )
}

/**
 * Ignore repeated downs, secondary mouse buttons and late capture loss.
 * @param type - Phase derived from the listener.
 * @param event - Incoming sample.
 * @param pointers - Contacts retained by this binding.
 * @returns Whether the event belongs to this session.
 */
function acceptsPointer(
  type: InputType,
  event: PointerSample,
  pointers: ReadonlyMap<number, TouchPoint>,
) {
  const known = pointers.has(event.pointerId)

  return type === INPUT_TYPE.start
    ? !known
        && (event.pointerType !== 'mouse' || event.button === PRIMARY_BUTTON)
    : known
}

/**
 * Check host numbers before forwarding, keeping application errors observable.
 * @param event - Pointer sample with a known identifier.
 * @returns Whether coordinates and timestamp can form a frame.
 */
function validSample(event: Partial<PointerSample>) {
  return (
    Number.isFinite(event.clientX)
    && Number.isFinite(event.clientY)
    && Number.isFinite(event.timeStamp)
    && (event.pressure === undefined || Number.isFinite(event.pressure))
    && (event.pointerType !== 'pen'
      || [
        event.tiltX,
        event.tiltY,
        event.twist,
        event.tangentialPressure,
      ].every(value => value === undefined || Number.isFinite(value)))
  )
}

/**
 * Identify the pointer event family before accessing pointer coordinates.
 * @param event - Value delivered by a pointer listener.
 * @returns Whether the event carries a pointer identifier.
 */
function isPointer(event: unknown): event is PointerSample {
  return (
    typeof event === 'object'
    && event !== null
    && 'pointerId' in event
    && Number.isFinite(event.pointerId)
  )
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
 * Explicit policies in binding order for each element.
 */
const policies = new WeakMap<
  GestureTarget,
  {
    initial: string
    written: string
    owners: { value: string }[]
  }
>()

/**
 * Preserve external edits and restore the newest surviving policy.
 * @param target - Element sharing the inline style.
 * @param value - Explicit touch-action policy.
 * @returns Cleanup for this binding only.
 */
function applyPolicy(target: GestureTarget, value: string) {
  const { style } = target
  let state = policies.get(target)

  if (!state || state.written !== style.touchAction) {
    state = {
      initial: style.touchAction,
      written: style.touchAction,
      owners: [],
    }
    policies.set(target, state)
  }

  const owner = {
    value,
  }

  style.touchAction = value
  state.owners.push(owner)
  state.written = style.touchAction

  return () => {
    if (policies.get(target) !== state) {
      return
    }

    const index = state.owners.indexOf(owner)

    state.owners.splice(index, 1)

    if (index !== state.owners.length) {
      return
    }

    if (!state.owners.length || style.touchAction !== state.written) {
      policies.delete(target)
    }

    if (style.touchAction === state.written) {
      style.touchAction = state.owners.at(-1)?.value ?? state.initial
      state.written = style.touchAction
    }
  }
}

/**
 * Reserve each target and session pair before invoking host registration code.
 */
const bindings = new WeakMap<GestureTarget, WeakSet<GestureInstance>>()

/**
 * Bind one session to a browser element using exactly one input source.
 * @throws If this session is already bound to the element.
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
 * try {
 *   unbind()
 * } finally {
 *   gesture.destroy()
 * }
 * ```
 */
export function bindGesture(
  target: GestureTarget,
  gesture: GestureInstance,
  options: BindGestureOptions = {},
) {
  const sessions = bindings.get(target) ?? new WeakSet<GestureInstance>()

  if (sessions.has(gesture)) {
    throw new Error('Gesture already bound to target')
  }

  bindings.set(target, sessions)
  sessions.add(gesture)

  try {
    return attach(target, gesture, options, () => sessions.delete(gesture))
  } catch (error) {
    sessions.delete(gesture)

    throw error
  }
}

/**
 * Install the input family and release its reservation with the listeners.
 * @param target - Browser element receiving the events.
 * @param gesture - Session reserved for this binding.
 * @param options - Scrolling policy for the element.
 * @param release - Remove only this session from the target registry.
 * @returns Idempotent listener cleanup.
 */
function attach(
  target: GestureTarget,
  gesture: GestureInstance,
  options: BindGestureOptions,
  release: () => void,
) {
  const restore =
    options.touchAction === undefined
      ? undefined
      : applyPolicy(target, options.touchAction)
  const listeners = createListeners()
  const pointers = createPointers(target, gesture)

  function listenPointer(name: string, type: InputType) {
    listeners.listen(target, name, event => pointers.handle(type, event))
  }

  const cleanup = [() => pointers.clear()]

  if (restore) {
    cleanup.push(restore)
  }

  return listeners.bind(
    () => {
      const host = target.ownerDocument?.defaultView

      if ('onpointerdown' in target) {
        listeners.listen(target, 'contextmenu', pointers.interruptMouse)
        listeners.listen(target, 'blur', pointers.interruptMouse)

        if (host) {
          listeners.listen(host, 'blur', pointers.interruptMouse)
        }

        listenPointer('pointerdown', INPUT_TYPE.start)
        listenPointer('pointermove', INPUT_TYPE.move)
        listenPointer('pointerup', INPUT_TYPE.end)
        listenPointer('pointercancel', INPUT_TYPE.cancel)
        listenPointer('lostpointercapture', INPUT_TYPE.cancel)
      } else {
        for (const type of Object.values(INPUT_TYPE)) {
          listeners.listen(target, `touch${type}`, event => {
            if (!isTouch(event)) {
              if (type === INPUT_TYPE.end || type === INPUT_TYPE.cancel) {
                gesture.cancel()
              }

              return
            }

            feedSample(
              gesture,
              normalizeTouch(type, event, gesture.getState()?.points ?? []),
            )
          })
        }
      }
    },
    cleanup,
    () => {
      try {
        gesture.reset()
      } finally {
        release()
      }
    },
  )
}
