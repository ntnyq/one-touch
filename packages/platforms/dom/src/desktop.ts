import type { GestureTarget } from './core.ts'
import { createListeners } from './listeners.ts'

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
  const handle = (event: unknown) => {
    if (isWheel(event)) {
      listener(event)
    }
  }

  const { listen, bind } = createListeners()

  return bind(() =>
    listen(target, 'wheel', handle, {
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

  function handle(event: unknown) {
    if (!isHover(event) || (event.type !== enter && event.type !== leave)) {
      return
    }

    const sample = event

    if (sample.pointerType !== 'touch') {
      listener(sample.type === enter, sample)
    }
  }

  const { listen, bind } = createListeners()

  return bind(() => {
    listen(target, enter, handle)
    listen(target, leave, handle)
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
function isWheel(event: unknown): event is WheelSample {
  return (
    typeof event === 'object'
    && event !== null
    && validWheelMotion(event)
    && validWheelControls(event)
  )
}

/**
 * Check native units and deltas even for hosts that omit the cursor position.
 * @param event - Candidate wheel object.
 * @returns Whether wheel displacement can be interpreted.
 */
function validWheelMotion(event: Partial<WheelSample>) {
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
function validWheelControls(event: object) {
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
function isHover(event: unknown): event is HoverSample {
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

      // Estimate a line as 16 CSS pixels and a page as 50 lines on DOM-free targets.
      const unit = [1, 16, 800][deltaMode]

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

      // Bound a single zoom step to a factor of e, with 100 pixels per natural log unit.
      const scale = ctrlKey
        ? Math.exp(Math.max(-1, Math.min(1, -pixelsY / 100)))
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
