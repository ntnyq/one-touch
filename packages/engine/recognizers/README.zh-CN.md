<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/recognizers</h1>

<p align="center">使用预设手势或按需选择识别器。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/recognizers"><img src="https://img.shields.io/npm/v/@one-touch/recognizers.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/recognizers"><img src="https://img.shields.io/npm/dy/@one-touch/recognizers.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/recognizers">API 参考</a>
</p>

内置识别器通过 `meta.tags` 标记手势类别。可配置的识别器声明 `defaults`，并在安装时通过 `resolveOptions` 校验参数。例如，在 `createManager({ plugins: [createPinch({ minScale: 0.5, maxScale: 3 })], options: { pinch: { threshold: 0.1 } } })` 中，缩放阈值为 0.1，缩放范围仍为 0.5 到 3。

## 安装

```sh
pnpm add @one-touch/recognizers @one-touch/manager
```

通过 `createBasicGesture({ plugins: [counter] })` 追加局部插件后，预设会推导插件配置、事件回调和实例扩展。内置识别器的事件帧保留原生输入类型。

显式注册 `createTap()` 时，通过 `options.tap.doubleTap` 设置双击条件。内置预设保留顶层 `doubleTap`。两种入口均可调用 `updateOptions({ tap: { doubleTap: { distance: 16 } } })` 更新距离并保留原有间隔。

## 用法

设置 `touchAction: 'compute'` 后，DOM 绑定按已启用的识别器推导滚动和缩放策略。横向拖动可用 `only: ['pan']` 和 `pan: { axis: 'x' }` 保留纵向滚动和页面双指缩放。省略 `touchAction` 保留现有 CSS，显式 CSS 值优先。

```ts
import { createManager } from '@one-touch/manager'
import { createPan } from '@one-touch/recognizers'

export const gesture = createManager({
  plugins: [createPan({ axis: 'x', threshold: 8 })],
  onPan: event => console.log(event.movement.x),
})
```

使用 `createBasicGesture()` 加载预设手势。上例仅注册拖动识别器。卸载时调用 `gesture.destroy()`。

## 支持的手势

| 类别     | 识别器                                                                    |
| -------- | ------------------------------------------------------------------------- |
| 点击     | Tap (Single Tap, Double Tap), Multi Tap, Two Finger Tap, Multi Finger Tap |
| 按压     | Long Press, Multi Finger Long Press, Press Repeat                         |
| 移动     | Pan, Swipe, Edge Swipe, Multi Finger Swipe                                |
| 多点触控 | Multi Touch, Pinch, Rotate, Two Finger Pan, Multi Finger Pan, Transform   |
| 组合手势 | Double Tap Pan, Long Press Pan                                            |

从 `@one-touch/recognizers` 导入 `createMultiFingerTap`、`createMultiFingerLongPress` 和 `createMultiFingerPan`，在 `plugins` 中按需注册。三者默认识别双指，传入 `{ pointers: 3 }` 可识别三指点击、长按和拖动。默认在触点到齐 500 毫秒后触发一次 `onMultiFingerLongPress`，回调接收最新输入帧。

## 滑动与进阶手势

`swipe.direction` 可取 `left`、`right`、`up`、`down`，默认不限。`axis` 可取 `auto`（默认）、`x`、`y`。松手时按累计位移判断，横纵位移绝对值相等时选横轴。`maxAngle` 为偏离主轴的最大角度，取 0 到 45 度，默认 45 度。所有条件须同时满足。`minDuration` 默认 0 ms，不得超过 `maxDuration`，实际时长须大于零。

`twoFingerTap` 和 `multiFinger*` 支持 `maxPressInterval`，限制首指到末指按下的时间差。双指点击、多指点击、多指连续点击和多指滑动还支持 `maxReleaseInterval`，限制首指到末指抬起的时间差。两项均以毫秒为单位，包含边界，默认为 `Infinity`。

从 `@one-touch/recognizers` 按需导入 `createEdgePan`、`createFlick`、`createForcePress`、`createMultiFingerMultiTap`、`createPanHold`，通过 `plugins` 注册。默认预设保持 9 个插件。

