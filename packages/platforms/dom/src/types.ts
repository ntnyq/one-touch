import type { SCROLL_PROPERTY } from './constants.ts'

/**
 * DOM offset property read and written by the scroll adapters.
 */
export type ScrollProperty =
  (typeof SCROLL_PROPERTY)[keyof typeof SCROLL_PROPERTY]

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
    options?: { passive?: boolean; capture?: boolean },
  ): void
  /**
   * Owner document and window for pointer updates and cancellation on blur, pagehide or document hiding.
   */
  readonly ownerDocument?: {
    readonly defaultView: Pick<
      GestureTarget,
      'addEventListener' | 'removeEventListener'
    > | null
  }
  /**
   * Remove the same listener on cleanup.
   * @param type - Event name used during registration.
   * @param listener - Original callback reference.
   * @param options - Capture mode matching the registration.
   * @example
   * ```typescript
   * import type { GestureTarget } from 'one-touch/dom'
   * const target: GestureTarget = document.body
   * target.addEventListener('click', console.log)
   * target.removeEventListener('click', console.log)
   * ```
   */
  removeEventListener(
    type: string,
    listener: (event: unknown) => void,
    options?: { capture?: boolean },
  ): void
  /**
   * Keep receiving events outside the element when supported.
   * @param id - Active pointer identifier supplied by the browser.
   * @example
   * ```typescript
   * import type { GestureTarget } from 'one-touch/dom'
   * const target: GestureTarget = document.body
   * document.body.addEventListener('pointerdown', event => {
   *   target.setPointerCapture?.(event.pointerId)
   * })
   * ```
   */
  setPointerCapture?(id: number): void
  /**
   * Drop capture when the session ends or the binding is removed.
   * @param id - Active pointer identifier supplied by the browser.
   * @example
   * ```typescript
   * import type { GestureTarget } from 'one-touch/dom'
   * const target: GestureTarget = document.body
   * document.body.addEventListener('pointerup', event => {
   *   target.releasePointerCapture?.(event.pointerId)
   * })
   * ```
   */
  releasePointerCapture?(id: number): void
}

/**
 * Options for a single browser interaction area.
 */
export interface BindGestureOptions {
  /**
   * Inline CSS value or 'compute' for enabled plugins. Omit to keep the element's CSS policy.
   */
  touchAction?: string
  /**
   * Allowed pointer types at contact start. Touch Events use "touch".
   * Omit to accept every device.
   */
  pointerTypes?: readonly string[]
  /**
   * Allowed mouse buttons as a bit mask from 0 to 31. Zero excludes mice.
   * @default 1
   */
  buttons?: number
  /**
   * Skip matching descendants on the visible event path, including open shadow roots, or skip presses when the predicate returns true.
   */
  ignore?: string | ((event: unknown) => boolean)
  /**
   * Cancel the session when a tracked point moves or lifts outside the target bounds.
   * @default false
   */
  cancelOnLeave?: boolean
  /**
   * Suppress the next pointer click after panEnd. Requires a manager with pan.
   * @default false
   */
  preventClick?: boolean
  /**
   * Prevent the browser context menu on this surface.
   * @default false
   */
  preventContextMenu?: boolean
  /**
   * Detach when an AbortSignal aborts, including before installation.
   */
  signal?: {
    /**
     * Whether the owner already requested teardown.
     */
    readonly aborted: boolean
    /**
     * Register the binding cleanup.
     */
    addEventListener(type: 'abort', listener: () => void): void
    /**
     * Drop the cleanup on manual unbind.
     */
    removeEventListener(type: 'abort', listener: () => void): void
  }
}
