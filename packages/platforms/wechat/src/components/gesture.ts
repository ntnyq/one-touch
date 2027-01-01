import { normalizeTouch } from '@one-touch/core'
import type { Point, TouchEventLike } from '@one-touch/core'
import { createLogicalClock, createManager } from '@one-touch/manager'
import type { GestureClock, GestureTrace } from '@one-touch/manager'
import { createTouchHandlers } from '@one-touch/miniprogram'
import { selectRecognizers } from '../composition.ts'
import { readFrames } from '../replay/frames.ts'
import type { ReplaySource } from '../replay/frames.ts'

/**
 * Only serializable gesture fields cross the component boundary.
 */
interface Host {
  /**
   * Native property shared with the host component.
   */
  data?: { disabled?: boolean; gestures?: string[]; composition?: string }
  /**
   * Dispatch a custom event to the containing page.
   * @param name - Component event name used by the page binding.
   * @param detail - Gesture payload exposed as the event detail.
   */
  triggerEvent(name: string, detail: object): void
}

/**
 * Send only the center coordinates across the component boundary.
 * @param host - Component that dispatches the event.
 * @param name - Native gesture event name.
 * @returns A callback that emits the named component event.
 */
function createCenterHandler(host: Host, name: string) {
  return ({ center }: { center: Point }) =>
    host.triggerEvent(name, {
      center,
    })
}

/**
 * A trace sink and its deterministic clock must belong to the same replay.
 */
type Playback = { clock: GestureClock; trace(entry: GestureTrace): void }

/**
 * Allocate independent timers and contact tracking for one mounted host.
 * @param host - Native component receiving gesture callbacks.
 * @returns The manager, configuration key and native touch handlers.
 */
function createSession(host: Host) {
  const gesture = createGestureManager(host)

  return {
    gesture,
    settings: getSettings(host),
    handlers: createTouchHandlers(gesture),
  }
}

/**
 * Serialize the same event details for mounted components and recorded input.
 * @param host - Component supplying recognizer settings and event delivery.
 * @param playback - Optional services used when replaying recorded input.
 * @returns A manager configured for the selected gestures and composition rules.
 */
function createGestureManager(host: Host, playback?: Playback) {
  return createManager({
    ...playback,
    ...selectRecognizers(host.data?.gestures, host.data?.composition),
    onPanStart({ center, movement }) {
      host.triggerEvent('panstart', {
        center,
        movement,
      })
    },
    onPan({ center, movement, velocity }) {
      host.triggerEvent('pan', {
        center,
        movement,
        velocity,
      })
    },
    onPanEnd({ center, movement, velocity }) {
      host.triggerEvent('panend', {
        center,
        movement,
        velocity,
      })
    },
    onPanCancel({ center }) {
      host.triggerEvent('pancancel', {
        center,
      })
    },
    onPinch({ center, scale }) {
      host.triggerEvent('pinch', {
        center,
        scale,
      })
    },
    onRotate({ center, rotation }) {
      host.triggerEvent('rotate', {
        center,
        rotation,
      })
    },
    onSingleTap: createCenterHandler(host, 'singletap'),
    onDoubleTap: createCenterHandler(host, 'doubletap'),
    onLongPress: createCenterHandler(host, 'longpress'),
    onSwipe({ center, movement, direction, velocity }) {
      return host.triggerEvent('swipe', {
        center,
        movement,
        direction,
        velocity,
      })
    },
  })
}

/**
 * Replay on an isolated clock and drain confirmations only after release.
 * @param source - Native touch frames or a version-one recording.
 * @returns Captured events and manager decisions in dispatch order.
 */
function replayGestures(this: Host, source: ReplaySource) {
  const frames = readFrames(source)
  const timer = createLogicalClock()
  const decisions: GestureTrace[] = []
  const events: { timeStamp: number; name: string; detail: object }[] = []
  const gesture = createGestureManager(
    {
      data: this.data ?? {},
      triggerEvent(name, detail) {
        events.push({
          timeStamp: timer.clock.getTime(),
          name,
          detail,
        })
      },
    },
    {
      clock: timer.clock,
      trace(entry) {
        decisions.push(entry)
      },
    },
  )

  try {
    for (const frame of frames) {
      Array.from(timer.advanceTo(frame.timeStamp))

      const input = normalizeTouch(
        frame.phase,
        frame,
        gesture.getState()?.points ?? [],
      )

      // A recorded transfer must not restart tap or hold recognition.
      gesture.feed(
        frame.isHandoff
          ? {
              ...input,
              isHandoff: true,
            }
          : input,
      )
    }

    // An incomplete hold ends at the last recorded time, before later deadlines.
    if (frames.length && !gesture.getState()) {
      Array.from(timer.advanceTo())
    }

    return {
      events,
      decisions: decisions.slice(),
    }
  } finally {
    gesture.destroy()
    timer.clear()
  }
}

