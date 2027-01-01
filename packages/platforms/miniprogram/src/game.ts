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
 * Track active pairs independently of the host event payload type.
 */
const bindings = new WeakMap<object, WeakSet<object>>()

/**
 * Connect one global mini game input source to a dedicated session.
 * @throws If this session is already bound to the host.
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
  const sessions = bindings.get(target) ?? new WeakSet<object>()

  if (sessions.has(gesture)) {
    throw new Error('Gesture already bound to target')
  }

  const handlers = createTouchHandlers(gesture)
  const removals: (() => void)[] = []
  let isBound = true

  /**
   * Guard a game touch callback against events after unbinding.
   */
  function createGameListener(name: keyof typeof handlers) {
    return (event: TouchEventLike & TRaw) => {
      if (isBound) {
        handlers[name](event)
      }
    }
  }

  bindings.set(target, sessions)
  sessions.add(gesture)

  try {
    const start = createGameListener('onTouchStart')
    const move = createGameListener('onTouchMove')
    const end = createGameListener('onTouchEnd')
    const cancel = createGameListener('onTouchCancel')

    // A host can register a listener before reporting a failure.
    removals.push(() => target.offTouchStart(start))
    target.onTouchStart(start)
    removals.push(() => target.offTouchMove(move))
    target.onTouchMove(move)
    removals.push(() => target.offTouchEnd(end))
    target.onTouchEnd(end)
    removals.push(() => target.offTouchCancel(cancel))
    target.onTouchCancel(cancel)
  } catch (error) {
    isBound = false
    releaseGameListeners([error])
  }

  return () => {
    if (isBound) {
      isBound = false
      removals.push(() => gesture.cancel())
      releaseGameListeners()
    }
  }

  /**
   * Remove registered listeners and collect cleanup errors.
   */
  function releaseGameListeners(errors: unknown[] = []) {
    for (const remove of removals) {
      try {
        remove()
      } catch (error) {
        errors.push(error)
      }
    }

    sessions.delete(gesture)

    if (errors.length) {
      throw errors[0]
    }
  }
}
