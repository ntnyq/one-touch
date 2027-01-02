import type { GestureTarget, BindGestureOptions } from './types.ts'

/**
 * Mouse button indices 0–4 map to the primary, auxiliary, secondary and navigation bits.
 */
const BUTTON_BITS = [1, 4, 2, 8, 16] as const

/**
 * Mask covering all five supported mouse buttons.
 */
const MAX_BUTTON_MASK = 31

/**
 * Default mask selecting only the primary mouse button.
 */
export const PRIMARY_MASK = BUTTON_BITS[0]

/**
 * Detect an element without depending on a global DOM or its realm.
 * @param value - Press target or ancestor.
 * @returns Whether CSS selectors can be matched locally.
 */
function isElement(
  value: unknown,
): value is { matches(selector: string): boolean; parentElement?: unknown } {
  return (
    typeof value === 'object'
    && value !== null
    && 'matches' in value
    && typeof value.matches === 'function'
  )
}

/**
 * Check for the native path method without depending on a global Event class.
 * @param event - Browser event or custom host sample.
 * @returns Whether the event exposes its propagation path.
 */
function hasComposedPath(
  event: object,
): event is { composedPath(): readonly unknown[] } {
  return 'composedPath' in event && typeof event.composedPath === 'function'
}

/**
 * Read the propagation path visible to the listener across shadow boundaries.
 * @param event - Native event or a sample from a custom host.
 * @returns The visible path when the host supplies one.
 */
export function getEventPath(event: object): readonly unknown[] | undefined {
  if (hasComposedPath(event)) {
    const path = event.composedPath()

    return path.length ? path : undefined
  }

  return undefined
}

/**
 * Inspect descendants only, including nested content inside ignored controls.
 * @param target - Surface at which to stop walking up the tree.
 * @param event - Original pointer or touch start.
 * @param ignore - Selector or user predicate.
 * @returns Whether to skip admission of the new contacts.
 */
export function isIgnoredTarget(
  target: GestureTarget,
  event: unknown,
  ignore: BindGestureOptions['ignore'],
) {
  if (typeof ignore === 'function') {
    return ignore(event)
  }

  if (
    ignore === undefined
    || typeof event !== 'object'
    || event === null
    || !('target' in event)
  ) {
    return false
  }

  const path = getEventPath(event)

  if (path) {
    return matchesPath(path, target, ignore)
  }

  let node: unknown = event.target

  while (node !== target && isElement(node)) {
    if (node.matches(ignore)) {
      return true
    }

    node = node.parentElement
  }

  return false
}

/**
 * Validate browser policies before acquiring capture or writing CSS.
 * @param target - Bound surface.
 * @param options - Admission and boundary policies.
 */
export function validateFilters(
  target: GestureTarget,
  options: BindGestureOptions,
) {
  const { buttons, ignore, cancelOnLeave } = options

  if (
    buttons !== undefined
    && (!Number.isSafeInteger(buttons)
      || buttons < 0
      || buttons > MAX_BUTTON_MASK)
  ) {
    throw new RangeError(
      `Expected a mouse button mask between 0 and ${MAX_BUTTON_MASK}`,
    )
  }

  validateIgnoreOption(target, ignore)

  if (cancelOnLeave !== undefined && typeof cancelOnLeave !== 'boolean') {
    throw new TypeError('Expected a boolean cancelOnLeave')
  }

  if (cancelOnLeave === true && !canMeasureTarget(target)) {
    throw new TypeError('cancelOnLeave requires getBoundingClientRect')
  }
}

/**
 * Resolve the active mouse bit from the changed button, even for a chord.
 * @param button - PointerEvent.button at press.
 * @param mask - Allowed button bits.
 * @returns Whether the press may take part.
 */
export function acceptsButton(button: number, mask: number = PRIMARY_MASK) {
  return ((BUTTON_BITS[button] ?? 0) & mask) !== 0
}

/**
 * Test a point against the current viewport rectangle before application mapping.
 * @param target - Surface with layout measurement enabled.
 * @param x - Client x in CSS pixels.
 * @param y - Client y in CSS pixels.
 * @returns Whether the contact left the element.
 */
export function isOutsideTarget(target: GestureTarget, x: number, y: number) {
  const bounds = canMeasureTarget(target)
    ? target.getBoundingClientRect()
    : undefined

  return (
    bounds !== undefined
    && (x < bounds.left
      || x > bounds.right
      || y < bounds.top
      || y > bounds.bottom)
  )
}

/**
 * Check the ignore predicate or ask the host to parse the CSS selector.
 * @param target - Browser surface.
 * @param ignore - User-defined press filter.
 */
function validateIgnoreOption(
  target: GestureTarget,
  ignore: BindGestureOptions['ignore'],
) {
  if (
    ignore !== undefined
    && typeof ignore !== 'function'
    && typeof ignore !== 'string'
  ) {
    throw new TypeError('Expected an ignore selector or predicate')
  }

  if (typeof ignore === 'string' && isElement(target)) {
    target.matches(ignore)
  }
}

/**
 * Feature-detect layout measurement without imposing DOM types on custom hosts.
 * @param target - Surface used by the binding.
 * @returns Whether bounds can be measured.
 */
function canMeasureTarget(target: GestureTarget): target is GestureTarget & {
  getBoundingClientRect(): {
    left: number
    right: number
    top: number
    bottom: number
  }
} {
  return (
    'getBoundingClientRect' in target
    && typeof target.getBoundingClientRect === 'function'
  )
}

/**
 * Match only descendants visible below the binding in the propagation path.
 * @param path - Nodes ordered from the press origin to the window.
 * @param target - Exclusive boundary for selector matching.
 * @param selector - Validated ignore selector.
 * @returns Whether a descendant matches the selector.
 */
function matchesPath(
  path: readonly unknown[],
  target: GestureTarget,
  selector: string,
) {
  for (const node of path) {
    if (node === target) {
      break
    }

    if (isElement(node) && node.matches(selector)) {
      return true
    }
  }

  return false
}
