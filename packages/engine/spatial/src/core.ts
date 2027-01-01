import { containsPoint, intersectsRect } from '@one-touch/math'
import type { Point, Rect } from '@one-touch/math'
import { GridAxis } from './axis.ts'

/**
 * Default grid spacing in scene units.
 */
const DEFAULT_CELL_SIZE = 64
/**
 * Limit memory per object and work per query on oversized regions.
 */
const MAX_CELLS = 1024

/**
 * Mutable rectangle index keyed by caller-owned identifiers.
 * @template Id - Key used to update bounds and identify query results.
 */
export interface SpatialIndex<Id> {
  /**
   * Number of indexed objects.
   */
  readonly size: number
  /**
   * Register a new identifier and copy its bounds.
   * @param id - Unique key for the new rectangle.
   * @param rect - Scene bounds with nonnegative width and height.
   * @throws Error if the key is already registered.
   * @example
   * ```typescript
   * import { createSpatialIndex } from '@one-touch/spatial'
   * const index = createSpatialIndex()
   * index.insert('a', { x: 0, y: 0, width: 10, height: 10 })
   * index.size // 1
   * ```
   */
  insert(id: Id, rect: Rect): void
  /**
   * Replace existing bounds without changing insertion order.
   * @param id - Registered key to move or resize.
   * @param rect - Replacement scene bounds copied into the index.
   * @throws Error if the key is missing.
   * @example
   * ```typescript
   * import { createSpatialIndex } from '@one-touch/spatial'
   * const index = createSpatialIndex()
   * index.insert('a', { x: 0, y: 0, width: 10, height: 10 })
   * index.update('a', { x: 20, y: 0, width: 10, height: 10 })
   * index.queryPoint({ x: 0, y: 0 }) // []
   * ```
   */
  update(id: Id, rect: Rect): void
  /**
   * Return whether an object was removed.
   * @param id - Key to unregister.
   * @returns False if the key was already absent.
   * @example
   * ```typescript
   * import { createSpatialIndex } from '@one-touch/spatial'
   * const index = createSpatialIndex()
   * index.insert('a', { x: 0, y: 0, width: 10, height: 10 })
   * index.remove('a') // true
   * index.remove('a') // false
   * ```
   */
  remove(id: Id): boolean
  /**
   * Discard all entries.
   * @example
   * ```typescript
   * import { createSpatialIndex } from '@one-touch/spatial'
   * const index = createSpatialIndex()
   * index.insert('a', { x: 0, y: 0, width: 10, height: 10 })
   * index.clear()
   * index.size // 0
   * ```
   */
  clear(): void
  /**
   * Find inclusive hits in insertion order.
   * @param point - Scene position to test.
   * @returns Keys of rectangles containing the point, including their edges.
   * @example
   * ```typescript
   * import { createSpatialIndex } from '@one-touch/spatial'
   * const index = createSpatialIndex()
   * index.insert('a', { x: 0, y: 0, width: 10, height: 10 })
   * index.queryPoint({ x: 10, y: 10 }) // ['a']
   * ```
   */
  queryPoint(point: Point): Id[]
  /**
   * Find positive-area overlaps in insertion order.
   * @param rect - Search bounds in scene units.
   * @returns Matching keys, excluding rectangles that only touch the boundary.
   * @example
   * ```typescript
   * import { createSpatialIndex } from '@one-touch/spatial'
   * const index = createSpatialIndex()
   * index.insert('a', { x: 0, y: 0, width: 10, height: 10 })
   * index.queryRect({ x: 10, y: 0, width: 5, height: 5 }) // []
   * ```
   */
  queryRect(rect: Rect): Id[]
  /**
   * Return the first closest rectangle within the optional radius.
   * @param point - Search origin in scene coordinates.
   * @param radius - Inclusive nonnegative distance limit in scene units. Defaults to Infinity.
   * @returns The earliest inserted key among equally close hits, or undefined if none qualify.
   * @example
   * ```typescript
   * import { createSpatialIndex } from '@one-touch/spatial'
   * const index = createSpatialIndex()
   * index.insert('a', { x: 0, y: 0, width: 10, height: 10 })
   * index.nearest({ x: 12, y: 5 }, 2) // 'a'
   * ```
   */
  nearest(point: Point, radius?: number): Id | undefined
}

