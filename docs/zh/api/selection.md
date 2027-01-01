---
outline: 2
pageClass: api-detail
---

# 选择与对齐 {#overview}

## createSelection() {#create-selection}

创建支持任意拖动方向的矩形框选函数。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createSelection(options?: SelectionOptions): <T extends Rect>(
    start: Point,
    end: Point,
    items: readonly T[],
  ) => {
    rect: Rect
    selected: T[]
  }
  ```

- **参数**

  - `options` 要求完全包含或允许部分重叠。

- **详细信息**

  按原始顺序返回命中项并保留对象引用。

- **示例**

  ```ts
  import { createSelection } from 'one-touch/interactions'
  const box = { x: 1, y: 1, width: 2, height: 2 }
  createSelection()({ x: 5, y: 5 }, { x: 0, y: 0 }, [box]).selected.length // 1
  ```

- **相关链接**

  [SelectionOptions](./selection.md#selection-options) · [Rect](./math-rect.md#rect) · [Point](./math-geometry.md#point) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/selection.ts)

## createLasso() {#create-lasso}

根据元素中心是否落入闭合轨迹进行套索选择。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createLasso(
    vertices: readonly Point[],
  ): <T extends Rect>(items: readonly T[]) => T[]
  ```

- **参数**

  - `vertices` 套索轮廓的有序顶点，创建时复制。

- **详细信息**

  保留命中项的原始顺序和对象引用。

- **示例**

  ```ts
  import { createLasso } from 'one-touch/interactions'
  const box = { x: 0, y: 0, width: 2, height: 2 }
  createLasso([box, { x: 4, y: 0 }, { x: 0, y: 4 }])([box]).length // 1
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [Rect](./math-rect.md#rect) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/group.ts)

## createAlignment() {#create-alignment}

将移动矩形吸附到相邻元素的边缘或中心。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  function createAlignment(options?: AlignmentOptions): (
    rect: Rect,
    targets: readonly Rect[],
  ) => {
    rect: {
      width: number
      height: number
      x: number
      y: number
    }
    delta: {
      x: number
      y: number
    }
    guides: {
      x: number | undefined
      y: number | undefined
    }
  }
  ```

- **参数**

  - `options` 每个坐标轴的吸附容差。

- **返回值**

  返回调整后的矩形、位移和参考线坐标。

- **示例**

  ```ts
  import { createAlignment } from 'one-touch/interactions'
  const box = { x: 0, y: 0, width: 10, height: 10 }
  createAlignment()(box, [{ ...box, x: 12 }]).rect.x // 2
  ```

- **相关链接**

  [AlignmentOptions](./selection.md#alignment-options) · [Rect](./math-rect.md#rect) · [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/alignment.ts)

## SelectionOptions {#selection-options}

设置框选命中规则。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface SelectionOptions {
    readonly contain?: boolean
  }
  ```

- **详细信息**

  通过 `contain` 指定是否要求元素完全位于选框内。

- **成员**

  - `contain` 是否要求选框完整包含目标。

- **示例**

  ```ts
  import type { SelectionOptions } from 'one-touch/interactions'

  const options: SelectionOptions = { contain: true }
  ```

- **相关链接**

  [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)

## AlignmentOptions {#alignment-options}

设置边缘与中心线的吸附容差。

- **导入** `one-touch/interactions`、`@one-touch/interactions`

- **类型**

  ```ts
  interface AlignmentOptions {
    readonly tolerance?: number
  }
  ```

- **详细信息**

  容差决定可参与对齐的距离范围。

- **成员**

  - `tolerance` 各轴允许吸附的最大距离。

- **示例**

  ```ts
  import type { AlignmentOptions } from 'one-touch/interactions'

  const options: AlignmentOptions = { tolerance: 6 }
  ```

- **相关链接**

  [包文档](../packages/interactions.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/interactions/src/types.ts)
