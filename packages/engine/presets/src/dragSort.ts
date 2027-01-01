import type { PluginRegistration, GestureManager } from '@one-touch/manager'
import { clamp } from '@one-touch/physics'
import type { AdvancedOptions, MotionEvent } from '@one-touch/plugin'
import { createLongPressPan } from '@one-touch/recognizers'
import { assertTrack, createPresetManager } from './utils.ts'
import type { HookArguments, SortHooks } from './utils.ts'

/**
 * Reorder uniform rows after a long press in list-local coordinates.
 * @param options - Row geometry, hold limits, preview and commit callbacks.
 * @param settings - Optional clock, point mapper, diagnostics and ordered plugins.
 * @returns A manager that clears the preview on cancellation or release.
 * @example
 * ```typescript
 * import { createDragSortPreset } from 'one-touch/presets'
 * const list = createDragSortPreset({count:5,rowHeight:48,preview:console.log,commit:console.log})
 * list.destroy()
 * ```
 */
export function createDragSortPreset<
  const P extends readonly PluginRegistration[] = readonly [],
>(
  options: {
    /**
     * Total number of rows in the list.
     */
    count: number
    /**
     * Uniform row height in the same units as the pointer coordinates.
     */
    rowHeight: number
    /**
     * Read the content offset when using viewport-local pointer coordinates.
     */
    getScrollTop?: () => number
    /**
     * Long-press activation and pan settings.
     */
    hold?: AdvancedOptions['longPressPan']
    /**
     * Render the proposed move, or clear the preview on null.
     */
    preview: (move: { from: number; to: number; offset: number } | null) => void
    /**
     * Apply a completed move using zero-based row indices.
     */
    commit: (from: number, to: number) => void
  },
  ...settings: HookArguments<P, SortHooks<P>>
): GestureManager<readonly [ReturnType<typeof createLongPressPan>, ...P]> & {
  /**
   * Refresh the drag preview after scrolling without a move event.
   * @example
   * ```typescript
   * import { createDragSortPreset } from 'one-touch/presets'
   * const list = createDragSortPreset({
   *   count: 5, rowHeight: 48, getScrollTop: () => window.scrollY,
   *   preview: console.log, commit: console.log,
   * })
   * window.addEventListener('scroll', list.refresh)
   * ```
   */
  refresh: () => void
} {
  const { count, rowHeight, hold, preview, commit, getScrollTop } = options

  assertTrack(count, rowHeight)

  const { start, locate } = createRowTracker(count, rowHeight, getScrollTop)
  let latest: MotionEvent | undefined

  /**
   * Store the latest movement for scroll-only frames.
   */
  function update(event: MotionEvent) {
    latest = event
    preview(locate(event))
  }

  const pan = createLongPressPan(hold)
  const manager = createPresetManager(pan, settings[0] ?? {}, {
    onLongPressPanStart(event) {
      start(event)
      update(event)
    },
    onLongPressPan: update,
    onLongPressPanCancel() {
      latest = undefined
      preview(null)
    },
    onLongPressPanEnd(event) {
      const move = locate(event)

      latest = undefined
      preview(null)

      if (move && move.from !== move.to) {
        commit(move.from, move.to)
      }
    },
  })

  const { reset, destroy } = manager

  return Object.assign(manager, {
    /**
     * Recompute a stationary preview when the container scrolls.
     */
    refresh() {
      if (latest && manager.getState()) {
        preview(locate(latest))
      }
    },
    reset() {
      latest = undefined
      reset()
    },
    destroy() {
      latest = undefined
      destroy()
    },
  })
}

/**
 * Resolve uniform row indices from viewport-local pointer coordinates.
 * @param count - Total rows.
 * @param rowHeight - Height per row.
 * @param getScrollTop - Actual content offset in pointer units.
 * @returns Start and update operations for a single list.
 */
function createRowTracker(
  count: number,
  rowHeight: number,
  getScrollTop?: () => number,
) {
  let from = -1
  let startScroll = 0

  /**
   * Read the actual displacement, including external scroll changes.
   */
  function readScroll() {
    const offset = getScrollTop?.() ?? 0

    if (!Number.isFinite(offset)) {
      throw new RangeError('Invalid scroll offset')
    }

    return offset
  }

  /**
   * Capture the pressed row before any automatic scrolling.
   */
  function start(event: MotionEvent) {
    startScroll = readScroll()
    from = Math.floor(
      (startScroll + event.center.y - event.movement.y) / rowHeight,
    )
  }

  /**
   * Include displacement accumulated while the pointer was stationary.
   */
  function locate({ movement }: MotionEvent) {
    if (from < 0 || from >= count) {
      return null
    }

    const offset = movement.y + (readScroll() - startScroll)

    return {
      from,
      to: clamp(
        from + Math.sign(offset) * Math.round(Math.abs(offset) / rowHeight),
        0,
        count - 1,
      ),
      offset,
    }
  }

  return {
    start,
    locate,
  }
}
