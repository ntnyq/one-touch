import { createDropzone } from '@one-touch/interactions'
import type { DropzoneOptions } from '@one-touch/interactions'
import type { PluginRegistration, GestureManager } from '@one-touch/manager'
import { containsPoint } from '@one-touch/math'
import type { Point, Rect } from '@one-touch/math'
import type { MotionEvent } from '@one-touch/plugin'
import { createPan } from '@one-touch/recognizers'
import { getPanOrigin, createPresetManager } from './utils.ts'
import type { HookArguments, PanHooks } from './utils.ts'

/**
 * Zero-based position in a vertical board column.
 */
export interface BoardPosition {
  /**
   * Stable column identifier.
   */
  column: string
  /**
   * Insertion index after removing the source card.
   */
  index: number
}

/**
 * A measured column with live card geometry and optional drop policies.
 */
export interface BoardColumn<T> extends Pick<
  DropzoneOptions<T>,
  'getRect' | 'priority' | 'accept' | 'overlap'
> {
  /**
   * Unique column identifier.
   */
  id: string
  /**
   * Cards in visual order, including the original source placeholder.
   */
  getCards: () => readonly { item: T; rect: Rect }[]
}

/**
 * Temporary drag state for a host-rendered card and insertion marker.
 */
export interface BoardMove<T> {
  /**
   * Application payload captured on activation.
   */
  item: T
  /**
   * Original position before any mutations.
   */
  from: BoardPosition
  /**
   * Candidate insertion point or null outside eligible columns.
   */
  to: BoardPosition | null
  /**
   * Floating card rectangle in the input coordinate space.
   */
  rect: Rect
}

/**
 * Public callbacks for one board surface.
 */
type BoardOptions<T> = {
  /**
   * Ordered destinations and their live geometry.
   */
  columns: readonly BoardColumn<T>[]
  /**
   * Show a temporary card, or clear it on release and cancellation.
   */
  preview: (move: BoardMove<T> | null) => void
  /**
   * Move the card once after a valid release at a different position.
   */
  commit: (item: T, from: BoardPosition, to: BoardPosition) => void
}

/**
 * Locate the original card using the press rather than the activation point.
 * @param columns - Board columns in registration order.
 * @param point - Press position.
 * @returns Source snapshot if the press hit a visible card.
 */
function findCard<T>(columns: readonly BoardColumn<T>[], point: Point) {
  for (const column of columns) {
    if (!containsPoint(column.getRect(), point)) {
      continue
    }

    for (const [index, card] of column.getCards().entries()) {
      if (containsPoint(card.rect, point)) {
        return {
          item: card.item,
          from: {
            column: column.id,
            index,
          },
          rect: {
            ...card.rect,
          },
        }
      }
    }
  }

  return undefined
}

/**
 * Count card midpoints above the pointer, excluding the original placeholder.
 * @param column - Current destination.
 * @param from - Source before removal.
 * @param y - Pointer ordinate in the column's coordinate space.
 * @returns Insertion position after removal.
 */
function getInsertion<T>(
  column: BoardColumn<T>,
  from: BoardPosition,
  y: number,
): BoardPosition {
  let index = 0

  for (const [i, { rect }] of column.getCards().entries()) {
    if (column.id === from.column && i === from.index) {
      continue
    }

    if (y < rect.y + rect.height / 2) {
      break
    }

    index++
  }

  return {
    column: column.id,
    index,
  }
}

/**
 * Reuse dropzone eligibility and priority for every board measurement.
 * @param columns - Unique column registrations.
 * @returns A destination resolver and cleanup operations.
 */
function createTargets<T>(columns: readonly BoardColumn<T>[]) {
  const zones = createDropzone<T>()
  const ids = new Set<string>()
  let target: BoardColumn<T> | undefined

  for (const column of columns) {
    if (ids.has(column.id)) {
      throw new RangeError('Duplicate board column')
    }

    ids.add(column.id)
    zones.register({
      ...column,
      getRect: () => column.getRect(),
      accept: item => column.accept?.(item) ?? true,
      onMove() {
        target = column
      },
    })
  }

  return {
    /**
     * Resolve against current viewport geometry, including after scrolling.
     */
    locate(item: T, point: Point, rect: Rect): BoardColumn<T> | undefined {
      target = undefined
      zones.update(item, point, rect)

      return target
    },
    cancel: zones.cancel,
    destroy: zones.destroy,
  }
}

