import { POINTER_TYPE } from './constants.ts'
import { createListeners } from './listeners.ts'
import type { GestureTarget } from './types.ts'

/**
 * CSS pixels per pixel, line or page, assuming 16 pixels per line and 50 lines per page.
 */
const WHEEL_DELTA_UNITS = [1, 16, 800] as const

/**
 * Vertical travel in CSS pixels for a one-unit change in the natural logarithm of scale.
 */
const ZOOM_PIXELS_PER_LOG_UNIT = 100

/**
 * Browser listener policy for wheel and trackpad input.
 */
export interface WheelOptions {
  /**
   * Set false to allow preventDefault on cancelable samples.
   * @default true
   */
  passive?: boolean
}

/**
 * Listen for native wheel deltas with passive scrolling by default.
 * @param target - Element receiving wheel events.
 * @param listener - Read deltaMode before interpreting deltaX and deltaY.
 * @param options - Wheel listener policy.
 * @returns A listener cleanup function.
 * @example
 * ```typescript
 * import { bindWheel } from 'one-touch/dom'
 * const stop = bindWheel(document.body, event => console.log(event.deltaY))
 * stop()
 * ```
 */
export function bindWheel(
  target: GestureTarget,
  listener: (event: WheelSample) => void,
  options: WheelOptions = {},
) {
  /**
   * Forward valid wheel events to the listener.
   */
  const handleWheelEvent = (event: unknown) => {
    if (isWheelEvent(event)) {
      listener(event)
    }
  }

  const { listen, bind } = createListeners()

  return bind(() =>
    listen(target, 'wheel', handleWheelEvent, {
      passive: options.passive ?? true,
    }),
  )
}

/**
 * Observe mouse and pen proximity without creating touch sessions.
 * @param target - Element to observe.
 * @param listener - Receives entry and exit state and viewport coordinates.
 * @returns A listener cleanup function.
 * @example
 * ```typescript
 * import { bindHover } from 'one-touch/dom'
 * const stop = bindHover(document.body, isInside => console.log(isInside))
 * stop()
 * ```
 */
export function bindHover(
  target: GestureTarget,
  listener: (isInside: boolean, event: HoverSample) => void,
) {
  const supportsPointerEvents = 'onpointerdown' in target
  const enter = supportsPointerEvents ? 'pointerenter' : 'mouseenter'
  const leave = supportsPointerEvents ? 'pointerleave' : 'mouseleave'

  /**
   * Handle only the configured enter and leave events.
   */
  function handleHoverEvent(event: unknown) {
    if (
      !isHoverEvent(event)
      || (event.type !== enter && event.type !== leave)
    ) {
      return
    }

    const sample = event

    if (sample.pointerType !== POINTER_TYPE.touch) {
      listener(sample.type === enter, sample)
    }
  }

  const { listen, bind } = createListeners()

  return bind(() => {
    listen(target, enter, handleHoverEvent)
    listen(target, leave, handleHoverEvent)
  })
}

/**
 * Native viewport coordinates shared by mouse and pointer events.
 */
interface ClientPosition {
  /**
   * Horizontal CSS pixels.
   */
  readonly clientX: number
  /**
   * Vertical CSS pixels.
   */
  readonly clientY: number
}

/**
 * Wheel motion in the platform's original units.
 */
export interface WheelSample extends ClientPosition {
  /**
   * Zero for pixels, one for lines, two for pages.
   */
  readonly deltaMode: number
  /**
   * Horizontal scroll delta.
   */
  readonly deltaX: number
  /**
   * Vertical scroll delta.
   */
  readonly deltaY: number
  /**
   * Whether Control is pressed.
   */
  readonly ctrlKey: boolean
  /**
   * Whether the host permits cancellation of this sample.
   */
  readonly cancelable?: boolean
  /**
   * Request cancellation on a cancelable native wheel event.
   * @example
   * ```typescript
   * import { bindTrackpad } from 'one-touch/dom'
   * const stop = bindTrackpad(document.body, (_, event) => {
   *   if (event.cancelable) event.preventDefault?.()
   * }, { passive: false })
   * stop()
   * ```
   */
  preventDefault?(): void
}

/**
 * Native pointer or fallback mouse boundary event.
 */
