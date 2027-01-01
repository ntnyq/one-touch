<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/scroll</h1>

<p align="center">分配嵌套滚动位移并传递惯性。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/scroll"><img src="https://img.shields.io/npm/v/@one-touch/scroll.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/scroll"><img src="https://img.shields.io/npm/dy/@one-touch/scroll.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/scroll">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/scroll
```

## 导出

- **函数** `createScroll`、`scrollBy`、`createScrollInertia`
- **类型** `ScrollState`、`ScrollResult`

## 用法

也可从 `one-touch/scroll` 导入以下 API。

`createScroll(content, viewport, offset = 0)` 创建单轴 `ScrollState`，其中 `max = Math.max(0, content - viewport)`，初始偏移限制在 [0, max]。内容长度和视口长度均须为有限非负数。双轴滚动分别维护两组状态。

`scrollBy(states, delta)` 从内到外分配带符号的增量，正值朝末端移动。返回的 `ScrollResult` 包含新状态 `states`、未消耗位移 `remaining` 和当前方向上下一次可滚动的层级索引 `activeIndex`。增量为零或全部到达边界时索引为 −1。下一次拖动传入上次返回的状态。

`createScrollInertia(states, velocity, options?)` 保存释放时的位置，速度单位为布局单位每毫秒。沿用物理包的 `DecayOptions`，摩擦系数 `friction` 默认每毫秒 0.005，停止速度 `restSpeed` 默认每毫秒 0.01 个布局单位，两者均须为有限正数。采样时传入释放后经过的非负毫秒数，累计位移跨层分配，衰减过程连续。结果额外包含速度 `velocity` 和完成标记 `isDone`。完成或收到新输入时停止采样。宿主负责应用偏移并调度帧。

```ts
import { createScroll, scrollBy, createScrollInertia } from '@one-touch/scroll'

const inner = createScroll(120, 100, 15)
const outer = createScroll(500, 100)
const drag = scrollBy([inner, outer], 12)
drag.states.map(state => state.offset) // [20, 7]
const sample = createScrollInertia(drag.states, 1)
sample(16).activeIndex // 1
```

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
