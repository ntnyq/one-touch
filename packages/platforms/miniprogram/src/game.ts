import type {
  GestureInstance,
  InputType,
  TouchEventLike,
} from '@one-touch/core'
import { createTouchHandlers } from './core.ts'

/**
 * Global touch subscriptions with listener-specific removal.
 * @template TRaw - Additional event fields exposed to the session.
 */
export type MiniGameTarget<TRaw = unknown> = {
  [K in `${'on' | 'off'}Touch${Capitalize<InputType>}`]: (
    listener: (event: TouchEventLike & TRaw) => void,
  ) => void
}

/**
 * Connect one global mini game input source to a dedicated session.
 * @param target - Host implementing paired onTouch and offTouch methods.
 * @param gesture - Caller-owned gesture session.
 * @returns Idempotent cleanup that cancels the session and removes its listeners.
 * @example
 * ```typescript
 * import { createGesture } from 'one-touch'
 * import { bindMiniGame, type MiniGameTarget } from 'one-touch/miniprogram'
 * declare const wx: MiniGameTarget
 * const gesture = createGesture()
 * const unbind = bindMiniGame(wx, gesture)
 * unbind()
 * gesture.destroy()
 * ```
 */
export function bindMiniGame<TRaw>(
  target: MiniGameTarget<TRaw>,
  gesture: GestureInstance<TRaw>,
) {
  const handlers = createTouchHandlers(gesture)
  const removals: (() => void)[] = []
  let isBound = true

  function listen(name: keyof typeof handlers) {
    return (event: TouchEventLike & TRaw) => {
      if (isBound) {
        handlers[name](event)
      }
    }
  }

  function detach() {
    isBound = false
    const errors: unknown[] = []

    for (const remove of removals) {
      try {
        remove()
      } catch (error) {
        errors.push(error)
      }
    }

    if (errors.length) {
      throw errors[0]
    }
  }

  try {
    const start = listen('onTouchStart')
    const move = listen('onTouchMove')
    const end = listen('onTouchEnd')
    const cancel = listen('onTouchCancel')

    target.onTouchStart(start)
    removals.push(() => target.offTouchStart(start))
    target.onTouchMove(move)
    removals.push(() => target.offTouchMove(move))
    target.onTouchEnd(end)
    removals.push(() => target.offTouchEnd(end))
    target.onTouchCancel(cancel)
    removals.push(() => target.offTouchCancel(cancel))
  } catch (error) {
    try {
      detach()
    } catch {
      // Preserve the registration error after attempting all removals.
    }

    throw error
  }

  return () => {
    if (!isBound) {
      return
    }

    try {
      detach()
    } finally {
      gesture.cancel()
    }
  }
}
