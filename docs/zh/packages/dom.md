# @one-touch/dom

在 [Vue](vue.md) 和 [React](react.md) 组件中通过 `useGesture` 管理会话。浏览器使用元素引用，小程序使用 `handlers`，组件卸载时自动清理。

将[手势管理器](../guide/composition.md)传给 `bindGesture`，让多个识别器共享一次绑定。解绑时丢弃互斥组的待发事件，保留订阅供下次绑定使用。

使用 `pnpm add one-touch` 安装发布包。

`bindGesture(target, gesture, options?)` 在元素挂载后绑定事件，返回可重复调用的解绑函数。支持指针事件的元素只监听 Pointer Events，其他元素使用 Touch Events。可以在服务端导入模块。

注册失败时，绑定会移除监听器并恢复滚动策略。解绑时立即停用回调，依次尝试移除所有监听器、释放指针捕获、恢复样式和重置会话，再抛出第一个异常。手动管理的会话请在 `finally` 中销毁。

指针坐标、压力或触控笔轴数据无效时，忽略按下和移动，抬起时取消会话。滚轮和悬停监听器会丢弃无效样本。位移缺失或包含非有限数时，`consumeScroll` 返回 `{ x: 0, y: 0 }`，跳过布局读取和滚动位置写入。

## 导出

以下成员可从 `@one-touch/dom` 或 `one-touch/dom` 导入。

- **函数** `bindGesture`、`bindWheel`、`bindTrackpad`、`bindHover`、`consumeScroll`
- **类型** `BindGestureOptions`、`GestureTarget`、`HoverSample`、`TrackpadSample`、`WheelSample`、`WheelOptions`

`GestureTarget` 描述目标元素接口。通过 `BindGestureOptions.touchAction` 设置浏览器滚动策略。

## 示例

```ts
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mount(surface: HTMLElement) {
  const gesture = createGesture({
    onTransform: event => console.log(event.matrix),
  })
  const unbind = bindGesture(surface, gesture, { touchAction: 'none' })
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

## 滚动与清理

- 省略 `touchAction` 时保留页面 CSS。横向拖动区可用 `pan-y` 保留纵向滚动。仅在需要接管平移和缩放的区域使用 `none`。绑定器不调用 `preventDefault()`。
- 按下时尝试捕获指针，忽略悬停和鼠标非主键按下。抬起只移除对应指针。活动指针失去捕获或收到取消事件时，整个会话取消。抬起后收到的捕获丢失事件会被忽略。
- 解绑移除监听、释放捕获、恢复设置前的行内样式，并调用 `reset()` 清理会话和定时器。实例可再次绑定。永久卸载时再调用 `destroy()`。

在仓库根目录执行 `pnpm run example:h5`，打开 Vite 输出的地址，路径为 `/examples/h5/`。在真机上分别测试区域内外的滚动、双指缩放、移出边界后抬指，以及按住时卸载。

通过绑定实例的 `onInput` 录制轨迹，比较指针与触摸输入。解绑元素前停止录制。 详见[录制、回放与调试](devtools.md)。

## 滚轮与悬停

`bindWheel(target, listener, options?)` 保留 `WheelSample` 的原始增量和 `deltaMode`（0 像素、1 行、2 页），浏览器继续处理默认滚动。`bindHover(target, listener)` 传入进入状态和 `HoverSample`，忽略触摸指针，缺少 Pointer Events 时监听鼠标进入和离开。两种监听独立于触摸会话，卸载时分别解绑。

```ts
import { bindHover, bindWheel } from 'one-touch/dom'

