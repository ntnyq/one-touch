import type { GestureInstance } from '@one-touch/core'
import type { createListeners } from './listeners.ts'
import type { BindGestureOptions, GestureTarget } from './types.ts'

/**
 * CSS property name used by the declaration priority API.
 */
const TOUCH_ACTION = 'touch-action'

/**
 * Binding mode that delegates native action selection to installed plugins.
 */
const COMPUTE = 'compute'

/**
 * CSS keywords for native actions allowed by the combined policy.
 */
const ACTION = {
  /**
   * No restrictions.
   */
  auto: 'auto',
  /**
   * No native pan or zoom.
   */
  none: 'none',
  /**
   * Suppress double-tap zoom only.
   */
  manipulation: 'manipulation',
  /**
   * Browser-controlled horizontal scrolling.
   */
  x: 'pan-x',
  /**
   * Browser-controlled vertical scrolling.
   */
  y: 'pan-y',
  /**
   * Browser-controlled pinch zoom.
   */
  zoom: 'pinch-zoom',
} as const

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
 * Structural manager contract keeps DOM bindings usable with core sessions.
 */
interface BlockedActions {
  /**
   * Horizontal scrolling.
   */
  panX?: boolean
  /**
   * Vertical scrolling.
   */
  panY?: boolean
  /**
   * Viewport pinch zoom.
   */
  pinchZoom?: boolean
  /**
   * Double-tap zoom.
   */
  doubleTapZoom?: boolean
}

/**
 * An explicit declaration or the latest manager snapshot.
 */
type Owner = { value: string | BlockedActions }

/**
 * Policies in binding order for each element.
 */
const policies = new WeakMap<
  GestureTarget,
  {
    initial: string
    initialPriority: string
    written: string
    writtenPriority: string
    owners: Owner[]
  }
>()

/**
 * Explicit bindings take precedence. Otherwise intersect permitted actions.
 * @param owners - Live declarations in attachment order.
 * @returns One valid CSS touch-action value.
 */
function computePolicy(owners: Owner[]) {
  const explicit = owners.reduce<string | undefined>(
    (last, { value }) => (typeof value === 'string' ? value : last),
    undefined,
  )

  if (typeof explicit === 'string') {
    return explicit
  }

  const allows = (action: keyof BlockedActions) =>
    !owners.some(
      ({ value }) => typeof value !== 'string' && value[action] === true,
    )
  const x = allows('panX')
  const y = allows('panY')
  const zoom = allows('pinchZoom')

  const permitted = [x && ACTION.x, y && ACTION.y, zoom && ACTION.zoom]

  if (permitted.every(Boolean)) {
    return allows('doubleTapZoom') ? ACTION.auto : ACTION.manipulation
  }

  return permitted.filter(Boolean).join(' ') || ACTION.none
}

/**
 * Check for the manager observer without requiring a manager dependency.
 * @param gesture - Bound input receiver.
 * @returns Whether the receiver publishes native restrictions.
 */
function canObserve(gesture: GestureInstance): gesture is GestureInstance & {
  observeNativeBehavior(listener: (blocked: BlockedActions) => void): () => void
} {
  return (
    'observeNativeBehavior' in gesture
    && typeof gesture.observeNativeBehavior === 'function'
  )
}

/**
 * Share one inline style snapshot until an external edit takes ownership.
 * @param target - Element receiving an additional policy.
 * @returns Live owners and a writer that also restores the original declaration.
 */
function getPolicyState(target: GestureTarget) {
  const { style } = target
  const declaration = hasStylePriority(style) ? style : undefined
  const priority = () => declaration?.getPropertyPriority(TOUCH_ACTION) ?? ''
  const previous = policies.get(target)
  const state =
    previous
    && previous.written === style.touchAction
    && previous.writtenPriority === priority()
      ? previous
      : {
          initial: style.touchAction,
          initialPriority: priority(),
          writtenPriority: priority(),
          written: style.touchAction,
          owners: new Array<Owner>(),
        }

  function refresh() {
    if (policies.get(target) !== state) {
      return
    }

    if (
      style.touchAction !== state.written
      || priority() !== state.writtenPriority
    ) {
      policies.delete(target)

      return
    }

    if (state.owners.length) {
      const next = computePolicy(state.owners)

      if (next !== state.written || state.writtenPriority) {
        style.touchAction = next
        state.written = style.touchAction
        state.writtenPriority = priority()
      }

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

  policies.set(target, state)

  return {
    state,
    refresh,
  }
}

/**
 * Preserve external edits and restore surviving policies on removal.
 * @param target - Element sharing the inline style.
 * @param gesture - Source of enabled plugin settings.
 * @param value - CSS declaration or automatic computation mode.
 * @returns Cleanup for this binding only.
 */
export function applyPolicy(
  target: GestureTarget,
  gesture: GestureInstance,
  value: string,
) {
  if (value === COMPUTE && !canObserve(gesture)) {
    throw new TypeError("touchAction: 'compute' requires a gesture manager")
  }

  const { state, refresh } = getPolicyState(target)
  const owner: Owner = {
    value,
  }
  let stop: (() => void) | undefined

  function remove() {
    stop?.()
    state.owners.splice(state.owners.indexOf(owner), 1)
    refresh()
  }

  state.owners.push(owner)

  try {
    if (value === COMPUTE && canObserve(gesture)) {
      stop = gesture.observeNativeBehavior(blocked => {
        owner.value = blocked
        refresh()
      })
    } else {
      refresh()
    }
  } catch (error) {
    remove()

    throw error
  }

  return remove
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
