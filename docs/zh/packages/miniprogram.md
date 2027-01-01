# @one-touch/miniprogram

[`@one-touch/wechat`](./wechat.md) · 微信原生手势组件、Behavior 和 WXS 变换。

使用 `pnpm add @one-touch/miniprogram` 安装独立包并导入 `createTouchHandlers`。已安装 `one-touch` 时，可直接从 `one-touch/miniprogram` 导入该函数。

每个组件创建一个[手势管理器](../guide/composition.md)，传给 `createTouchHandlers(manager)`。转发 `touchcancel` 可丢弃待发事件并停止长按计时。

`createTouchHandlers(gesture)` 返回四个可独立绑定的函数。每个组件实例创建一次处理器。传入含毫秒时间戳 `timeStamp`、`touches` 和 `changedTouches` 的原始事件。触点使用 `identifier`、`clientX`、`clientY` 和可选的 `force`。处理器保留 `rawEvent`，返回当前帧，忽略输入时返回 `undefined`。

| 组件事件    | 处理器        | 阶段   |
| ----------- | ------------- | ------ |
| touchstart  | onTouchStart  | start  |
| touchmove   | onTouchMove   | move   |
| touchend    | onTouchEnd    | end    |
| touchcancel | onTouchCancel | cancel |

平台控制滚动和传播。微信默认使用 `bindtouchmove`，需要阻止冒泡时可在交互区域使用 `catchtouchmove`。页面隐藏时调用 `cancel()`，卸载时调用 `destroy()`。真机验证时，在可滚动列表中测试双指操作、切后台、长按期间卸载和重新进入页面。

## 导出

