# 快速开始

在 [Playground](playground.md) 体验图片预览、轮播、底部抽屉和滑动删除。支持触摸、鼠标拖动和按钮操作。

在 [Vue](../packages/vue.md) 和 [React](../packages/react.md) 组件中通过 `useGesture` 管理会话。浏览器使用元素引用，小程序使用 `handlers`，组件卸载时自动清理。

H5 使用 [bindGesture](../packages/dom.md) 绑定元素。微信原生、Taro React、Taro Vue 和 uni-app Vue 3 使用 [createTouchHandlers](../packages/miniprogram.md) 转发组件事件。每个区域只绑定一次。

```sh
pnpm add one-touch
```

每个交互区域使用一个独立会话。示例在抬指时输出位置 (20, 40) 和持续时间 80 ms。

```ts
import { createGesture, normalizeTouch } from 'one-touch'

const gesture = createGesture({
  onTap(frame) {
    console.log(frame.center, frame.duration)
  },
  onPan({ delta }) {
    console.log(delta.x, delta.y)
  },
})

const point = { identifier: 1, clientX: 20, clientY: 40 }
gesture.feed(
  normalizeTouch('start', {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  }),
)
gesture.feed(
  normalizeTouch('end', {
    timeStamp: 80,
    touches: [],
    changedTouches: [point],
  }),
)
gesture.destroy()
```

将同一区域的 touchstart、touchmove、touchend 和 touchcancel 分别映射为 start、move、end 和 cancel，再传给 normalizeTouch。事件之间复用会话，中断时调用 cancel()，组件卸载时调用 destroy()。

需要区分单击与双击时，请在判定窗口内保留实例。计时和输入要求见 [API 参考](api.md)。

图片预览和画布编辑可参考[连续变换](../packages/one-touch.md)与[双指手势](../packages/recognizers.md)示例。

需要区分拖动、滑动或长按时，参见[手势组合与自定义识别器](composition.md)。

## 按需注册侧滑列表的识别器

`createGesture` 默认安装内置识别器。按需打包时用 `createManager` 显式注册工厂，运行时 `disable()` 仍会保留代码。若抬手前有 9 px 的移动帧，默认 Pan 达到 8 px 阈值，即使只订阅 Tap 也会抑制点击。仅注册 Tap 时容差为 10 px。若位移仅在抬手时上报，两种配置都会触发 Tap。

侧滑超过 88 px 操作区的一半时，松手后展开。取消时恢复上次位置，删除操作由用户点击按钮确认。

```ts
import { bindGesture } from 'one-touch/dom'
import { createManager } from 'one-touch/manager'
import { createTouchHandlers } from 'one-touch/miniprogram'
import { createPan } from 'one-touch/recognizers'

export function createRow(render: (x: number) => void) {
  let saved = 0
  const offset = (x: number) => Math.max(-88, Math.min(0, saved + x))
  return createManager({
    plugins: [createPan({ axis: 'x', shouldLockAxis: true })],
    onPan: ({ movement }) => render(offset(movement.x)),
    onPanEnd({ movement }) {
      saved = offset(movement.x) < -44 ? -88 : 0
      render(saved)
    },
    onPanCancel: () => render(saved),
  })
}

export function mountRow(surface: HTMLElement) {
  const row = createRow(x => {
    surface.style.transform = `translateX(${x}px)`
  })
  const unbind = bindGesture(surface, row, { touchAction: 'pan-y pinch-zoom' })
  return () => {
    unbind()
    row.destroy()
  }
}

export function setupWeChatRow(render: (x: number) => void) {
  const row = createRow(render)
  return {
    handlers: createTouchHandlers(row),
    hide: row.cancel,
    unload: row.destroy,
  }
}
```

每行创建独立实例。微信端用 `setData` 渲染，将按下、移动、抬起、取消分别转发给对应处理器，页面隐藏和卸载时分别调用 `hide` 和 `unload`。用 `bindtouchmove` 放行冒泡，或用 `catchtouchmove` 拦截，并在宿主滚动容器中验证。

普通按钮沿用 CSS。横滚容器中的垂直抽屉可用 `pan-x pinch-zoom`。仅在自定义缩放区设置 `none`，并提供缩放按钮。只需输入帧时可使用 `import { createSession } from 'one-touch/core'`。

React 和 Vue 的 `useGesture` 使用默认预设。用 `usePluginGesture` 按需注册时，传入引用稳定的 `plugins` 元组。`PluginGestureOptions` 根据元组推导回调和组合规则名称。按默认阈值，仅注册 Tap 时移动 9 px 仍可触发点击。加入 Pan 后，中间移动事件可使点击失效。

## 编程助手技能 {#agent-skill}

在 one-touch 源码仓库根目录运行以下命令，安装 `one-touch` 技能。

```sh
pnpm dlx skills add ./skills/one-touch
```

如需在多个项目中使用，可在命令末尾加上 `-g`。在 Codex 中输入「`$one-touch` 根据当前项目选择绑定方式，为 React 组件添加横向拖动，保留页面纵向滚动，并在组件卸载时清理资源」。
