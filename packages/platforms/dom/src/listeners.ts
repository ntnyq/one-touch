import type { GestureTarget } from './core.ts'

/**
 * Own element and window listeners as one binding. Disable callbacks before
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
    options?: { passive: boolean },
  ) {
    let callback: typeof listener | undefined = listener

    function handle(event: unknown) {
      if (active) {
        callback?.(event)
      }
    }

    // Some hosts install the callback before reporting a registration failure.
    removals.push(() => {
      callback = undefined
      target.removeEventListener(name, handle)
    })
    target.addEventListener(name, handle, options)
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
