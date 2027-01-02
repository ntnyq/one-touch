# @one-touch/dom

在 [Vue](vue.md) 和 [React](react.md) 组件中通过 `useGesture` 管理会话。浏览器使用元素引用，小程序使用 `handlers`，组件卸载时自动清理。

将[手势管理器](../guide/composition.md)传给 `bindGesture`，让多个识别器共享一次绑定。解绑时丢弃互斥组的待发事件，保留订阅供下次绑定使用。

使用 `pnpm add one-touch` 安装发布包。

`bindGesture(target, gesture, options?)` 在元素挂载后绑定事件，返回可重复调用的解绑函数。支持指针事件的元素只监听 Pointer Events，其他元素使用 Touch Events。可以在服务端导入模块。

注册失败时，绑定会移除监听器并恢复滚动策略。解绑时立即停用回调，依次尝试移除所有监听器、释放指针捕获、恢复样式和重置会话，再抛出第一个异常。手动管理的会话请在 `finally` 中销毁。

指针坐标、压力或触控笔轴数据无效时，忽略按下和移动，抬起时取消会话。滚轮和悬停监听器会丢弃无效样本。位移缺失或包含非有限数时，`consumeScroll` 返回 `{ x: 0, y: 0 }`，跳过布局读取和滚动位置写入。

## 导出

以下成员可从 `@one-touch/dom` 或 `one-touch/dom` 导入。

