/**
 * Allow for rounding in coordinate division and cell edge multiplication.
 */
const EDGE_TOLERANCE = 4 * Number.EPSILON

/**
 * Expand an edge toward positive infinity to avoid excluding boundary hits.
 * @param index - Grid line index along the search axis.
 * @param size - Cell width in scene units.
 * @returns An upper bound on the grid line coordinate.
 */
function upperEdge(index: number, size: number) {
  const edge = index * size

  return edge + Math.abs(edge) * EDGE_TOLERANCE
}

/**
 * Locate the first occupied coordinate at or above the target.
 * @param keys - Occupied indices in ascending order.
 * @param target - Cell index to locate.
 * @returns The insertion position, or the array length when all indices are smaller.
 */
function lowerBound(keys: number[], target: number) {
  let start = 0
  let end = keys.length

  while (start < end) {
    const middle = Math.floor((start + end) / 2)

    if ((keys[middle] ?? Infinity) < target) {
      start = middle + 1
    } else {
      end = middle
    }
  }

  return start
}

/**
 * Index occupied columns or rows for direct lookup and outward searches.
 * @template Value - Row index or identifier bucket stored at each occupied coordinate.
 */
export class GridAxis<Value> {
  /**
   * Sorted cell indices, excluding empty cells.
   */
  private readonly keys: number[] = []
  /**
   * Column or bucket for each occupied index.
   */
  private readonly values = new Map<number, Value>()

  /**
   * Number of occupied indices.
   */
  get size() {
    return this.keys.length
  }

  /**
   * Look up a single grid coordinate.
   * @param key - Column or row index.
   * @returns The stored value, or undefined for an empty coordinate.
   */
  get(key: number) {
    return this.values.get(key)
  }

  /**
   * Reuse an occupied coordinate or register its first value.
   * @param key - Column or row index.
   * @param create - Factory called only for an unoccupied coordinate.
   * @returns The existing or newly registered value.
   */
  getOrCreate(key: number, create: () => Value) {
    const existing = this.values.get(key)

    if (existing !== undefined) {
      return existing
    }

    const value = create()

    this.keys.splice(lowerBound(this.keys, key), 0, key)
    this.values.set(key, value)

    return value
  }

  /**
   * Drop a coordinate when its last member leaves.
   * @param key - Column or row index to remove.
   */
  delete(key: number) {
    if (this.values.delete(key)) {
      this.keys.splice(lowerBound(this.keys, key), 1)
    }
  }

  /**
   * Discard all coordinates and their contents.
   */
  clear() {
    this.keys.length = 0
    this.values.clear()
  }

  /**
   * Visit occupied indices from the closest edge outwards.
   * @param position - Search origin along this axis in scene units.
   * @param size - Cell width in scene units.
   * @yields Columns or buckets within the current distance limit.
   * @param limit - Current inclusive distance, which can shrink after each visit.
   */
  *near(position: number, size: number, limit: () => number) {
    let right = lowerBound(this.keys, Math.floor(position / size))
    let left = right - 1

    while (left >= 0 || right < this.keys.length) {
      // Round both lower bounds outwards before comparing opposite edges.
      const before = this.keys[left]
      const after = this.keys[right]
      const leftGap =
        before === undefined ? Infinity : position - upperEdge(before + 1, size)
      const rightGap =
        after === undefined ? Infinity : -upperEdge(-after, size) - position
      const takeLeft = before !== undefined && leftGap <= rightGap

      // Equal distances may still improve insertion rank.
      if (Math.min(leftGap, rightGap) > limit()) {
        break
      }

      const key = this.keys[takeLeft ? left-- : right++]
      const value = key === undefined ? undefined : this.values.get(key)

      if (value !== undefined) {
        yield value
      }
    }
  }
}