| 工厂                        | 参数与事件                                                                                                                                                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `createFlick`               | 松手时 `releaseVelocity` 的模大于零且达到 `velocity`（默认 0.5 坐标单位/ms）时触发 `onFlick`，无最短距离要求。                                                                                                                       |
| `createEdgePan`             | 默认 `edge: 'left'`、`boundary: 0`、`inset: 24`、`threshold: 8`。从边缘带向内移动达到阈值且超过横向偏移后触发 `onEdgePanStart`、`onEdgePan`，随后触发 `onEdgePanEnd` 或 `onEdgePanCancel`。右侧和底部须提供实际边界。                |
| `createPanHold`             | 拖动达到 `threshold: 8` 后停留 `delay: 500` ms 触发一次 `onPanHold`。离开半径 `tolerance: 4` 后从新位置重新计时。                                                                                                                    |
| `createForcePress`          | 单指压力首次达到 `pressure: 0.75` 时触发 `onForcePress`。阈值大于 0 且不超过 1。缺少压力的输入不触发。                                                                                                                               |
| `createMultiFingerMultiTap` | 默认 `pointers: 2`、`count: 2`。每次点击最多 250 ms，每指容差 10，可配置 `maxDuration`、`tolerance`。相邻两次末指抬起间隔不超过 `interval: 300` ms，最终触点中心距离不超过 `distance: 24`。触发 `onMultiFingerMultiTap` 后重新计数。 |

前三项回调接收 `MotionEvent`，后两项接收 `GestureFrame`。

## 拖动、点击与滑动参数

- `pan.threshold` 默认按直线距离判断，默认值为 8。传入 `[x, y]` 时，按主轴分量的绝对值与对应阈值比较。横纵位移相等时选横轴。`doubleTapPan.threshold` 也支持这两种写法。
- `pan.axisAngle` 限制首次判定时偏离主轴的角度，范围为 0 到 45 度，默认 45 度。超过角度限制时退出本次识别。`activationDelay` 默认 0 ms，延迟结束后仍须有满足条件的移动才会激活。
- `pan.maxPointers` 默认为 1，须为正安全整数。允许多指时按首指计算中心与位移。触点超限或首指先于其他手指离开会取消已激活的拖动。
- `pan.resumeAfterMultiTouch` 默认为 `false`。开启后，触点从多个减少到一个时，若原拖动已中断，剩余手指从当前位置重新计算位移、速度、方向和激活延迟。下一次满足阈值的移动依次触发 `panStart` 和 `pan`。若 `maxPointers` 允许原主指继续拖动，则沿用原起点。取消后继续拖动还需设置顶层 `pointerCancel: 'contact'`。
- `pan.filterTaps` 默认关闭。开启后，移动距离须严格超过共享的 `tap.tolerance` 才开始拖动。未共享点击状态时使用 10。`pan.velocityWindow` 仅控制拖动松手速度的平滑时间，默认 60 ms，0 表示关闭平滑。两个时间参数均须为有限非负数。
- `tap.minDuration` 默认 0 ms，包含边界且不得超过 `maxDuration`。同样适用于 `multiTap`、`doubleTapPan` 的首次点击、`twoFingerTap`、`multiFingerTap` 和 `multiFingerMultiTap`。多指点击从首指按下计时到末指抬起，连续点击逐次判断。
- `swipe.velocityMode` 默认 `'average'`，按全程平均速度判断。设为 `'release'` 后按松手速度判断。方向仍按累计位移判断，事件保留两种速度。

## 长按缩放与多指变换

通过 `plugins` 注册以下识别器。两者均提供 `Start`、更新（无后缀）、`End` 和 `Cancel` 回调。取消时可恢复本次操作前的视图。

