import { createMove, createResize } from '@one-touch/interactions'
import type { MoveOptions, ResizeOptions } from '@one-touch/interactions'
import type { Point, Rect } from '@one-touch/math'
import { KEY, PHASE } from './constants.ts'
import { createKeyboardNavigation, getDirection } from './navigation.ts'
import type { KeyboardChange } from './types.ts'

/**
 * Capture one starting value and share activation and rollback across editors.
 * @param capture - Validate and snapshot the host value.
 * @param update - Compute the next preview or ignore the key.
 * @returns A key handler with explicit cancellation for blur.
 */
function createEditor<T>(
  capture: (input: T) => T,
  update: (value: T, key: string, initial: T) => T | undefined,
) {
  let current: KeyboardChange<T> | undefined
  const finish = (cancel: boolean): KeyboardChange<T> | undefined => {
    if (!current) {
      return undefined
    }

    const { initial, value } = current

    current = undefined

    return {
      initial,
      value: cancel ? initial : value,
      phase: cancel ? PHASE.cancel : PHASE.commit,
    }
  }

  return {
    /**
     * Restore the starting value on blur or unmount.
     * @returns A cancellation with the initial value, or undefined when idle.
     * @example
     * ```typescript
     * import { createKeyboardSort } from 'one-touch/accessibility'
     * const edit = createKeyboardSort(2, 1)
     * edit.handle('Enter', 0)
     * edit.cancel()?.phase // 'cancel'
     * ```
     */
    cancel: () => finish(true),
    /**
     * Dispatch an unmodified key. Ignore repeated activation and unrelated keys.
     * @param key - Keyboard event key, including a single space for Space.
     * @param input - Host value captured when editing starts.
     * @param repeat - Whether the host is repeating a held key. Defaults to false.
     * @returns The resulting edit phase and values, or undefined for an ignored key.
     * @example
     * ```typescript
     * import { createKeyboardSort } from 'one-touch/accessibility'
     * const edit = createKeyboardSort(2, 1)
     * edit.handle('Enter', 0)?.phase // 'start'
     * ```
     */
    handle(
      key: string,
      input: T,
      repeat = false,
    ): KeyboardChange<T> | undefined {
      if (key === KEY.space || key === KEY.enter) {
        if (repeat) {
          return undefined
        }

        if (current) {
          return finish(false)
        }

        const initial = capture(input)

        current = {
          initial,
          value: initial,
          phase: PHASE.start,
        }
      } else if (key === KEY.escape) {
        return finish(true)
      } else {
        if (!current) {
          return undefined
        }

        const value = update(current.value, key, current.initial)

        if (value === undefined) {
          return undefined
        }

        current = {
          initial: current.initial,
          value,
          phase: PHASE.preview,
        }
      }

      return current
    },
  }
}

/**
 * Convert each arrow to a constrained movement in local units.
 * @param step - Positive distance per key press.
 * @param apply - Movement or resize calculator including grid snapping.
 * @param constrain - Same hard limits without snapping, for accumulating partial steps.
 * @returns A rectangle editor.
 */
function createRectEditor(
  step: number,
  apply: (
    rect: Rect,
    delta: Point,
  ) => {
    rect: Rect
    deltaRect: Rect
    edges?: ResizeOptions['edges']
  },
  constrain = apply,
) {
  if (!Number.isFinite(step) || step <= 0) {
    throw new RangeError('Invalid keyboard step')
  }

  let movement = {
    x: 0,
    y: 0,
  }

  return createEditor<Rect>(
    rect => {
      movement = {
        x: 0,
        y: 0,
      }
      apply(rect, {
        x: 0,
        y: 0,
      })

      return {
        ...rect,
      }
    },
    (_, key, initial) => {
      const direction = getDirection(key)

      if (!direction) {
        return undefined
      }

      // A snapped edge can reach an off-grid limit only after passing it.
      // On reversal, start at the hard limit and keep any in-bounds fraction.
      const { deltaRect, edges } = constrain(initial, movement)
      const x = deltaRect.x + (edges?.right === true ? deltaRect.width : 0)
      const y = deltaRect.y + (edges?.bottom === true ? deltaRect.height : 0)

      if ((movement.x - x) * direction.x < 0) {
        movement.x = x
      }

      if ((movement.y - y) * direction.y < 0) {
        movement.y = y
      }

      movement.x += direction.x * step
      movement.y += direction.y * step

      return apply(initial, movement).rect
    },
  )
}

/**
 * Edit a rectangle with arrow keys.
 * @param step - Positive local units per press.
 * @param options - Pointer-equivalent drag constraints.
 * @returns A keyboard editor. Space or Enter toggles editing and Escape cancels.
 * @example
 * ```typescript
 * import { createKeyboardDrag } from 'one-touch/accessibility'
 * const edit=createKeyboardDrag(4)
 * edit.handle('Enter',{x:0,y:0,width:20,height:20})?.phase // 'start'
 * ```
 */
export function createKeyboardDrag(step: number, options: MoveOptions = {}) {
  return createRectEditor(
    step,
    createMove(options),
    options.grid
      && createMove({
        ...options,
        grid: {},
      }),
  )
}

/**
 * Edit a rectangle with arrow keys.
 * @param step - Positive local units per press.
 * @param options - Pointer-equivalent resize constraints.
 * @returns A keyboard editor. Space or Enter toggles editing and Escape cancels.
 * @example
 * ```typescript
 * import { createKeyboardResize } from 'one-touch/accessibility'
 * const edit=createKeyboardResize(4,{edges:{right:true}})
 * edit.handle('Enter',{x:0,y:0,width:20,height:20})?.phase // 'start'
 * ```
 */
export function createKeyboardResize(step: number, options: ResizeOptions) {
  return createRectEditor(
    step,
    createResize(options),
    options.grid
      && createResize({
        ...options,
        grid: {},
      }),
  )
}

/**
 * Preview insertion indices with arrows, Home and End.
 * @param count - List size.
 * @param columns - Grid columns, one for a vertical list.
 * @returns An editor reporting original and destination indices.
 * @example
 * ```typescript
 * import { createKeyboardSort } from 'one-touch/accessibility'
 * const sort=createKeyboardSort(3,1)
 * sort.handle(" ",0)
 * sort.handle("ArrowDown",0)?.value // 1
 * ```
 */
export function createKeyboardSort(count: number, columns: number) {
  const navigate = createKeyboardNavigation(count, columns)

  return createEditor<number>(index => {
    if (!Number.isInteger(index) || index < 0 || index >= count) {
      throw new RangeError('Invalid sort index')
    }

    return index
  }, navigate)
}
