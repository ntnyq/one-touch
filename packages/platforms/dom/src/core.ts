import { INPUT_TYPE } from '@one-touch/core'
import type { GestureInstance, InputType, TouchPoint } from '@one-touch/core'
import { createCapture, isPointer } from './capture.ts'
import type { PointerSample } from './capture.ts'
import { POINTER_TYPE, POINTER_UPDATES } from './constants.ts'
import {
  PRIMARY_MASK,
  acceptsButton,
  isIgnoredTarget,
  isOutsideTarget,
  validateFilters,
} from './filter.ts'
import { createListeners, listenForInterruptions } from './listeners.ts'
import {
  applyPolicy,
  preventDefault,
  guardClicks,
  withSignal,
} from './policy.ts'
import { bindTouches, feedSample } from './touch.ts'
import type { GestureTarget, BindGestureOptions } from './types.ts'

/**
 * DOM button index for the secondary mouse button used by the context menu.
 */
const SECONDARY_BUTTON = 2

/**
 * Copy stylus axes only for pen input. Older devices report neutral values.
 * @param event - Browser sample before coordinate mapping.
 * @returns Detached viewport point.
 */
function toPointerPoint(event: PointerSample): TouchPoint {
  return {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    pressure: event.pressure,
    ...(event.pointerType === POINTER_TYPE.pen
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
 * @returns Raw samples, device tracking and contact cleanup callbacks.
 */
function createContacts(
  gesture: GestureInstance,
  release: (id: number) => void,
) {
  // Retain viewport samples for stationary fingers. Session points may already
  // have been transformed into scene coordinates.
  const pointers = new Map<number, TouchPoint>()

  const mice = new Set<number>()
  // Some pens always report zero. Require a pressed button before inferring
  // a missed release from a subsequent move.
  const pressedPens = new Set<number>()

  function remove(id: number) {
    pressedPens.delete(id)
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

  function interrupt(mouseOnly: boolean) {
    syncPointers()

    if (mouseOnly ? mice.size : pointers.size) {
      try {
        gesture.cancel()
      } finally {
        syncPointers()
      }
    }
  }

  return {
    interrupt,
    remove,
    pointers,
    mice,
    pressedPens,
    syncPointers,
    clear() {
      pressedPens.clear()
      mice.clear()
      pointers.clear()
    },
  }
}

/**
 * Build complete contact snapshots from individual pointer updates.
 * @param target - Element receiving pointer input.
 * @param gesture - Session supplying the current contact snapshot.
 * @param options - Mouse and surface boundary filters.
 * @returns Pointer event forwarding and capture cleanup.
 */
function createPointers(
  target: GestureTarget,
  gesture: GestureInstance,
  options: BindGestureOptions,
) {
  // A window listener can see a different path from a closed shadow root.
  // Deduplicate by event identity within this binding only.
  const forwarded = new WeakSet<object>()
  const { capture, release, clear } = createCapture(
    target,
    (type, event) => {
      forwarded.add(event)
      handle(type, event)
    },
    () => contacts.syncPointers(),
  )

  const contacts = createContacts(gesture, release)
  const { pointers, mice } = contacts

  function forward(type: InputType, event: PointerSample) {
    const point = toPointerPoint(event)
    const { id } = point

    if (type === INPUT_TYPE.end) {
      contacts.remove(id)
    } else if (type !== INPUT_TYPE.cancel) {
      if (type === INPUT_TYPE.start) {
        capture(event)

        if (event.pointerType === POINTER_TYPE.mouse) {
          mice.add(id)
        }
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

  const handle = createPointerHandler({
    target,
    gesture,
    contacts,
    options,
    forward,
  })

  return {
    handle(type: InputType, event: unknown) {
      if (!isPointer(event) || !forwarded.delete(event)) {
        handle(type, event)
      }
    },
    interruptMouse: () => contacts.interrupt(true),
    interrupt: () => contacts.interrupt(false),
    clear() {
      contacts.clear()
      clear()
    },
  }
}

/**
 * Convert a missing pen release into a scoped cancellation.
 * @param type - Phase reported by the browser.
 * @param event - Valid sample for an accepted pointer.
 * @param pressedPens - Active pens that have reported a pressed button.
 * @returns The phase to forward to the session.
 */
function resolvePointerPhase(
  type: InputType,
  event: PointerSample,
  pressedPens: Set<number>,
) {
  const { buttons, pointerId } = event

  if (type === INPUT_TYPE.move && buttons === 0 && pressedPens.has(pointerId)) {
    return INPUT_TYPE.cancel
  }

  if (
    (type === INPUT_TYPE.start || type === INPUT_TYPE.move)
    && event.pointerType === POINTER_TYPE.pen
    && buttons !== undefined
    && Number.isSafeInteger(buttons)
    && buttons > 0
  ) {
    pressedPens.add(pointerId)
  }

  return type
}

/**
 * Cancel a mouse drag when all allowed buttons have been released.
 * @param event - Movement sample from an active pointer.
 * @param mice - Identifiers recorded on mouse down.
 * @param mask - Allowed mouse buttons.
 * @returns Whether the host reports that no allowed button is down.
 */
function hasLostMouseButton(
  event: PointerSample,
  mice: ReadonlySet<number>,
  mask: number,
) {
  return (
    mice.has(event.pointerId)
    && typeof event.buttons === 'number'
    && Number.isFinite(event.buttons)
    && (event.buttons & mask) === 0
  )
}

/**
 * Ignore repeated downs, excluded mouse buttons and late capture loss.
 * @param type - Phase derived from the listener.
 * @param event - Incoming sample.
 * @param pointers - Contacts retained by this binding.
 * @param buttons - Allowed mouse buttons.
 * @returns Whether the event belongs to this session.
 */
function acceptsPointer(
  type: InputType,
  event: PointerSample,
  pointers: ReadonlyMap<number, TouchPoint>,
  buttons: number,
) {
  const known = pointers.has(event.pointerId)

  return type === INPUT_TYPE.start
    ? !known
        && (event.pointerType !== POINTER_TYPE.mouse
          || acceptsButton(event.button, buttons))
    : known
}

/**
 * Check host numbers before forwarding, keeping application errors observable.
 * @param event - Pointer sample with a known identifier.
 * @returns Whether coordinates and timestamp can form a frame.
 */
function isValidPointerSample(event: Partial<PointerSample>) {
  return (
    Number.isFinite(event.clientX)
    && Number.isFinite(event.clientY)
    && Number.isFinite(event.timeStamp)
    && (event.pressure === undefined || Number.isFinite(event.pressure))
    && (event.pointerType !== POINTER_TYPE.pen
      || [
        event.tiltX,
        event.tiltY,
        event.twist,
        event.tangentialPressure,
      ].every(value => value === undefined || Number.isFinite(value)))
  )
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
  if (options.signal?.aborted === true) {
    return () => undefined
  }

  validateFilters(target, options)
  const sessions = bindings.get(target) ?? new WeakSet<GestureInstance>()

  if (sessions.has(gesture)) {
    throw new Error('Gesture already bound to target')
  }

  bindings.set(target, sessions)
  sessions.add(gesture)

  try {
    return attachGestureListeners(target, gesture, options, () =>
      sessions.delete(gesture),
    )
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
function attachGestureListeners(
  target: GestureTarget,
  gesture: GestureInstance,
  options: BindGestureOptions,
  release: () => void,
) {
  const restore =
    options.touchAction === undefined
      ? undefined
      : applyPolicy(target, gesture, options.touchAction)
  const listeners = createListeners()
  const pointers = createPointers(target, gesture, options)

  const cleanup = [() => pointers.clear()]

  if (restore) {
    cleanup.push(restore)
  }

  const unbind = listeners.bind(
    () => {
      const resetClick =
        options.preventClick === true
          ? guardClicks(target, gesture, listeners, cleanup)
          : undefined

      registerInputListeners({
        target,
        gesture,
        listeners,
        pointers,
        options,
        resetClick,
      })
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

  return withSignal(options, unbind)
}

/**
 * Install exactly one input family on the bound surface.
 * @param binding - Target, session, listener registry and input policies.
 */
function registerInputListeners({
  target,
  gesture,
  listeners,
  pointers,
  options,
  resetClick,
}: {
  target: GestureTarget
  gesture: GestureInstance
  listeners: ReturnType<typeof createListeners>
  pointers: ReturnType<typeof createPointers>
  options: BindGestureOptions
  resetClick: (() => void) | undefined
}) {
  const allowed = options.pointerTypes && new Set(options.pointerTypes)

  /**
   * Map a native pointer event name to a gesture input phase.
   */
  function listenForPointerEvent(name: string, type: InputType) {
    listeners.listen(target, name, event => {
      if (type === INPUT_TYPE.start) {
        resetClick?.()

        if (
          (allowed && (!isPointer(event) || !allowed.has(event.pointerType)))
          || isIgnoredTarget(target, event, options.ignore)
        ) {
          return
        }
      }

      pointers.handle(type, event)
    })
  }

  if ('onpointerdown' in target) {
    listenForInterruptions(listeners, target.ownerDocument, pointers.interrupt)

    listenForMouse(target, listeners, pointers.interruptMouse, options)

    listenForPointerEvent('pointerdown', INPUT_TYPE.start)

    for (const [name, type] of Object.entries(POINTER_UPDATES)) {
      listenForPointerEvent(name, type)
    }

    listenForPointerEvent('lostpointercapture', INPUT_TYPE.cancel)
  } else {
    if (options.preventContextMenu === true) {
      listeners.listen(target, 'contextmenu', preventDefault)
    }

    if (allowed && !allowed.has(POINTER_TYPE.touch)) {
      return
    }

    listenForInterruptions(listeners, target.ownerDocument, () =>
      gesture.cancel(),
    )

    bindTouches(target, gesture, listeners, {
      resetClick,
      options,
    })
  }
}

/**
 * Apply admission and cancellation rules before forwarding a pointer.
 * @param binding - Session, contact cache and browser input policy.
 * @returns A handler that synchronizes capture after every dispatch.
 */
function createPointerHandler({
  target,
  gesture,
  contacts,
  options,
  forward,
}: {
  target: GestureTarget
  gesture: GestureInstance
  contacts: ReturnType<typeof createContacts>
  options: BindGestureOptions
  forward: (type: InputType, event: PointerSample) => void
}) {
  const { buttons = PRIMARY_MASK, cancelOnLeave } = options
  const { pointers, mice, syncPointers } = contacts

  /**
   * Synchronize tracked pointers before handling the input phase.
   */
  function handlePointerEvent(type: InputType, event: unknown) {
    syncPointers()

    try {
      if (isPointer(event)) {
        if (!acceptsPointer(type, event, pointers, buttons)) {
          return
        }

        if (
          (type === INPUT_TYPE.move && hasLostMouseButton(event, mice, buttons))
          || (cancelOnLeave === true
            && isOutsideTarget(target, event.clientX, event.clientY))
        ) {
          gesture.cancel()

          return
        }

        if (isValidPointerSample(event)) {
          forward(resolvePointerPhase(type, event, contacts.pressedPens), event)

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

  return handlePointerEvent
}

/**
 * End mouse capture on focus loss and on unhandled context menus.
 * @param target - Bound surface.
 * @param listeners - Listener owner for teardown.
 * @param interrupt - Cancel active mouse input.
 * @param options - Mouse admission and browser menu policy.
 */
function listenForMouse(
  target: GestureTarget,
  listeners: ReturnType<typeof createListeners>,
  interrupt: () => void,
  options: BindGestureOptions,
) {
  listeners.listen(target, 'contextmenu', event => {
    if (options.preventContextMenu === true) {
      preventDefault(event)

      // Some browsers dispatch contextmenu on secondary down, before dragging.
      if (acceptsButton(SECONDARY_BUTTON, options.buttons)) {
        return
      }
    }

    interrupt()
  })
  listeners.listen(target, 'blur', interrupt)
}