/**
 * Reject invalid geometry before changing any buckets.
 * @param point - Scene coordinates to validate.
 * @throws RangeError if either coordinate is nonfinite.
 */
function checkPoint({ x, y }: Point) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new RangeError('Expected finite coordinates')
  }
}

/**
 * Compute the covered cells or fall back to scanning for large extents.
 * @param rect - Bounds including both far edges.
 * @param size - Grid spacing in scene units.
 * @returns Column and row pairs, or undefined if indices are unsafe or coverage exceeds the cell limit.
 */
function cells(rect: Rect, size: number) {
  checkPoint(rect)
  const { x, y, width, height } = rect

  checkPoint({
    x: x + width,
    y: y + height,
  })

  if (width < 0 || height < 0) {
    throw new RangeError('Expected nonnegative extents')
  }

  const left = Math.floor(x / size)
  const top = Math.floor(y / size)
  const right = Math.floor((x + width) / size)
  const bottom = Math.floor((y + height) / size)

  if (
    ![left, top, right, bottom].every(Number.isSafeInteger)
    || (right - left + 1) * (bottom - top + 1) > MAX_CELLS
  ) {
    return undefined
  }

  const keys: [number, number][] = []

  for (let i = left; i <= right; i++) {
    for (let j = top; j <= bottom; j++) {
      keys.push([i, j])
    }
  }

  return keys
}

/**
 * Rectangle snapshot with its original rank and occupied cells.
 */
interface Entry {
  /**
   * Copied scene bounds.
   */
  rect: Rect
  /**
   * Missing for objects too large to bucket.
   */
  keys: [number, number][] | undefined
  /**
   * Stable insertion rank.
   */
  order: number
}

/**
 * Maintain cell membership separately from query ordering.
 * @param cellSize - Side length of a grid cell in scene units.
 * @returns Entry storage and operations that keep buckets and oversized entries in sync.
 */
function createGrid<Id>(cellSize: number) {
  const entries = new Map<Id, Entry>()
  const buckets = new GridAxis<GridAxis<Set<Id>>>()
  const large = new Set<Id>()

  function remove(id: Id) {
    const entry = entries.get(id)

    if (!entry) {
      return false
    }

    large.delete(id)

    for (const [x, y] of entry.keys ?? []) {
      const column = buckets.get(x)
      const bucket = column?.get(y)

      bucket?.delete(id)

      if (column && bucket?.size === 0) {
        column.delete(y)

        if (!column.size) {
          buckets.delete(x)
        }
      }
    }

    return entries.delete(id)
  }

  function store(id: Id, bounds: Rect, rank: number) {
    const { x, y, width, height } = bounds
    const rect = {
      x,
      y,
      width,
      height,
    }
    const keys = cells(rect, cellSize)

    remove(id)
    entries.set(id, {
      rect,
      keys,
      order: rank,
    })

    if (!keys) {
      large.add(id)
    }

    for (const [columnIndex, rowIndex] of keys ?? []) {
      const column = buckets.getOrCreate(
        columnIndex,
        () => new GridAxis<Set<Id>>(),
      )
      const bucket = column.getOrCreate(rowIndex, () => new Set<Id>())

      bucket.add(id)
    }
  }

  return {
    entries,
    buckets,
    large,
    remove,
    store,
    cellSize,
  }
}

/**
 * Filter unique cell candidates, including unbucketed objects.
 * @param grid - Index containing the candidate rectangles.
 * @param bounds - Search region used to select candidate cells.
 * @param test - Exact geometry check for each candidate.
 * @returns Matching keys in original insertion order.
 */
