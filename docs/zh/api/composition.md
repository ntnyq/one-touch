---
outline: 2
pageClass: api-detail
---

# 组合规则 {#overview}

## createExclusiveRule() {#create-exclusive-rule}

根据优先级选择首个成功的识别器。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  function createExclusiveRule<const TName extends string>(
    ...names: CompositionRule<TName>['names']
  ): CompositionRule<TName>
  ```

- **参数**

  - `names` 按优先级排列的不同插件名，至少两个。

- **详细信息**

  按优先级从高到低传入插件名称。

- **示例**

  ```ts
  import { createManager, createExclusiveRule } from 'one-touch/manager'
  import { createPan, createSwipe } from 'one-touch/recognizers'
  const manager = createManager({
    plugins: [createPan(), createSwipe()],
    rules: [createExclusiveRule('pan', 'swipe')],
  })
  ```

- **相关链接**

  [CompositionRule](./composition.md#composition-rule) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/rules.ts)

## createRaceRule() {#create-race-rule}

让同一会话中最先发出事件的识别器获胜。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  function createRaceRule<const TName extends string>(
    ...names: CompositionRule<TName>['names']
  ): CompositionRule<TName>
  ```

- **参数**

  - `names` 参与竞争的不同插件名，至少两个。

- **详细信息**

  下一次会话重新竞争。

- **示例**

  ```ts
  import { createManager, createRaceRule } from 'one-touch/manager'
  import { createPan, createSwipe } from 'one-touch/recognizers'
  const manager = createManager({
    plugins: [createPan(), createSwipe()],
    rules: [createRaceRule('pan', 'swipe')],
  })
  ```

- **相关链接**

  [CompositionRule](./composition.md#composition-rule) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/rules.ts)

## createSequenceRule() {#create-sequence-rule}

限定识别器在同一会话内的激活顺序。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  function createSequenceRule<const TName extends string>(
    ...names: CompositionRule<TName>['names']
  ): CompositionRule<TName>
  ```

- **参数**

  - `names` 按激活次序排列的不同插件名，至少两个。

- **详细信息**

  后续识别器需要等待前置步骤成立。

- **示例**

  ```ts
  import { createManager, createSequenceRule } from 'one-touch/manager'
  import { createPan, createSwipe } from 'one-touch/recognizers'
  const manager = createManager({
    plugins: [createPan(), createSwipe()],
    rules: [createSequenceRule('pan', 'swipe')],
  })
  ```

- **相关链接**

  [CompositionRule](./composition.md#composition-rule) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/rules.ts)

## createSimultaneousRule() {#create-simultaneous-rule}

允许一组识别器并行工作。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  function createSimultaneousRule<const TName extends string>(
    ...names: CompositionRule<TName>['names']
  ): CompositionRule<TName>
  ```

- **参数**

  - `names` 允许并行的不同插件名，至少两个。

- **详细信息**

  适合同时监听双指缩放和旋转。

- **示例**

  ```ts
  import { createManager, createSimultaneousRule } from 'one-touch/manager'
  import { createPan, createSwipe } from 'one-touch/recognizers'
  const manager = createManager({
    plugins: [createPan(), createSwipe()],
    rules: [createSimultaneousRule('pan', 'swipe')],
  })
  ```

- **相关链接**

  [CompositionRule](./composition.md#composition-rule) · [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/rules.ts)

## CompositionRule {#composition-rule}

定义一组插件的组合方式。

- **导入** `one-touch/manager`、`@one-touch/manager`

- **类型**

  ```ts
  interface CompositionRule<Name extends string = string> {
    readonly mode: CompositionMode
    readonly names: readonly [Name, Name, ...Name[]]
  }
  ```

- **详细信息**

  `names` 使用插件名，即使一个插件拥有多个事件也只填一次。

- **成员**

  - `mode` 组合模式。
  - `names` 至少两个不同的插件名。

- **示例**

  ```ts
  import type { CompositionRule } from 'one-touch/manager'

  const rule: CompositionRule = { mode: 'race', names: ['pan', 'longPress'] }
  ```

- **相关链接**

  [包文档](../packages/manager.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/manager/src/types.ts)
