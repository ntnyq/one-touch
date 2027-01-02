import type { GestureInstance } from '@one-touch/core'
import type { createListeners } from './listeners.ts'
import type { BindGestureOptions, GestureTarget } from './types.ts'

/**
 * CSS property name used by the declaration priority API.
 */
const TOUCH_ACTION = 'touch-action'

/**
 * Guard native clicks after recognized pans and clear stale suppression on press.
 * @param target - Surface receiving browser clicks.
 * @param gesture - Manager with a registered pan recognizer.
 * @param listeners - Binding listener registry.
 * @param cleanup - Registration rollback and unbind actions.
 * @returns Function clearing the previous click guard.
 */
export function guardClicks(
  target: GestureTarget,
  gesture: GestureInstance,
  listeners: ReturnType<typeof createListeners>,
  cleanup: (() => void)[],
) {
  let blockClick = false

  if (!canSubscribe(gesture)) {
    throw new TypeError('preventClick requires a manager with pan')
  }

  cleanup.push(
    gesture.subscribe('panEnd', () => {
      blockClick = true
    }),
  )
  listeners.listen(
    target,
    'click',
    event => {
      // Keyboard and programmatic clicks have no pointer click count.
      if (
        blockClick
        && typeof event === 'object'
        && event !== null
        && 'detail' in event
        && event.detail !== 0
      ) {
        blockClick = false
        preventDefault(event)

        if (
          'stopImmediatePropagation' in event
          && isAction(event.stopImmediatePropagation)
        ) {
          event.stopImmediatePropagation()
        }
      }
    },
    {
      capture: true,
    },
  )

  return () => {
    blockClick = false
  }
}

/**
 * Bind cleanup to the caller's AbortSignal, including aborts during setup.
 * @param options - Optional signal policy.
 * @param unbind - Idempotent release of the complete binding.
 * @returns Cleanup that removes the abort listener too.
 */
export function withSignal(options: BindGestureOptions, unbind: () => void) {
  const { signal } = options

  if (!signal) {
    return unbind
  }

  function dispose() {
    try {
      signal?.removeEventListener('abort', dispose)
    } finally {
      unbind()
    }
  }

  try {
    signal.addEventListener('abort', dispose)

    if (signal.aborted) {
      dispose()
    }
  } catch (error) {
    dispose()

    throw error
  }

  return dispose
}

/**
 * Cancel a native action when the host exposes event controls.
 * @param event - Browser click or context menu request.
 */
export function preventDefault(event: unknown) {
  if (
    typeof event === 'object'
    && event !== null
    && 'preventDefault' in event
    && isAction(event.preventDefault)
  ) {
    event.preventDefault()
  }
}

/**
 * Check for the manager subscription API without importing the manager package.
 * @param gesture - Bound session or manager.
 * @returns Whether pan completion can be observed.
 */
function canSubscribe(gesture: GestureInstance): gesture is GestureInstance & {
  subscribe(name: 'panEnd', listener: () => void): () => void
} {
  return 'subscribe' in gesture && typeof gesture.subscribe === 'function'
}

/**
 * Narrow a browser event method before invoking it on the original receiver.
 * @param value - Host member to check.
 * @returns Whether the member can be called.
 */
function isAction(value: unknown): value is () => void {
  return typeof value === 'function'
}

/**
 * Explicit policies in binding order for each element.
 */
const policies = new WeakMap<
  GestureTarget,
  {
    initial: string
    initialPriority: string
    written: string
    writtenPriority: string
    owners: { value: string }[]
  }
>()

/**
 * Preserve external edits and restore the newest surviving policy.
 * @param target - Element sharing the inline style.
 * @param value - Explicit touch-action policy.
 * @returns Cleanup for this binding only.
 */
export function applyPolicy(target: GestureTarget, value: string) {
  const { style } = target
  // Lightweight hosts may expose only the touchAction field.
  const declaration = hasStylePriority(style) ? style : undefined
  const priority = () => declaration?.getPropertyPriority(TOUCH_ACTION) ?? ''
  let state = policies.get(target)

  if (
    !state
    || state.written !== style.touchAction
    || state.writtenPriority !== priority()
  ) {
    state = {
      initial: style.touchAction,
      initialPriority: priority(),
      writtenPriority: priority(),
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
  state.writtenPriority = priority()

  return () => {
    if (policies.get(target) !== state) {
      return
    }

    const index = state.owners.indexOf(owner)

    state.owners.splice(index, 1)

    if (index !== state.owners.length) {
      return
    }

    if (
      style.touchAction !== state.written
      || priority() !== state.writtenPriority
    ) {
      policies.delete(target)

      return
    }

    const previous = state.owners.at(-1)

    if (previous) {
      style.touchAction = previous.value
      state.written = style.touchAction
      state.writtenPriority = priority()

      return
    }

    policies.delete(target)

    const { initial, initialPriority } = state

    if (declaration) {
      declaration.setProperty(TOUCH_ACTION, initial, initialPriority)
    } else {
      style.touchAction = initial
    }
  }
}

/**
 * Check for CSS declaration methods without requiring global DOM types.
 * @param style - Native or custom inline style object.
 * @returns Whether the host can preserve declaration priorities.
 */
function hasStylePriority(
  style: GestureTarget['style'],
): style is GestureTarget['style'] & {
  getPropertyPriority(name: string): string
  setProperty(name: string, value: string, priority: string): void
} {
  return (
    'getPropertyPriority' in style
    && typeof style.getPropertyPriority === 'function'
    && 'setProperty' in style
    && typeof style.setProperty === 'function'
  )
}
