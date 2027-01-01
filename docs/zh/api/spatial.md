---
outline: 2
pageClass: api-detail
---

# 空间索引 {#overview}

## createSpatialIndex() {#create-spatial-index}

创建基于均匀网格的矩形空间索引。

- **导入** `one-touch/spatial`、`@one-touch/spatial`

- **类型**

  ```ts
  function createSpatialIndex<Id = string>(cellSize?: number): SpatialIndex<Id>
  ```

- **参数**

  - `cellSize` 场景坐标系中正且有限的网格边长。

- **详细信息**

  按标识符插入或更新矩形，更新后保留原插入顺序。

- **示例**

  ```ts
  import { createSpatialIndex } from '@one-touch/spatial'
  const index = createSpatialIndex()
  index.insert('a', { x: 0, y: 0, width: 10, height: 10 })
  index.queryPoint({ x: 1, y: 2 }) // ['a']
  ```

- **相关链接**

  [SpatialIndex](./spatial.md#spatial-index) · [包文档](../packages/spatial.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/spatial/src/core.ts)

## SpatialIndex {#spatial-index}

描述可变的矩形索引。

- **导入** `one-touch/spatial`、`@one-touch/spatial`

- **类型**

  ```ts
  interface SpatialIndex<Id> {
    readonly size: number
    insert(id: Id, rect: Rect): void
    update(id: Id, rect: Rect): void
    remove(id: Id): boolean
    clear(): void
    queryPoint(point: Point): Id[]
    queryRect(rect: Rect): Id[]
    nearest(point: Point, radius?: number): Id | undefined
  }
  ```

- **详细信息**

  使用自定义标识符维护条目，可按点、矩形或最近距离查询。

- **成员**

  - `size` 当前条目数。
  - `insert` 注册标识并复制边界。
  - `update` 替换矩形并保留插入顺序。
  - `remove` 移除条目并报告是否成功。
  - `clear` 清空索引。
  - `queryPoint` 按插入顺序返回包含该点的矩形。
  - `queryRect` 返回有正面积重叠的条目。
  - `nearest` 返回指定半径内最近的条目，等距时按插入顺序选择。

- **示例**

  ```ts
  import type { SpatialIndex } from 'one-touch/spatial'

  type Query = SpatialIndex<string>['queryRect']
  ```

- **相关链接**

  [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [包文档](../packages/spatial.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/spatial/src/core.ts)
