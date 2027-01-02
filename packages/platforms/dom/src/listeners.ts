import type { GestureTarget } from './types.ts'

/**
 * Own element, document and window listeners as one binding. Disable callbacks before
 * removal so a host that refuses removal cannot deliver stale events.
 * @returns Registration and rollback operations for one binding.
 */
export function createListeners() {
  const removals: (() => void)[] = []
  let active = true

  function listen(
    target: Pick<GestureTarget, 'addEventListener' | 'removeEventListener'>,
    name: string,
    listener: (event: unknown) => void,
    options?: { passive?: boolean; capture?: boolean },
  ) {
    let callback: typeof listener | undefined = listener

    /**
     * Ignore callbacks after the listener has been deactivated.
     */
    function handleBoundEvent(event: unknown) {
      if (active) {
        callback?.(event)
      }
    }

    // Some hosts install the callback before reporting a registration failure.
    removals.push(() => {
      callback = undefined

      target.removeEventListener(name, handleBoundEvent, options)
    })
    target.addEventListener(name, handleBoundEvent, options)
  }

  function dispose(errors: unknown[] = []) {
    active = false

    for (const remove of removals.splice(0)) {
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

  function bind(
    register: () => void,
    cleanup: (() => void)[] = [],
    reset?: () => void,
  ) {
    try {
      register()
    } catch (error) {
      removals.push(...cleanup)
      dispose([error])
    }

    removals.push(...cleanup)

    // Only an established binding owns the session reset.
    if (reset) {
      removals.push(reset)
    }

    return () => dispose()
  }

  return {
    listen,
    bind,
  }
}

/**
 * Cancel active input without detaching the binding on page suspension.
 * @param listeners - Listener registry owned by this binding.
 * @param owner - The surface's document, which may only expose a window on custom hosts.
 * @param interrupt - Cancel contacts tracked by the selected input family.
 */
export function listenForInterruptions(
  listeners: ReturnType<typeof createListeners>,
  owner: GestureTarget['ownerDocument'],
  interrupt: () => void,
) {
  if (owner?.defaultView) {
    listeners.listen(owner.defaultView, 'blur', interrupt)
    listeners.listen(owner.defaultView, 'pagehide', interrupt)
  }

  if (owner && supportsVisibility(owner)) {
    listeners.listen(owner, 'visibilitychange', () => {
      if (owner.hidden) {
        interrupt()
      }
    })
  }
}

/**
 * Detect document listeners without requiring DOM types on custom hosts.
 * @param owner - Document associated with the bound surface.
 * @returns Whether the binding can observe document visibility.
 */
function supportsVisibility(owner: object): owner is Pick<
  GestureTarget,
  'addEventListener' | 'removeEventListener'
> & {
  /**
   * Whether the document is currently hidden from the user.
   */
  readonly hidden: boolean
} {
  return (
    'hidden' in owner
    && 'addEventListener' in owner
    && typeof owner.addEventListener === 'function'
    && 'removeEventListener' in owner
    && typeof owner.removeEventListener === 'function'
  )
}