- **函数** [`bindGesture`](../api/dom.md#bind-gesture)、[`bindWheel`](../api/dom.md#bind-wheel)、[`bindTrackpad`](../api/dom.md#bind-trackpad)、[`bindHover`](../api/dom.md#bind-hover)、[`bindKeyboard`](../api/dom.md#bind-keyboard)、[`consumeScroll`](../api/dom.md#consume-scroll)、[`createAutoScroll`](../api/dom.md#create-auto-scroll)
- **类型** [`BindGestureOptions`](../api/dom-types.md#bind-gesture-options)、[`GestureTarget`](../api/dom-types.md#gesture-target)、[`HoverSample`](../api/dom-types.md#hover-sample)、[`TrackpadSample`](../api/dom-types.md#trackpad-sample)、[`WheelSample`](../api/dom-types.md#wheel-sample)、[`WheelOptions`](../api/dom-types.md#wheel-options)、[`AutoScrollOptions`](../api/dom-types.md#auto-scroll-options)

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
- 直接按下绑定元素时尝试捕获指针，忽略悬停和鼠标非主键按下。抬起只移除对应指针。默认情况下，活动指针失去捕获或收到取消事件时，整个会话取消。抬起后收到的捕获丢失事件会被忽略。
- 解绑移除监听、释放捕获、恢复设置前的行内样式，并调用 `reset()` 清理会话和定时器。实例可再次绑定。永久卸载时再调用 `destroy()`。

在仓库根目录执行 `pnpm run example:h5`，打开 Vite 输出的地址，路径为 `/examples/h5/`。在真机上分别测试区域内外的滚动、双指缩放、移出边界后抬指，以及按住时卸载。

通过绑定实例的 `onInput` 录制轨迹，比较指针与触摸输入。解绑元素前停止录制。 详见[录制、回放与调试](devtools.md)。

## 自动推导浏览器策略 {#compute}

设置 `touchAction: 'compute'` 后，DOM 绑定按已启用的识别器推导滚动和缩放策略。横向拖动可用 `only: ['pan']` 和 `pan: { axis: 'x' }` 保留纵向滚动和页面双指缩放。省略 `touchAction` 保留现有 CSS，显式 CSS 值优先。

```ts
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mount(surface: HTMLElement) {
  const gesture = createGesture({ only: ['pan'], pan: { axis: 'x' } })
  const unbind = bindGesture(surface, gesture, { touchAction: 'compute' })
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

| 启用的识别器                                 | 写入的 CSS         |
| -------------------------------------------- | ------------------ |
| 无限制，如仅有长按或触点观察                 | `auto`             |
| 仅有 `tap`，保留双击识别                     | `manipulation`     |
| 单指横向拖动或左右滑动                       | `pan-y pinch-zoom` |
| 单指纵向拖动或上下滑动                       | `pan-x pinch-zoom` |
| 单指任意方向拖动，或横纵两轴均有识别器       | `pinch-zoom`       |
| 捏合、旋转、双指平移、复合变换或完整默认预设 | `none`             |

`pan.maxPointers > 1` 还会接管双指缩放。将 `transform` 的 `minPointers` 和 `maxPointers` 都设为 1 时保留页面双指缩放。`swipe.axis` 为 `auto` 时按 `direction` 选择轴。浏览器在接触开始时确定策略，祖先元素的 CSS 也会限制允许的操作。管理器在按下前合并所有启用插件的 [blockNative](../api/plugin-context.md#plugin-hooks) 声明，跳过已禁用的插件。依赖首帧的 `enabled` 和 `apply` 谓词在输入时执行，推导时按插件可能参与处理。回调数量不影响结果。

`enable`、`disable`、`updateOptions` 和框架配置更新会刷新策略，下一次接触生效。暂停管理器时自动策略为 `auto`。同一元素上的自动绑定合并限制，最近一次仍有效的显式绑定优先。解绑或中止时恢复其余策略或原始内联值及优先级，保留外部修改。

轮播若要关闭页面缩放，可显式指定 `pan-y`。侧滑列表通常需要保留缩放。只在交互区域限制页面缩放。`createSession` 和嵌套路由缺少插件观察接口，使用 `compute` 会抛出 `TypeError`，请指定 CSS 值或省略该选项。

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

鼠标拖动期间，元素失焦、打开上下文菜单，或移动事件的 `buttons` 明确显示主键已松开时，绑定器取消会话并释放捕获。缺少 `buttons` 时跳过按键判断。触摸输入忽略按键状态。

触控笔按下后，若移动事件的 `buttons` 从非零变为零，或 `pointerout` 上报 `buttons: 0` 且没有 `relatedTarget`，绑定器按 `pointerCancel` 策略取消输入。跨元素移动或移动时始终上报零按键不会触发这项判断。没有宿主窗口时，绑定器直接在目标上监听 `pointerout`。

## 浏览器输入策略

在 `createGesture` 或 `createSession` 上设置 `pointerCancel: 'contact'`，可在 `pointercancel`、`lostpointercapture` 或 `touchcancel` 时保留其余活动触点。窗口失焦和 `cancelOnLeave` 仍取消整个会话。

`pointerTypes` 按按下时的设备类型过滤，例如 `['touch', 'pen']`。省略时接受所有设备，空数组禁用触点输入。Touch Events 回退按 `touch` 处理。`preventClick: true` 需要注册了 `pan` 的管理器，在 `panEnd` 后捕获并拦截下一次指针点击。新按下会清除拦截标记，键盘点击保留。`preventContextMenu: true` 阻止目标上的默认菜单。两项默认关闭。传入 `signal` 后，调用 `AbortController.abort()` 会解绑；已中止的信号跳过绑定。

## 输入过滤与移出取消

`buttons` 是允许的鼠标按键位掩码，范围为 0 到 31。主键为 1（默认），次键为 2，中键为 4，后退和前进键分别为 8 和 16。设为 3 可接受主键或次键，0 禁用鼠标。使用次键拖动时，设置 `preventContextMenu: true` 避免浏览器菜单中断拖动。移动时允许的按键全部松开会取消会话。

按下子元素时，绑定元素保留子元素的原生点击和指针捕获。绑定器在窗口的捕获阶段跟踪活动指针，即使子元素阻止冒泡也能处理松开事件。未捕获的指针即将进入 iframe 时，绑定器会请求指针捕获。若捕获失败，则取消会话。窗口失焦、触发 `pagehide` 或 `visibilitychange` 表明文档已隐藏时，绑定器会取消当前的鼠标、触控笔和触摸会话。页面恢复后绑定仍然有效。

同一元素上的多个绑定共享同一指针的捕获，最后一个绑定停止跟踪该指针时才释放捕获。恢复原有行内 `touch-action` 时保留 `!important`，解绑也会保留外部代码对优先级的修改。

`ignore` 接受 CSS 选择器（例如 `'button, input'`）或接收原始事件的判断函数。仅在按下时检查。选择器匹配事件路径中绑定元素以内的后代，包括开放式 Shadow DOM 中的元素。后代匹配选择器或判断函数返回 `true` 时，忽略该触点及其后续的移动、抬起和取消。`cancelOnLeave` 默认关闭。开启后，移动或抬起时任一参与触点超出目标的 `getBoundingClientRect()` 会取消整个会话，包括待触发的长按。边界上的点仍有效，检查使用坐标映射前的浏览器坐标。

将滚动容器传入 `createAutoScroll({ container })`。拖动时调用 `update({ x, y })` 传入视口坐标，松手或取消时调用 `stop()`，卸载时调用 `destroy()`。

`createAutoScroll` 默认同时处理两轴，设置 `axis` 为 `'x'` 或 `'y'` 可限制方向。`threshold` 默认 60 CSS 像素，最多占可见长度的一半。`maxSpeed` 默认每秒 800 CSS 像素，设为 0 时停止滚动。`acceleration` 是速度曲线指数，默认 2。指针停在边缘仍可滚动。

使用同步滚动、偏移非负的容器。按从近到远的顺序传入 `parents`，内层到达边界后逐轴移交剩余位移。`onScroll({ x, y })` 接收各层实际滚动量之和。在回调中调用排序预设或拖放控制器的 `refresh()`。拖动结束和取消时调用 `stop()`，卸载时调用 `destroy()`。

## 键盘操作

键盘拖动、排序、调整尺寸、焦点导航和状态播报见 [one-touch/accessibility](./accessibility.md)。

从 `one-touch/dom` 导入 `bindKeyboard(target, handle)`，为可聚焦控件提供拖动的键盘替代操作。回调接收 `key` 和 `repeat`，返回 `true` 时阻止默认行为。卸载时调用返回的解绑函数。

保留 Tab、带修饰键的快捷键、输入法组合输入、表单编辑、子元素和已处理的事件。为控件提供可访问名称、操作说明和可见焦点。使用原生按钮处理激活，通过 `role="status"` 播报操作结果。
