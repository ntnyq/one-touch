# @one-touch/spatial

Query rectangles by point, area or distance.

## Exports

- **Functions** [`createSpatialIndex`](../api/spatial.md#create-spatial-index)
- **Types** [`SpatialIndex`](../api/spatial.md#spatial-index)

## Usage

The same API is available from `one-touch/spatial`.

`createSpatialIndex<Id = string>(cellSize = 64)` returns a `SpatialIndex<Id>`. Use a positive finite spacing near the typical object size. Pass finite coordinates and nonnegative widths and heights in one coordinate space. Point and rectangle queries use the grid, with a full scan for oversized query regions or unsafe cell indices.

`insert(id, rect)` copies the bounds. `update(id, rect)` replaces them without changing insertion order. Duplicate inserts and updates of unknown keys throw. `remove(id)` returns a boolean. Read `size` for the count or call `clear()` to empty the index.

`queryPoint(point)` includes edges. `queryRect(rect)` requires positive overlap area. Both return each matching ID once in insertion order.

`nearest(point, radius = Infinity)` measures Euclidean distance from the query point to the closest point on each candidate rectangle. The radius must be nonnegative and includes its boundary. A containing rectangle has distance zero. The earliest insertion wins ties. A miss returns `undefined`.

Even without a radius, `nearest` searches occupied columns and rows outward from the query point, skipping empty gaps. Each closer match narrows the search. A rectangle spanning multiple cells is measured once. Rectangles covering too many cells or using unsafe cell indices are checked separately on every query.

```ts
import { createSpatialIndex } from '@one-touch/spatial'

const index = createSpatialIndex()
const card = { x: 0, y: 0, width: 40, height: 20 }
index.insert('card', card)
index.queryPoint({ x: 40, y: 10 }) // ['card']
index.update('card', { ...card, x: 80 })
index.queryRect(card) // []
index.nearest({ x: 0, y: 0 }) // 'card'
index.nearest({ x: 75, y: 0 }, 5) // 'card'
index.remove('card') // true
```