/**
 * Equivalent property writes must not interrupt pending tap confirmations.
 * @param host - Component whose configuration may have changed.
 * @returns A comparison key for recognizer and composition settings.
 */
function getSettings(host: Host) {
  return JSON.stringify([host.data?.gestures, host.data?.composition])
}

/**
 * Create native Behavior options. Bind all four touch phases to the same surface.
 * @returns Lifecycle hooks and methods shared by the consuming component instances.
 * @example
 * ```typescript
 * import { createGestureBehavior } from '@one-touch/wechat'
 * const behavior = Behavior(createGestureBehavior())
 * Component({ behaviors: [behavior] })
 * ```
 */
export function createGestureBehavior() {
  const sessions = new WeakMap<Host, ReturnType<typeof createSession>>()

  return {
    properties: {
      disabled: Boolean,
      gestures: Array,
      composition: String,
    },
    observers: {
      'gestures, composition'(this: Host) {
        const session = sessions.get(this)

        if (session && session.settings !== getSettings(this)) {
          session.gesture.destroy()
          sessions.set(this, createSession(this))
        }
      },
      disabled(this: Host, disabled: boolean) {
        if (disabled) {
          sessions.get(this)?.gesture.cancel()
        }
      },
    },
    lifetimes: {
      attached(this: Host) {
        sessions.get(this)?.gesture.destroy()
        sessions.set(this, createSession(this))
      },
      detached(this: Host) {
        sessions.get(this)?.gesture.destroy()
        sessions.delete(this)
      },
    },
    pageLifetimes: {
      hide(this: Host) {
        sessions.get(this)?.gesture.cancel()
      },
    },
    methods: {
      /**
       * Run the current recognizers on a private logical clock.
       * @param source - Native touches or a version-one devtools recording.
       * @returns Event details and manager decisions without live dispatch.
       * @example
       * ```typescript
       * import type { GestureInstance } from '@one-touch/wechat'
       * declare const gesture: GestureInstance
       * const { events, decisions } = gesture.replay({ version: 1, frames: [] })
       * ```
       */
      replay: replayGestures,
      /**
       * Forward new contacts unless the behavior is disabled.
       * @param event - Original native touch event.
       * @example
       * ```typescript
       * import type { GestureInstance } from '@one-touch/wechat'
       * declare const gesture: GestureInstance
       * declare const event: Parameters<GestureInstance['otTouchStart']>[0]
       * gesture.otTouchStart(event)
       * ```
       */
      otTouchStart(this: Host, event: TouchEventLike) {
        if (this.data?.disabled !== true) {
          sessions.get(this)?.handlers.onTouchStart(event)
        }
      },
      /**
       * Forward updated positions for active contacts.
       * @param event - Original native touch event.
       * @example
       * ```typescript
       * import type { GestureInstance } from '@one-touch/wechat'
       * declare const gesture: GestureInstance
       * declare const event: Parameters<GestureInstance['otTouchMove']>[0]
       * gesture.otTouchMove(event)
       * ```
       */
      otTouchMove(this: Host, event: TouchEventLike) {
        sessions.get(this)?.handlers.onTouchMove(event)
      },
      /**
       * Forward a normal release with lifted contacts in changedTouches.
       * @param event - Original native touch event.
       * @example
       * ```typescript
       * import type { GestureInstance } from '@one-touch/wechat'
       * declare const gesture: GestureInstance
       * declare const event: Parameters<GestureInstance['otTouchEnd']>[0]
       * gesture.otTouchEnd(event)
       * ```
       */
      otTouchEnd(this: Host, event: TouchEventLike) {
        sessions.get(this)?.handlers.onTouchEnd(event)
      },
      /**
       * Interrupt the current contact sequence.
       * @param event - Original native touch event.
       * @example
       * ```typescript
       * import type { GestureInstance } from '@one-touch/wechat'
       * declare const gesture: GestureInstance
       * declare const event: Parameters<GestureInstance['otTouchCancel']>[0]
       * gesture.otTouchCancel(event)
       * ```
       */
      otTouchCancel(this: Host, event: TouchEventLike) {
        sessions.get(this)?.handlers.onTouchCancel(event)
      },
      /**
       * Use as a catch handler to stop a second native longpress from bubbling out of the slot.
       * @example
       * ```typescript
       * import type { GestureInstance } from '@one-touch/wechat'
       * declare const gesture: GestureInstance
       * gesture.otStopLongPress() // The native catch binding handles propagation.
       * ```
       */
      otStopLongPress() {},
    },
  }
}
