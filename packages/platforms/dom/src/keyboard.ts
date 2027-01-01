import { createListeners } from './listeners.ts'
import type { GestureTarget } from './types.ts'

/**
 * Host fields used to preserve editing and browser shortcuts without DOM types.
 */
interface KeyEvent {
  /**
   * Layout-aware key value.
   */
  key: string
  /**
   * Whether the key is held down.
   */
  repeat: boolean
  /**
   * Originating control.
   */
  target: unknown
  /**
   * Input method composition is active.
   */
  isComposing: boolean
  /**
   * Another handler consumed the key.
   */
  defaultPrevented: boolean
  /**
   * Alternate command modifier.
   */
  altKey: boolean
  /**
   * Control modifier.
   */
  ctrlKey: boolean
  /**
   * Platform command modifier.
   */
  metaKey: boolean
  /**
   * Selection modifier.
   */
  shiftKey: boolean
  /**
   * Suppress the native action for a handled key.
   */
  preventDefault(): void
}

/**
 * Validate the host payload before reading keyboard fields.
 * @param event - Value delivered by the generic event target.
 * @returns Whether the event supplies the keyboard fields required by the binding.
 */
function isKeyEvent(event: unknown): event is KeyEvent {
  return (
    typeof event === 'object'
    && event !== null
    && 'key' in event
    && typeof event.key === 'string'
    && 'preventDefault' in event
    && typeof event.preventDefault === 'function'
    && 'repeat' in event
    && typeof event.repeat === 'boolean'
  )
}

/**
 * Leave modified shortcuts, focus traversal and IME input to the host.
 * @param event - Keyboard event received by the binding.
 * @returns Whether to skip the gesture handler and preserve host behavior.
 */
function isReservedKey(event: KeyEvent) {
  return (
    event.defaultPrevented
    || event.isComposing
    || event.altKey
    || event.ctrlKey
    || event.metaKey
    || event.shiftKey
    || event.key === 'Tab'
  )
}

/**
 * Bind unmodified key presses directly on a focusable control. Leave Tab,
 * editing, composition, disabled controls and descendant events to the host.
 * @param target - Control with a name and focus behavior supplied by the caller.
 * @param handle - Return true to consume the key and prevent its default action.
 * @returns Idempotent listener cleanup.
 * @example
 * ```typescript
 * import { bindKeyboard } from '@one-touch/dom'
 * const control = document.createElement('button')
 * const detach = bindKeyboard(control, key => {
 *   if (key !== 'ArrowRight') return false
 *   control.scrollBy(10, 0)
 *   return true
 * })
 * detach()
 * ```
 */
export function bindKeyboard(
  target: GestureTarget,
  handle: (key: string, repeat: boolean) => boolean,
) {
  const listeners = createListeners()
  const control = target as GestureTarget & {
    isContentEditable?: boolean
    matches?: (selector: string) => boolean
  }

  return listeners.bind(() => {
    listeners.listen(target, 'keydown', event => {
      if (
        !isKeyEvent(event)
        || event.target !== target
        || isReservedKey(event)
        || control.isContentEditable === true
        || control.matches?.(
          'input, textarea, select, :disabled, [aria-disabled="true"]',
        ) === true
      ) {
        return
      }

      if (handle(event.key, event.repeat)) {
        event.preventDefault()
      }
    })
  })
}