function query<Id>(
  grid: ReturnType<typeof createGrid<Id>>,
  bounds: Rect,
  test: (rect: Rect) => boolean,
) {
  const { entries, buckets, large, cellSize } = grid
  const keys = cells(bounds, cellSize)
  const ids = new Set(large)

  for (const [x, y] of keys ?? []) {
    for (const id of buckets.get(x)?.get(y) ?? []) {
      ids.add(id)
    }
  }

  const hits: { id: Id; order: number }[] = []

  for (const id of keys ? ids : entries.keys()) {
    const entry = entries.get(id)

    if (entry && test(entry.rect)) {
      hits.push({
        id,
        order: entry.order,
      })
    }
  }

  return hits.toSorted((a, b) => a.order - b.order).map(hit => hit.id)
}

/**
 * Compare Euclidean distance to the rectangle surface, resolving ties by rank.
 * @param grid - Index to search.
 * @param point - Search origin in scene coordinates.
 * @param radius - Initial inclusive distance limit in scene units.
 * @returns The closest key in range, or undefined when no rectangle qualifies.
 */
function findNearest<Id>(
  grid: ReturnType<typeof createGrid<Id>>,
  point: Point,
  radius: number,
) {
  let limit = radius

  checkPoint(point)

  if (!(radius >= 0)) {
    throw new RangeError('Invalid radius')
  }

  let best: Id | undefined
  let rank = Infinity

  const { entries, buckets, cellSize, large } = grid
  const seen = new Set<Id>()

  function consider(id: Id) {
    const entry = entries.get(id)

    if (!entry || seen.has(id)) {
      return
    }

    seen.add(id)
    const { rect, order: position } = entry
    const dx = Math.max(0, rect.x - point.x, point.x - (rect.x + rect.width))
    const dy = Math.max(0, rect.y - point.y, point.y - (rect.y + rect.height))
    const distance = Math.hypot(dx, dy)

    if (distance < limit || (distance === limit && position < rank)) {
      best = id
      limit = distance
      rank = position
    }
  }

  for (const id of large) {
    consider(id)
  }

  // Any closer rectangle must occupy a cell within the limit on both axes.
  const getLimit = () => limit

  for (const column of buckets.near(point.x, cellSize, getLimit)) {
    for (const bucket of column.near(point.y, cellSize, getLimit)) {
      for (const id of bucket) {
        consider(id)
      }
    }
  }

  return best
}

/**
 * Index axis-aligned rectangles in a uniform grid.
 * @template Id - Unique key type, defaulting to string.
 * @param cellSize - Positive finite grid spacing in scene units.
 * @returns An empty index with stable insertion order across updates.
 * @throws RangeError for a nonpositive or nonfinite cell size.
 * @example
 * ```typescript
 * import { createSpatialIndex } from '@one-touch/spatial'
 * const index = createSpatialIndex()
 * index.insert('a',{x:0,y:0,width:10,height:10})
 * index.queryPoint({x:1,y:2}) // ['a']
 * ```
 */
export function createSpatialIndex<Id = string>(
  cellSize = DEFAULT_CELL_SIZE,
): SpatialIndex<Id> {
  if (!Number.isFinite(cellSize) || cellSize <= 0) {
    throw new RangeError('Invalid cell size')
  }

  const grid = createGrid<Id>(cellSize)
  const { entries, store, remove, buckets, large } = grid
  let order = 0

  return {
    get size() {
      return entries.size
    },
    insert(id, rect) {
      if (entries.has(id)) {
        throw new Error('Duplicate spatial identifier')
      }

      store(id, rect, order++)
    },
    update(id, rect) {
      const entry = entries.get(id)

      if (!entry) {
        throw new Error('Unknown spatial identifier')
      }

      store(id, rect, entry.order)
    },
    remove,
    clear() {
      entries.clear()
      buckets.clear()
      large.clear()
      order = 0
    },
    queryPoint({ x, y }) {
      return query(
        grid,
        {
          x,
          y,
          width: 0,
          height: 0,
        },
        rect =>
          containsPoint(rect, {
            x,
            y,
          }),
      )
    },
    queryRect(bounds) {
      return query(grid, bounds, rect => intersectsRect(rect, bounds))
    },
    nearest(point, radius = Infinity) {
      return findNearest(grid, point, radius)
    },
  }
}
