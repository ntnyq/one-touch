import type { GestureInstance } from '@one-touch/core'
import { bindGesture } from '@one-touch/dom'
import type { BindGestureOptions, GestureTarget } from '@one-touch/dom'

/**
 * Scalar browser policies compared by identity across component updates.
 */
const BROWSER_KEYS = [
  'touchAction',
  'buttons',
  'cancelOnLeave',
  'ignore',
  'preventClick',
  'preventContextMenu',
  'signal',
] as const satisfies readonly (keyof BindGestureOptions)[]

/**
 * Keep browser policy and listener ownership local to one installation.
 * @param manager - Session receiving input from the bound element.
 * @returns Ref and lifecycle methods for one target.
 */
export function createBrowserTarget<TRaw>(manager: GestureInstance<TRaw>) {
  let target: GestureTarget | null = null
  let current: BindGestureOptions = {}
  let detach: (() => void) | undefined

  /**
   * Install the next policy before detaching the previous listeners.
   * @param next - Private policy snapshot to commit after successful registration.
   */
  function attachBrowserListeners(next = current) {
    if (!target || (detach && next === current)) {
      current = next

      return
    }

    // A replacement needs its own binding identity. Signal setup may roll
    // back the new listeners before they own the shared manager's reset.
    const previous = detach
    let committed = false
    const session = {
      ...manager,
      reset() {
        if (committed) {
          manager.reset()
        }
      },
    }

    detach = bindGesture(
      target,
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- The caller selects the native event type for the bound platform.
      session as GestureInstance,
      next,
    )
    committed = true
    current = next
    previous?.()
  }

  function clear() {
    const unbind = detach

    detach = undefined
    unbind?.()
  }

  function ref(element: GestureTarget | null) {
    if (target !== element) {
      target = element
      clear()
    }

    attachBrowserListeners()
  }

  function update(options: BindGestureOptions) {
    if (hasBrowserPolicyChanged(current, options)) {
      attachBrowserListeners(snapshotBrowserPolicy(options))

      return
    }

    // Both input families consult this private snapshot only on press.
    if (typeof options.ignore === 'function') {
      current.ignore = options.ignore
    }

    attachBrowserListeners()
  }

  return {
    ref,
    clear,
    update,
  }
}

/**
 * Compare browser policies by value to preserve contacts across renders.
 * @param current - Last committed snapshot.
 * @param options - Next component options.
 * @returns Whether listeners need replacement.
 */
function hasBrowserPolicyChanged(
  current: BindGestureOptions,
  options: BindGestureOptions,
) {
  const { pointerTypes } = options

  return (
    BROWSER_KEYS.some(
      key =>
        current[key] !== options[key]
        && !(
          key === 'ignore'
          && typeof current.ignore === 'function'
          && typeof options.ignore === 'function'
        ),
    )
    || current.pointerTypes?.length !== pointerTypes?.length
    || pointerTypes?.some((type, i) => type !== current.pointerTypes?.[i])
      === true
  )
}

/**
 * Capture browser policies without retaining gesture callbacks from the render.
 * @param options - Current component options.
 * @returns Browser policy snapshot.
 */
function snapshotBrowserPolicy(
  options: BindGestureOptions,
): BindGestureOptions {
  const snapshot: BindGestureOptions = {}

  for (const key of BROWSER_KEYS) {
    if (options[key] !== undefined) {
      Reflect.set(snapshot, key, options[key])
    }
  }

  if (options.pointerTypes) {
    snapshot.pointerTypes = [...options.pointerTypes]
  }

  return snapshot
}
