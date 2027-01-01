import { KEY } from './constants.ts'

/**
 * Check a row-major grid with a possibly incomplete last row.
 * @param count - Available positions.
 * @param columns - Positive row length.
 */
function assertGrid(count: number, columns: number) {
  if (
    !Number.isSafeInteger(count)
    || count < 0
    || !Number.isSafeInteger(columns)
    || columns < 1
  ) {
    throw new RangeError('Invalid grid size')
  }
}

/**
 * Convert arrow commands to unit vectors in screen coordinates.
 * @param key - Unmodified host key.
 * @returns A displacement for arrow keys only.
 */
export function getDirection(key: string) {
  switch (key) {
    case KEY.left:
      return {
        x: -1,
        y: 0,
      }
    case KEY.right:
      return {
        x: 1,
        y: 0,
      }
    case KEY.up:
      return {
        x: 0,
        y: -1,
      }
    case KEY.down:
      return {
        x: 0,
        y: 1,
      }
    default:
      return undefined
  }
}

/**
 * Navigate a row-major grid without wrapping.
 * @param count - Number of slots.
 * @param columns - Slots per row, one for a vertical list.
 * @param disabled - Indices skipped by focus.
 * @returns An index and key mapper. Returns undefined for unrelated keys and the current index at edges.
 * @example
 * ```typescript
 * import { createKeyboardNavigation } from 'one-touch/accessibility'
 * createKeyboardNavigation(6,3,[1])(0,"ArrowRight") // 2
 * ```
 */
export function createKeyboardNavigation(
  count: number,
  columns: number,
  disabled: readonly number[] = [],
) {
  assertGrid(count, columns)
  const skipped = new Set(disabled)

  for (const index of skipped) {
    if (!Number.isInteger(index) || index < 0 || index >= count) {
      throw new RangeError('Invalid disabled index')
    }
  }

  const findEnabled = (start: number, step: number, withinRow: boolean) => {
    for (let i = start; i >= 0 && i < count; i += step) {
      if (
        withinRow
        && Math.floor(i / columns) !== Math.floor((i - step) / columns)
      ) {
        break
      }

      if (!skipped.has(i)) {
        return i
      }
    }

    return undefined
  }

  const first = findEnabled(0, 1, false) ?? -1
  const last = findEnabled(count - 1, -1, false) ?? -1

  return (index: number, key: string) => {
    if (!Number.isInteger(index) || index < -1 || index >= count) {
      throw new RangeError('Invalid focus index')
    }

    if (key === KEY.home) {
      return first
    }

    if (key === KEY.end) {
      return last
    }

    const direction = getDirection(key)

    if (!direction) {
      return undefined
    }

    if (index < 0) {
      return index
    }

    const step = direction.x || direction.y * columns

    return findEnabled(index + step, step, direction.x !== 0) ?? index
  }
}

/**
 * Track a single tab stop and request host focus after movement.
 * @param count - Number of items.
 * @param columns - Items per row.
 * @param focus - Host callback for changed targets.
 * @param disabled - Unavailable indices.
 * @returns Roving tab index, focus synchronization and a key handler. Empty groups have no tab stop.
 * @example
 * ```typescript
 * import { createFocusManager } from 'one-touch/accessibility'
 * const group=createFocusManager(3,1,console.log)
 * group.handle("ArrowDown") // logs 1
 * ```
 */
export function createFocusManager(
  count: number,
  columns: number,
  focus: (index: number) => void,
  disabled: readonly number[] = [],
) {
  const navigate = createKeyboardNavigation(count, columns, disabled)
  const skipped = new Set(disabled)
  let active = navigate(-1, KEY.home) ?? -1

  return {
    /**
     * Active tab stop or -1 if all items are unavailable.
     */
    get index() {
      return active
    },
    /**
     * Read the tab index of a rendered item.
     * @param index - Zero-based position in the group.
     * @returns Zero at the active tab stop and -1 elsewhere.
     * @example
     * ```typescript
     * import { createFocusManager } from 'one-touch/accessibility'
     * const group = createFocusManager(2, 1, console.log)
     * group.tabIndex(0) // 0
     * ```
     */
    tabIndex: (index: number) => (active >= 0 && index === active ? 0 : -1),
    /**
     * Synchronize a host focus event without requesting focus again.
     * @param index - Zero-based position of the focused item.
     * @returns Whether the index identifies an enabled item.
     * @example
     * ```typescript
     * import { createFocusManager } from 'one-touch/accessibility'
     * const group = createFocusManager(2, 1, console.log)
     * group.sync(1) // true
     * ```
     */
    sync(index: number) {
      if (
        !Number.isInteger(index)
        || index < 0
        || index >= count
        || skipped.has(index)
      ) {
        return false
      }

      active = index

      return true
    },
    /**
     * Handle arrows, Home and End. Return false to preserve other keys.
     * @param key - Keyboard event key.
     * @returns Whether navigation handled the key, including movement blocked by an edge.
     * @example
     * ```typescript
     * import { createFocusManager } from 'one-touch/accessibility'
     * const group = createFocusManager(2, 1, console.log)
     * group.handle('End') // true
     * ```
     */
    handle(key: string) {
      const next = navigate(active, key)

      if (next === undefined || next < 0) {
        return false
      }

      if (next !== active) {
        const previous = active

        active = next

        try {
          focus(next)
        } catch (error) {
          active = previous

          throw error
        }
      }

      return true
    },
  }
}