export function mountDesktop(surface: HTMLElement) {
  const offWheel = bindWheel(surface, e => console.log(e.deltaMode, e.deltaY))
  const offHover = bindHover(surface, (isInside, e) =>
    console.log(isInside, e.clientX),
  )
  return () => {
    offWheel()
    offHover()
  }
}
```

## 静止触点

调用 `bindGesture` 前，向手势工厂传入 `mapPoint`。Pointer Events 适配器保存静止手指的视口坐标，移动另一根手指时可避免重复转换。首次按下前测量区域位置，在会话结束前保持映射参数稳定。

[平台兼容矩阵](../develop/compatibility.md)

## 接入与升级

服务端渲染时可在模块顶层导入，挂载后再调用 `bindGesture`。替换元素前先解绑，恢复原元素的滚动策略。

[发布检查与兼容性](../develop/release.md)

## 触控笔与触控板

在 `onInput` 中读取 `TouchPoint.pressure` 和可选的 `TouchPoint.pen`。触控笔的 `tiltX`、`tiltY`、`twist` 以度为单位，`tangentialPressure` 范围为 −1 到 1。DOM 适配器将缺失的笔轴读数设为 0。坐标映射、录制与回放保留这些字段。

从 `one-touch/dom` 导入 `bindTrackpad(target, listener, options?)`。回调接收 `TrackpadSample` 和原始 `WheelSample`。滚动时 `deltaX`、`deltaY` 以 CSS 像素为单位（行按 16、页按 800 换算），`scale` 为 1。触控板捏合或鼠标滚轮产生的 Ctrl + wheel 都按 `clientX`、`clientY` 为中心缩放，平移量为 0。将当前倍率乘以 `scale`。卸载时调用返回的解绑函数。

从 `one-touch/dom` 或 `@one-touch/dom` 导入 `consumeScroll`。在滚动容器的候选项中使用 `accepts: (_, delta) => consumeScroll(element, delta, 'y')`。函数按手指主轴同步修改滚动位置，返回已消费的手指位移（CSS 像素）。省略轴时选择主轴，指定 `'x'` 或 `'y'` 时移交其他方向。滚动中忽略次轴抖动，到边界后将余量交给下一项。适用于滚动偏移非负、关闭平滑滚动的容器。手动协调时设 `touchAction: 'none'`，避免在回调中重复滚动。要让浏览器处理整个纵轴，按下前设 `pan-y` 并在路由的 `native` 回调中保留纵轴。

横纵位移相等时 `consumeScroll` 选择横轴。每个元素按轴累计小数像素，到达几何边界时才移交余量。将路由提供的原始位移对象直接传给各层容器。每次按下独立累计，父容器中途接管时也从当前滚动位置开始。静止帧保留余量，外部滚动后以新位置为准。独立调用时，每次按下先传一次零向量。

## 共享元素与指针捕获

对同一元素和同一实例重复调用 `bindGesture` 会在修改监听器或样式前抛错。重新绑定前请先解绑。多个实例可以绑定同一元素。

横向侧滑列表在按下前设置 `pan-y pinch-zoom`，同时检查祖先元素的策略。同一元素以最后一次显式绑定为准，解绑后依次恢复仍有效的策略和最初的内联值。省略选项不参与覆盖，解绑保留外部代码的样式修改。无效的指针抬起样本会取消当前手势。事件分发结束或抛错时，仅保留会话中仍活动的指针捕获。

基础会话在映射抬起或取消事件的坐标时抛错，`bindGesture` 会静默清空旧触点并重新抛出原异常。若会话已接收部分抬指帧，随后 `onInput` 抛错，剩余触点仍保持活动状态。

## 滚轮与鼠标输入

`bindWheel` 和 `bindTrackpad` 的第三个参数为 `WheelOptions`，默认使用被动监听。已有回调若需阻止滚动，升级时传入 `{ passive: false }`，并且仅在 `event.cancelable === true` 时调用 `event.preventDefault?.()`。

鼠标拖动期间，元素或窗口失焦、打开上下文菜单，或移动事件的 `buttons` 明确显示主键已松开时，绑定器取消会话并释放捕获。缺少 `buttons` 时跳过按键判断，触控笔和触摸输入也跳过该判断。
