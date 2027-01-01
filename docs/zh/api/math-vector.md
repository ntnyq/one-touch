---
outline: 2
pageClass: api-detail
---

# 向量 {#overview}

## add() {#add}

计算两个向量之和。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function add(
    a: Point,
    b: Point,
  ): {
    x: number
    y: number
  }
  ```

- **参数**

  - `a` 第一个向量。
  - `b` 第二个向量。

- **详细信息**

  分别相加横纵分量，得到合成位移。

- **示例**

  ```ts
  import { add } from 'one-touch/math'
  add({ x: 1, y: 2 }, { x: 3, y: 4 }) // {x:4,y:6}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)

## subtract() {#subtract}

计算两个向量之差。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function subtract(
    a: Point,
    b: Point,
  ): {
    x: number
    y: number
  }
  ```

- **参数**

  - `a` 被减向量。
  - `b` 减向量。

- **详细信息**

  用终点减去起点可得到从起点指向终点的位移向量。

- **示例**

  ```ts
  import { subtract } from 'one-touch/math'
  subtract({ x: 1, y: 2 }, { x: 3, y: 4 }) // {x:-2,y:-2}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)

## multiply() {#multiply}

将向量乘以标量。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function multiply(
    vector: Point,
    scalar: number,
  ): {
    x: number
    y: number
  }
  ```

- **参数**

  - `vector` 待缩放向量。
  - `scalar` 有符号倍率。

- **详细信息**

  两个坐标分量使用同一倍率，负值会反转方向。

- **示例**

  ```ts
  import { multiply } from 'one-touch/math'
  multiply({ x: 1, y: 2 }, 3) // {x:3,y:6}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)

## normalize() {#normalize}

将向量归一化。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function normalize(vector: Point): {
    x: number
    y: number
  }
  ```

- **参数**

  - `vector` 输入向量。

- **详细信息**

  保留原方向并将长度缩放为一，零向量仍返回零向量。

- **示例**

  ```ts
  import { normalize } from 'one-touch/math'
  normalize({ x: 3, y: 4 }) // {x:0.6,y:0.8}
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)

## dot() {#dot}

计算两个向量的点积。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function dot(a: Point, b: Point): number
  ```

- **参数**

  - `a` 第一个向量。
  - `b` 第二个向量。

- **返回值**

  返回对应分量乘积之和，可用于判断方向是否一致。

- **示例**

  ```ts
  import { dot } from 'one-touch/math'
  dot({ x: 1, y: 2 }, { x: 3, y: 4 }) // 11
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)

## cross() {#cross}

计算二维向量叉积的有符号标量。

- **导入** `one-touch/math`、`@one-touch/math`

- **类型**

  ```ts
  function cross(a: Point, b: Point): number
  ```

- **参数**

  - `a` 第一个向量。
  - `b` 第二个向量。

- **详细信息**

  交换向量顺序会改变结果的符号。

- **示例**

  ```ts
  import { cross } from 'one-touch/math'
  cross({ x: 1, y: 2 }, { x: 3, y: 4 }) // -2
  ```

- **相关链接**

  [Point](./math-geometry.md#point) · [包文档](../packages/math.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/math/src/vector.ts)