/**
 * Recompute the floating rectangle and the current insertion point.
 * @param targets - Drop policy for the registered columns.
 * @param event - Latest mapped pan sample.
 * @param card - Card geometry at the original press.
 * @returns Current preview, with no insertion point outside eligible columns.
 */
function measure<T>(
  targets: ReturnType<typeof createTargets<T>>,
  event: MotionEvent,
  card: Omit<BoardMove<T>, 'to'>,
): BoardMove<T> {
  const { item, from, rect: start } = card
  const rect = {
    ...start,
    x: start.x + event.movement.x,
    y: start.y + event.movement.y,
  }
  const column = targets.locate(item, event.center, rect)
  const to = column ? getInsertion(column, from, event.center.y) : null

  return {
    item,
    from,
    to,
    rect,
  }
}

/**
 * Track a board drag independently of host rendering and data mutations.
 * @param options - Source columns and display callbacks.
 * @returns Drag state operations for one manager.
 */
function createBoardDrag<T>(options: BoardOptions<T>) {
  const columns = [...options.columns]
  const targets = createTargets(columns)
  let source: ReturnType<typeof findCard<T>>
  let latest: MotionEvent | undefined

  /**
   * Clear retained payloads and geometry during silent cleanup.
   */
  function clear() {
    source = undefined
    latest = undefined
    targets.cancel()
  }

  /**
   * Update a preview without committing data to the host.
   */
  function update(event = latest) {
    if (!event || !source) {
      return
    }

    latest = event
    options.preview(measure(targets, event, source))
  }

  /**
   * Commit only valid moves after clearing the temporary preview.
   */
  function finish(event?: MotionEvent) {
    if (!source) {
      return
    }

    const move = event && measure(targets, event, source)

    clear()
    options.preview(null)

    if (
      move?.to
      && (move.from.column !== move.to.column
        || move.from.index !== move.to.index)
    ) {
      options.commit(move.item, move.from, move.to)
    }
  }

  return {
    /**
     * Select a source once, before preview geometry changes.
     */
    start(event: MotionEvent) {
      source = findCard(columns, getPanOrigin(event))
    },
    update,
    finish,
    clear,
    destroy: targets.destroy,
  }
}

/**
 * Sort cards in a column or transfer them between columns and empty destinations.
 * @template T - Application card payload.
 * @param options - Measured columns, preview renderer and commit handler.
 * @param settings - Optional clock, point mapper, diagnostics and ordered plugins.
 * @returns A pan manager with refresh for stationary drags during scrolling.
 * @example
 * ```typescript
 * import { createBoardPreset } from 'one-touch/presets'
 * const board = createBoardPreset({
 *   columns:[{id:'todo', getRect:()=>({x:0,y:0,width:240,height:300}),
 *     getCards:()=>[{item:'draft',rect:{x:0,y:0,width:240,height:48}}]}],
 *   preview:console.log,commit:console.log,
 * })
 * board.destroy()
 * ```
 */
export function createBoardPreset<
  T,
  const P extends readonly PluginRegistration[] = readonly [],
>(
  options: BoardOptions<T>,
  ...settings: HookArguments<P, PanHooks<P>>
): GestureManager<readonly [ReturnType<typeof createPan>, ...P]> & {
  /**
   * Remeasure column and card positions after scrolling.
   * @example
   * ```typescript
   * import { createBoardPreset } from 'one-touch/presets'
   * const board = createBoardPreset({
   *   columns: [{ id: 'todo', getRect: () => document.body.getBoundingClientRect(), getCards: () => [] }],
   *   preview: console.log, commit: console.log,
   * })
   * document.addEventListener('scroll', board.refresh)
   * ```
   */
  refresh: () => void
} {
  const drag = createBoardDrag(options)
  const manager = createPresetManager(createPan(), settings[0] ?? {}, {
    onPanStart: event => drag.start(event),
    onPan: drag.update,
    onPanEnd: drag.finish,
    onPanCancel: () => drag.finish(),
  })
  const { reset, destroy } = manager

  return Object.assign(manager, {
    refresh: () => drag.update(),
    /**
     * Forget the last drag so later scroll events cannot revive it.
     */
    reset() {
      drag.clear()
      reset()
    },
    /**
     * Release column registrations as well as the pan manager.
     */
    destroy() {
      drag.clear()
      drag.destroy()
      destroy()
    },
  })
}
