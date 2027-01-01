import { normalizeTouch, INPUT_TYPE } from '@one-touch/core'
import type {
  GestureInstance,
  GestureInput,
  InputType,
  TouchPoint,
  TouchEventLike,
} from '@one-touch/core'
import { isIgnoredTarget, isOutsideTarget } from './filter.ts'
import type { createListeners } from './listeners.ts'
import type { BindGestureOptions, GestureTarget } from './types.ts'

/**
 * Identify contact retirement even for malformed samples.
 * @param type - Input phase.
 * @returns Whether the host has retired a contact.
 */
function isTerminal(type: InputType) {
  return type === INPUT_TYPE.end || type === INPUT_TYPE.cancel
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
 * Normalize the browser touch lists when pointer events are unavailable.
 * @param target - Touch surface.
 * @param gesture - Current session.
 * @param listeners - Shared teardown registry.
 * @param policy - Start and boundary filters for Touch Events.
 */
export function bindTouches(
  target: GestureTarget,
  gesture: GestureInstance,
  listeners: ReturnType<typeof createListeners>,
  policy: { resetClick: (() => void) | undefined; options: BindGestureOptions },
) {
  for (const type of Object.values(INPUT_TYPE)) {
    listeners.listen(target, `touch${type}`, event => {
      if (type === INPUT_TYPE.start) {
        policy.resetClick?.()

        if (isIgnoredTarget(target, event, policy.options.ignore)) {
          return
        }
      }

      if (!isTouch(event)) {
        if (isTerminal(type)) {
          gesture.cancel()
        }

        return
      }

      const previous = gesture.getState()?.points ?? []
      const input = scopeChanges(
        normalizeTouch(type, event, previous),
        previous,
      )

      if (!input) {
        return
      }

      if (shouldCancelOnLeave(target, input, policy.options)) {
        gesture.cancel()

        return
      }

      feedSample(gesture, input)
    })
  }
}

/**
 * Restrict changes to admitted contacts. Keep empty terminal samples for recovery.
 * @param input - Native snapshot with active contacts already scoped.
 * @param previous - Contacts accepted by this surface before the change.
 * @returns A scoped input or undefined when only unrelated contacts changed.
 */
function scopeChanges(input: GestureInput, previous: readonly TouchPoint[]) {
  if (input.type === INPUT_TYPE.start || !input.changedPoints.length) {
    return input
  }

  const changedPoints = input.changedPoints.filter(point =>
    previous.some(active => active.id === point.id),
  )

  if (!changedPoints.length) {
    return undefined
  }

  return changedPoints.length === input.changedPoints.length
    ? input
    : {
        ...input,
        changedPoints,
      }
}

/**
 * Check active positions and final coordinates of participating contacts.
 * @param target - Current DOM element.
 * @param input - Scoped active points and changes.
 * @param options - Binding policy for leaving the surface.
 * @returns Whether the gesture should be cancelled at the boundary.
 */
function shouldCancelOnLeave(
  target: GestureTarget,
  input: GestureInput,
  options: BindGestureOptions,
) {
  if (options.cancelOnLeave !== true) {
    return false
  }

  const isOutside = (point: TouchPoint) =>
    isOutsideTarget(target, point.x, point.y)

  return input.points.some(isOutside) || input.changedPoints.some(isOutside)
}

/**
 * Discard a rejected terminal sample when the browser has retired the contact.
 * A callback error after acceptance leaves the new frame intact.
 * @param gesture - Session bound to the browser surface.
 * @param input - Pointer or touch snapshot in viewport coordinates.
 */
export function feedSample(gesture: GestureInstance, input: GestureInput) {
  if (!isTerminal(input.type)) {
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
