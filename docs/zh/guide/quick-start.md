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