- **函数** [`bindMiniGame`](../api/miniprogram.md#bind-mini-game)、[`createTouchHandlers`](../api/miniprogram.md#create-touch-handlers)
- **类型** [`MiniGameTarget`](../api/miniprogram.md#mini-game-target)

## 微信原生

将页面脚本与 WXML 放在同一目录。使用支持 npm 子路径的构建工具打包脚本。

<<< ../../../examples/wechat/index.wxml{html}

<<< ../../../examples/wechat/index.ts

## Taro React

Taro 的 View 使用通用事件类型。先检查触点列表，再转发事件。[React Hook](react.md) 在重新渲染时保留处理器，卸载时销毁会话。

<<< ../../../examples/taro-react/src/Surface.tsx

## Taro Vue / uni-app Vue 3

两个框架使用同一个 [Vue 组合式函数](vue.md)。模板分别绑定四个事件。

页面隐藏时，Taro 通过 `useDidHide` 取消会话，uni-app 通过 `onHide` 取消会话。[宿主编译与模拟器验收](../develop/compatibility.md)

### Taro Vue

<<< ../../../examples/taro-vue/src/Surface.vue

### uni-app Vue 3

<<< ../../../examples/uni-app/src/Surface.vue

创建会话时传入 `recorder.onInput`。最后一指抬起后保存 JSON，在 Vitest 中复现真机手势。 详见[录制、回放与调试](devtools.md)。

## 页面事件与小游戏

对同一宿主和同一实例重复调用 `bindMiniGame` 会在添加监听器前抛错。重新绑定前请先解绑。多个实例可以共用同一宿主。

支付宝、抖音和 Mpx 页面可通过 `createTouchHandlers` 转发相同字段的触摸事件。微信小游戏使用 `bindMiniGame(target, gesture)`，宿主 `MiniGameTarget<T>` 需提供成对的 `onTouch*` 和 `offTouch*` 方法。返回的解绑函数只移除本次注册的监听器，并调用一次 `gesture.cancel()`。释放场景时调用 `gesture.destroy()`。

[平台兼容矩阵](../develop/compatibility.md)

## 接入与升级

`@one-touch/miniprogram` 与 `one-touch/miniprogram` 均导出 `createTouchHandlers`、`bindMiniGame` 和类型 `MiniGameTarget`。下例同时使用 `one-touch` 创建会话。

```ts
import { bindMiniGame } from '@one-touch/miniprogram'
import type { MiniGameTarget } from '@one-touch/miniprogram'
import { createGesture } from 'one-touch'

export function mount(host: MiniGameTarget) {
  const gesture = createGesture({ onTap: frame => console.log(frame.center) })
  const unbind = bindMiniGame(host, gesture)
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

[发布检查与兼容性](../develop/release.md)

## 微信 WXS {#wxs}

单指平移可设置 `data-axis-threshold="{{8}}"` 和 `data-handoff="{{true}}"`。启用后实现 `forwardHandoff({ id, handoff })`，按 `handoff.axis` 和 `handoff.delta` 消费剩余位移。使用 `data-direction`、`data-max-angle`、`data-min-distance`、`data-min-velocity`、`data-activation-delay`、`data-min-pointers` 或 `data-max-pointers` 时，实现 `reportDecision({ id, decision })` 接收激活、失败或取消通知。

原生 WXS 节点可用 `data-inertia="{{true}}"`、`data-snap-x="{{[0, 80, 160]}}"`、`data-snap-y` 和 `data-rebound="{{36}}"` 开启平移惯性、吸附和回弹。启用后需提供 `releaseTransform({ id, view })` 和 `settleTransform({ id, view })`。前者接收动画起点，后者提交停点。无需动画或手势取消时沿用 `commitTransform`。微信原生组件已封装这三个回调。

将同一节点的四个触摸阶段全部绑定到 `motion.pan`、`motion.pinch`、`motion.rotate` 或 `motion.swipe`，即可单独识别对应手势。也可以统一绑定 `motion.transform` 并通过 `data-gesture` 选择。切换手势时递增 `data-revision` 并同步已提交样式。平移支持 `data-axis="auto"`。设置 `data-emit-move="{{true}}"` 和 `data-move-interval="{{50}}"` 可每隔至少 50 ms 调用一次 `previewTransform`。通过 `data-move` 修改回调名。滑动仅在达到阈值时调用 `commitSwipe({ id, swipe })`，可用 `data-swipe-commit` 改名。

直接绑定 `transform.wxs` 时，使用 `data-drag-only="{{true}}"` 在第二指按下时取消拖动。使用 `data-axis="x"` 或 `data-axis="y"` 限制平移轴，使用 `data-rotatable="{{false}}"` 关闭旋转并保留缩放。

从已安装的 `@one-touch/miniprogram` 包根目录复制 `transform.wxs` 到页面目录。通过 `<wxs module="motion" src="./transform.wxs" />` 引入，将开始、移动、结束和取消事件都绑定到 `motion.transform`。使用 `data-x`、`data-y`、`data-scale` 和 `data-rotation` 初始化各节点。单指平移，双指按中心位移平移并绕元素中心缩放和旋转。结束时调用页面的 `commitTransform`（可用 `data-commit` 改名），提交 `id, x, y, scale, rotation, cancelled`，单位为像素、倍率和度。取消或第三指按下恢复初始位置。隐藏时通过 `wx:if` 移除节点，重建时传入已提交值。完整绑定见 `examples/wechat/render.wxml`。

每个 WXS 节点设置独立的 `data-id`。将数值型 `data-origin-x`、`data-origin-y` 设为变换前元素中心的视口坐标（像素），可保持双指缩放焦点。用 `data-min-x`、`data-max-x`、`data-min-y`、`data-max-y` 约束平移，用正数 `data-min-scale`、`data-max-scale` 约束缩放。外部重设时同步更新样式和数据属性，并递增 `data-revision`。下一次事件会丢弃旧会话。正常抬指时计入 `changedTouches` 的最终坐标。

多张图片分别绑定事件，根据回调中的 `id` 只更新对应图片。中心坐标使用变换前的视口坐标。

```xml
<wxs module="motion" src="./transform.wxs" />
<view wx:for="{{photos}}" wx:key="id" data-id="{{item.id}}"
  data-x="{{item.x}}" data-y="{{item.y}}" data-scale="{{item.scale}}"
  data-rotation="{{item.rotation}}" data-revision="{{item.revision}}"
  data-origin-x="{{item.cx}}" data-origin-y="{{item.cy}}"
  style="transform:translate({{item.x}}px,{{item.y}}px) rotate({{item.rotation}}deg) scale({{item.scale}})"
  bindtouchstart="{{motion.transform}}" catchtouchmove="{{motion.transform}}"
  bindtouchend="{{motion.transform}}" bindtouchcancel="{{motion.transform}}">
  <image src="{{item.src}}" />
</view>
```

## 抬指坐标与变换结果

TypeScript、原生 UTS 和 WXS 在移除触点前计算最终坐标。双指横坐标从 0、10 直接变为 0、30 后抬起时，中心右移 10 px，缩放为 3 倍。前后任一帧的双指间距小于 0.000001 个输入单位时，该步只累计平移。对比原始数值时关闭 WXS 边界和焦点修正。WXS 提交受约束的视图，UTS 返回累计运动量，TypeScript 还提供矩阵。单指场景对比 UTS 结束事件的位移与 TypeScript 的累计位移。

## uni-app x UTS {#uts}

uni-app x 从 `@one-touch/miniprogram` 包根目录复制 `native.uts`，在本地导入 `NativeGesture` 和 `NativeOptions`。构造函数第二个参数可传入 `new NativeOptions()`。默认值为 `tapDuration` 250 ms、`holdDelay` 500 ms、`panThreshold` 8 px、`swipeDistance` 30 px、`swipeDuration` 500 ms、`swipeVelocity` 0.3 px/ms。各项使用非负有限数值。向 `feed(phase, event)` 传入两组触点，隐藏时调用 `cancel()`，卸载时调用 `destroy()`。

## 中断处理

`normalizeTouch` 要求时间戳、坐标、ID 和提供的压力值均为有限数。每个列表的长度须为非负安全整数，列表内的 ID 须唯一。事件、列表或触点缺失也会导致校验失败。无效的 `start` 和 `move` 会生成空输入，会话忽略该输入并保留上一帧。无效的 `end` 和 `cancel` 会生成空取消帧，沿用上一中心，管理器清理待确认的识别任务。`rawEvent` 保留宿主事件。插件或回调抛错时，管理器清理会话并重新抛出原异常。

转发全部四类事件。页面隐藏时调用 `cancel()`，卸载时销毁实例。小游戏解绑会移除监听并调用 `cancel()`，移除抛错时也执行取消。DOM 解绑执行静默重置。