export interface HoverSample extends ClientPosition {
  /**
   * Platform event name.
   */
  readonly type: string
  /**
   * Device category when Pointer Events are available.
   */
  readonly pointerType?: string
}

/**
 * Identify a native wheel sample without browser globals.
 * @param event - Platform event.
 * @returns Whether scroll deltas are available.
 */
function isWheelEvent(event: unknown): event is WheelSample {
  return (
    typeof event === 'object'
    && event !== null
    && hasValidWheelMotion(event)
    && hasValidWheelControls(event)
  )
}

/**
 * Check native units and deltas even for hosts that omit the cursor position.
 * @param event - Candidate wheel object.
 * @returns Whether wheel displacement can be interpreted.
 */
function hasValidWheelMotion(event: Partial<WheelSample>) {
  return (
    (event.deltaMode === 0 || event.deltaMode === 1 || event.deltaMode === 2)
    && Number.isFinite(event.deltaX)
    && Number.isFinite(event.deltaY)
    && (!('clientX' in event) || Number.isFinite(event.clientX))
    && (!('clientY' in event) || Number.isFinite(event.clientY))
  )
}

/**
 * Validate modifier and cancellation fields when supplied by the host.
 * @param event - Candidate wheel object.
 * @returns Whether optional controls are safe to read or call.
 */
function hasValidWheelControls(event: object) {
  return (
    (!('ctrlKey' in event) || typeof event.ctrlKey === 'boolean')
    && (!('cancelable' in event) || typeof event.cancelable === 'boolean')
    && (!('preventDefault' in event)
      || typeof event.preventDefault === 'function')
  )
}

/**
 * Identify a mouse or pointer boundary event.
 * @param event - Platform event.
 * @returns Whether viewport coordinates are available.
 */
function isHoverEvent(event: unknown): event is HoverSample {
  return (
    typeof event === 'object'
    && event !== null
    && 'type' in event
    && typeof event.type === 'string'
    && (!('pointerType' in event) || typeof event.pointerType === 'string')
    && 'clientX' in event
    && Number.isFinite(event.clientX)
    && 'clientY' in event
    && Number.isFinite(event.clientY)
  )
}

/**
 * Incremental viewport motion from a wheel event.
 */
export interface TrackpadSample extends ClientPosition {
  /**
   * Horizontal wheel delta in CSS pixels, zero during zoom.
   */
  readonly deltaX: number
  /**
   * Vertical wheel delta in CSS pixels, zero during zoom.
   */
  readonly deltaY: number
  /**
   * Multiplicative zoom about the client position, one during scrolling.
   */
  readonly scale: number
}

/**
 * Interpret wheel scrolling and Ctrl+wheel pinch gestures without inferring hardware.
 * @param target - Viewport element.
 * @param listener - Receives normalized motion and the original event.
 * @param options - Forwarded to the underlying wheel listener.
 * @returns Cleanup for this independent wheel listener.
 * @example
 * ```typescript
 * import { bindTrackpad } from 'one-touch/dom'
 * const stop = bindTrackpad(document.body, sample => console.log(sample.scale))
 * stop()
 * ```
 */
export function bindTrackpad(
  target: GestureTarget,
  listener: (sample: TrackpadSample, event: WheelSample) => void,
  options?: WheelOptions,
) {
  return bindWheel(
    target,
    event => {
      const { deltaMode, deltaX, deltaY, ctrlKey } = event

      const unit = WHEEL_DELTA_UNITS[deltaMode]

      if (unit === undefined) {
        return
      }

      // Conversion from lines or pages can overflow even for finite host deltas.
      const pixelsX = deltaX * unit
      const pixelsY = deltaY * unit

      if (
        ![event.clientX, event.clientY, pixelsX, pixelsY].every(Number.isFinite)
      ) {
        return
      }

      // Bound a single zoom step to a factor of e.
      const scale = ctrlKey
        ? Math.exp(
            Math.max(-1, Math.min(1, -pixelsY / ZOOM_PIXELS_PER_LOG_UNIT)),
          )
        : 1

      listener(
        {
          clientX: event.clientX,
          clientY: event.clientY,
          deltaX: ctrlKey ? 0 : pixelsX,
          deltaY: ctrlKey ? 0 : pixelsY,
          scale,
        },
        event,
      )
    },
    options,
  )
}
