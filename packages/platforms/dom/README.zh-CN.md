<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/dom</h1>

<p align="center">将手势绑定到 DOM 元素并控制原生滚动。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/dom"><img src="https://img.shields.io/npm/v/@one-touch/dom.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/dom"><img src="https://img.shields.io/npm/dy/@one-touch/dom.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/dom">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/dom @one-touch/recognizers
```

## 用法

设置 `touchAction: 'compute'` 后，DOM 绑定按已启用的识别器推导滚动和缩放策略。横向拖动可用 `only: ['pan']` 和 `pan: { axis: 'x' }` 保留纵向滚动和页面双指缩放。省略 `touchAction` 保留现有 CSS，显式 CSS 值优先。

调用 `mount(element)` 显示水平拖动距离，保留浏览器原生纵向滚动。卸载时调用返回的清理函数。

```ts
import { bindGesture } from '@one-touch/dom'
import { createBasicGesture } from '@one-touch/recognizers'

export function mount(surface: HTMLElement) {
  const gesture = createBasicGesture({
    pan: { axis: 'x' },
    onPan: ({ movement }) => {
      surface.textContent = `Δx = ${movement.x}px`
    },
  })
  const unbind = bindGesture(surface, gesture, { touchAction: 'pan-y' })
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

## API

| 函数                        | 用途                             |
| --------------------------- | -------------------------------- |
| `bindGesture`               | 转发指针或触摸输入               |
| `bindWheel`、`bindTrackpad` | 处理滚轮输入或归一化的滚动和缩放 |
| `bindKeyboard`              | 键盘操作                         |
| `bindHover`                 | 跟踪指针悬停                     |
| `consumeScroll`             | 在可滚动范围内应用拖动位移       |

对同一元素和同一实例重复调用 `bindGesture` 会在修改监听器或样式前抛错。重新绑定前请先解绑。多个实例可以绑定同一元素。

## 浏览器输入策略

`pointerTypes` 按按下时的设备类型过滤，例如 `['touch', 'pen']`。省略时接受所有设备，空数组禁用触点输入。Touch Events 回退按 `touch` 处理。`preventClick: true` 需要注册了 `pan` 的管理器，在 `panEnd` 后捕获并拦截下一次指针点击。新按下会清除拦截标记，键盘点击保留。`preventContextMenu: true` 阻止目标上的默认菜单。两项默认关闭。传入 `signal` 后，调用 `AbortController.abort()` 会解绑；已中止的信号跳过绑定。

## 输入过滤与移出取消

在 `createGesture` 或 `createSession` 上设置 `pointerCancel: 'contact'`，可在 `pointercancel`、`lostpointercapture` 或 `touchcancel` 时保留其余活动触点。窗口失焦和 `cancelOnLeave` 仍取消整个会话。

`buttons` 是允许的鼠标按键位掩码，范围为 0 到 31。主键为 1（默认），次键为 2，中键为 4，后退和前进键分别为 8 和 16。设为 3 可接受主键或次键，0 禁用鼠标。使用次键拖动时，设置 `preventContextMenu: true` 避免浏览器菜单中断拖动。移动时允许的按键全部松开会取消会话。

触控笔按下后，若移动事件的 `buttons` 从非零变为零，或 `pointerout` 上报 `buttons: 0` 且没有 `relatedTarget`，绑定器按 `pointerCancel` 策略取消输入。跨元素移动或移动时始终上报零按键不会触发这项判断。没有宿主窗口时，绑定器直接在目标上监听 `pointerout`。

按下子元素时，绑定元素保留子元素的原生点击和指针捕获。绑定器在窗口的捕获阶段跟踪活动指针，即使子元素阻止冒泡也能处理松开事件。未捕获的指针即将进入 iframe 时，绑定器会请求指针捕获。若捕获失败，则取消会话。窗口失焦、触发 `pagehide` 或 `visibilitychange` 表明文档已隐藏时，绑定器会取消当前的鼠标、触控笔和触摸会话。页面恢复后绑定仍然有效。

同一元素上的多个绑定共享同一指针的捕获，最后一个绑定停止跟踪该指针时才释放捕获。恢复原有行内 `touch-action` 时保留 `!important`，解绑也会保留外部代码对优先级的修改。

`ignore` 接受 CSS 选择器（例如 `'button, input'`）或接收原始事件的判断函数。仅在按下时检查。选择器匹配事件路径中绑定元素以内的后代，包括开放式 Shadow DOM 中的元素。后代匹配选择器或判断函数返回 `true` 时，忽略该触点及其后续的移动、抬起和取消。`cancelOnLeave` 默认关闭。开启后，移动或抬起时任一参与触点超出目标的 `getBoundingClientRect()` 会取消整个会话，包括待触发的长按。边界上的点仍有效，检查使用坐标映射前的浏览器坐标。

## 拖动自动滚动

用 `createAutoScroll({ container })` 指定滚动容器。拖动期间将视口坐标传入 `update({ x, y })`。

`createAutoScroll` 默认同时处理两轴，设置 `axis` 为 `'x'` 或 `'y'` 可限制方向。`threshold` 默认 60 CSS 像素，最多占可见长度的一半。`maxSpeed` 默认每秒 800 CSS 像素，设为 0 时停止滚动。`acceleration` 是速度曲线指数，默认 2。指针停在边缘仍可滚动。

使用同步滚动、偏移非负的容器。按从近到远的顺序传入 `parents`，内层到达边界后逐轴移交剩余位移。`onScroll({ x, y })` 接收各层实际滚动量之和。在回调中调用排序预设或拖放控制器的 `refresh()`。拖动结束和取消时调用 `stop()`，卸载时调用 `destroy()`。

## 键盘操作

从 `one-touch/dom` 导入 `bindKeyboard(target, handle)`，为可聚焦控件提供拖动的键盘替代操作。回调接收 `key` 和 `repeat`，返回 `true` 时阻止默认行为。卸载时调用返回的解绑函数。

保留 Tab、带修饰键的快捷键、输入法组合输入、表单编辑、子元素和已处理的事件。为控件提供可访问名称、操作说明和可见焦点。使用原生按钮处理激活，通过 `role="status"` 播报操作结果。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
