<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/miniprogram</h1>

<p align="center">处理小程序和小游戏的触摸事件。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/miniprogram"><img src="https://img.shields.io/npm/v/@one-touch/miniprogram.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/miniprogram"><img src="https://img.shields.io/npm/dy/@one-touch/miniprogram.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/miniprogram">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/miniprogram @one-touch/recognizers
```

## 用法

```ts
import { createTouchHandlers } from '@one-touch/miniprogram'
import { createBasicGesture } from '@one-touch/recognizers'

export function setupPage() {
  const gesture = createBasicGesture({
    onTap: frame => console.log(frame.center),
  })
  return {
    ...createTouchHandlers(gesture),
    onHide: gesture.cancel,
    onUnload: gesture.destroy,
  }
}
```

将 `touchstart`、`touchmove`、`touchend`、`touchcancel` 分别绑定到 `onTouchStart`、`onTouchMove`、`onTouchEnd`、`onTouchCancel`，转发原始事件。小游戏使用 `bindMiniGame` 监听全局输入，退出时调用返回的解绑函数。

对同一宿主和同一实例重复调用 `bindMiniGame` 会在添加监听器前抛错。重新绑定前请先解绑。多个实例可以共用同一宿主。

单指平移可设置 `data-axis-threshold="{{8}}"` 和 `data-handoff="{{true}}"`。启用后实现 `forwardHandoff({ id, handoff })`，按 `handoff.axis` 和 `handoff.delta` 消费剩余位移。使用 `data-direction`、`data-max-angle`、`data-min-distance`、`data-min-velocity`、`data-activation-delay`、`data-min-pointers` 或 `data-max-pointers` 时，实现 `reportDecision({ id, decision })` 接收激活、失败或取消通知。

原生 WXS 节点可用 `data-inertia="{{true}}"`、`data-snap-x="{{[0, 80, 160]}}"`、`data-snap-y` 和 `data-rebound="{{36}}"` 开启平移惯性、吸附和回弹。启用后需提供 `releaseTransform({ id, view })` 和 `settleTransform({ id, view })`。前者接收动画起点，后者提交停点。无需动画或手势取消时沿用 `commitTransform`。微信原生组件已封装这三个回调。

将同一节点的四个触摸阶段全部绑定到 `motion.pan`、`motion.pinch`、`motion.rotate` 或 `motion.swipe`，即可单独识别对应手势。也可以统一绑定 `motion.transform` 并通过 `data-gesture` 选择。切换手势时递增 `data-revision` 并同步已提交样式。平移支持 `data-axis="auto"`。设置 `data-emit-move="{{true}}"` 和 `data-move-interval="{{50}}"` 可每隔至少 50 ms 调用一次 `previewTransform`。通过 `data-move` 修改回调名。滑动仅在达到阈值时调用 `commitSwipe({ id, swipe })`，可用 `data-swipe-commit` 改名。

直接绑定 `transform.wxs` 时，使用 `data-drag-only="{{true}}"` 在第二指按下时取消拖动。使用 `data-axis="x"` 或 `data-axis="y"` 限制平移轴，使用 `data-rotatable="{{false}}"` 关闭旋转并保留缩放。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