- `createLongPressZoom()` 默认单指按住 500 毫秒（`delay`），等待期间允许移动 10 个输入单位（`tolerance`）。激活时固定 `origin`，`scale` 从 1 开始。每向上拖动 100 个单位（`distancePerDoubling`）倍率翻倍，向下拖动相同距离倍率减半。`deltaScale` 为相邻两次倍率之比。抬指时应用最终倍率，增加触点会取消缩放。与拖动共用时可用竞争规则选择一个手势。
- `createMultiFingerTransform()` 默认等待 3 个触点（`pointers`，最少 2 个），`maxPressInterval` 默认不限。全部触点到齐时开始，以所有触点的中心计算平移，按最小二乘法拟合统一缩放和旋转。首次抬指时计入抬指位置并结束，换指或增加触点会取消。每次渲染都将 `matrix` 应用于开始时的视图。

```ts
import {
  createBasicGesture,
  createLongPressZoom,
  createMultiFingerTransform,
} from '@one-touch/recognizers'

const gesture = createBasicGesture({
  plugins: [createLongPressZoom(), createMultiFingerTransform()],
  onLongPressZoom: ({ origin, scale }) => console.log(origin, scale),
  onMultiFingerTransform: ({ matrix }) => console.log(matrix),
})
gesture.destroy()
```

滑动失败时，`trace` 的 `reason` 区分中断、时长、距离、速度、轴向、方向及角度限制。

## 单指轨迹识别

从 `one-touch/recognizers` 或 `@one-touch/recognizers` 按需注册。两个识别器均在松开时计入最后坐标，成功后触发一次事件。取消、换指、增加触点或去除连续重复点后超过 2048 个点会使本次识别失败。

- `createCircle()` 以外接矩形中心估算圆心，宽高之和的四分之一为半径。`minRadius` 默认 12 个输入单位。首尾距离上限 `maxGap` 和径向偏差上限 `maxDeviation` 分别为半径的 0.5 和 0.18 倍。相邻点圆心角最多 60°，净转角为一圈上下 45°，累计反向转角最多 15°。`onCircle` 返回 `circleCenter`、`radius` 和 `clockwise`（屏幕 Y 轴向下）。
- `createPathGesture({ template })` 接受 2 至 2048 个有序有限坐标点，模板总长须大于零。`minLength` 默认 24 个输入单位。模板和输入按弧长等距采样 33 个点，起点移到原点，总长缩放为 1。匹配保留朝向和绘制顺序，允许平移、等比缩放和变速。`onPathGesture` 返回原始长度 `pathLength` 和归一化均方根误差 `error`，误差上限 `maxError` 默认 0.06。

```ts
import { createManager } from 'one-touch/manager'
import { createCircle, createPathGesture } from 'one-touch/recognizers'

const gesture = createManager({
  plugins: [
    createCircle(),
    createPathGesture({
      template: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    }),
  ],
  onCircle: event => console.log(event.clockwise),
  onPathGesture: event => console.log(event.error),
})
```

## 插件依赖与事件订阅

`createTap()` 提供 `manager.extensions.tap.hasPendingTap()`，用于查询轻触是否仍在等待双击判定。`createLongPress()` 提供 `manager.extensions.longPress.isPending()`，用于查询长按计时器是否仍在等待触发。仅查询状态不会启动计时器，插件内部订阅与应用监听器均可触发按需计时。

`createMultiTap()` 可单独使用。与 `createLongPress()` 组合时，按 `[createLongPress(), createMultiTap()]` 注册。连击识别器会订阅 `longPress`，即使应用未提供 `onLongPress`，识别到长按也会清空连击计数。

## 插件注册顺序

默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

默认派发顺序为 `tap`、`longPress`、`pan`、`swipe`、`pinch`、`rotate`、`twoFingerPan`、`transform`、`multiTouch`。通过 `only` 选择其中一部分，传入 `[]` 跳过全部内置识别器。`plugins` 始终按声明顺序追加。重复名称、未知名称、非数组值和未选中识别器的阈值配置会抛错。`singleTap` 和 `doubleTap` 是 `tap` 的事件。要配置双击，请选择 `tap` 并传入顶层 `doubleTap`。

`createGesture`、`createBasicGesture` 和 `createDefaultPlugins` 将 `options.plugins` 排在选中的内置插件之后，按完整顺序校验。使用 `createManager` 可自行指定全部插件。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
