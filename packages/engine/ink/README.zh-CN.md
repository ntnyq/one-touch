<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/ink</h1>

<p align="center">生成压感笔迹、检测橡皮擦命中并回放。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/ink"><img src="https://img.shields.io/npm/v/@one-touch/ink.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/ink"><img src="https://img.shields.io/npm/dy/@one-touch/ink.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/ink">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/ink
```

## 导出

- **函数** `createStroke`、`getStrokeOutline`、`hitTestStroke`、`replayStroke`
- **类型** `InkSample`、`StrokePoint`、`BrushOptions`

## 用法

也可从 `one-touch/ink` 导入以下 API。

`createStroke(samples, options?)` 将 `InkSample[]` 转为 `StrokePoint[]`。每个点包含有限的局部坐标 `x`、`y`，非递减的毫秒时间戳 `time` 和笔画直径 `width`。输入压感 `pressure` 取值为 0 到 1，默认 0.5。空输入返回空数组。

`BrushOptions` 默认为 `{ minWidth: 1, maxWidth: 6, speedScale: 1, taper: 0, smooth: true }`。三角滤波保留首尾位置。直径按 `pressure / (1 + speed / speedScale)` 在最小值与最大值之间插值，要求最大值不小于最小值且两者非负。速度单位为坐标单位每毫秒，首点及时间戳相同的相邻点按零速处理。`speedScale` 须为正数。`taper` 为非负距离，正值使首尾在该距离内渐变至零，静止点保留原直径。采样稀疏时会在渐变边界插入插值点。数值选项均须有限。

将 `getStrokeOutline(stroke)` 返回的多边形闭合并按非零环绕规则填充，保留交叉处的笔迹。端点用折线近似半圆，连续重合点取最大直径。`hitTestStroke(stroke, center, radius = 0)` 检测非负半径的圆形橡皮擦是否接触同一填充区域或边界。`replayStroke(stroke, elapsed)` 接收自首点起经过的非负毫秒数，保留同时刻的所有点，并在相邻采样点间插值计算位置与直径。

```ts
import {
  createStroke,
  getStrokeOutline,
  hitTestStroke,
  replayStroke,
} from '@one-touch/ink'

const stroke = createStroke([
  { x: 0, y: 0, time: 100, pressure: 0.4 },
  { x: 10, y: 0, time: 120, pressure: 1 },
])
const frame = replayStroke(stroke, 10)
getStrokeOutline(frame)
hitTestStroke(stroke, { x: 5, y: 0 }, 2) // true
```

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
