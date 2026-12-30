# 手势组合

需要区分快速滑动和普通拖动时，可以用 `createManager` 注册两个识别器，再用 `createExclusiveRule` 指定优先级。下面的配置让快速滑动触发翻页，其余拖动在抬指时提交位移。

```ts
import { createManager, createExclusiveRule } from 'one-touch/manager'
import { createPan, createSwipe } from 'one-touch/recognizers'

const manager = createManager({
  plugins: [createPan(), createSwipe()],
  pan: { threshold: 8 },
  swipe: { distance: 30 },
  rules: [createExclusiveRule('swipe', 'pan')],
})
const stop = manager.subscribe('panEnd', event => console.log(event.movement))
manager.subscribe('swipe', event => console.log(event.velocity))
```

将管理器传给 [bindGesture](../packages/dom.md) 或 [createTouchHandlers](../packages/miniprogram.md)。`stop()` 只移除这次订阅，组件卸载时调用 `manager.destroy()`。将插件列表提取到变量时使用 `as const` 保留名称。此例可订阅 `panStart`，订阅 `tap` 会产生类型错误。

## 选择规则

规则参数使用插件名。一个插件的所有事件共享同一次识别结果。例如 `pan` 包含 `panStart`、`pan`、`panEnd` 和 `panCancel`。每组至少包含两个已注册且声明了事件的插件，同一插件只能加入一组。管理器在任何 `setup` 执行前校验全部规则。

| 规则                                        | 行为                                                                                                                         |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `createSimultaneousRule('pinch', 'rotate')` | 两个识别器独立判断阈值，可同时发送事件。未分组的插件也按并行方式运行，保留内置预设的点击抑制行为。                           |
| `createExclusiveRule('swipe', 'pan')`       | 按规则中的顺序确定优先级。等待期间暂存拖动事件。滑动成立时丢弃拖动，超时或抬指时未达到条件则按原顺序发送。                   |
| `createRaceRule('pan', 'longPress')`        | 最先发送事件的识别器获胜。即使无人订阅，首次发送也算激活。同一帧按插件注册顺序决定结果。                                     |
| `createSequenceRule('longPress', 'pan')`    | 所有阶段从首帧开始跟踪。长按激活后允许拖动。提前触发的阶段及其后续阶段在本次会话中失效。已激活的阶段仍可发出更新和结束事件。 |

`swipe` 在抬指时判定，因此优先等待它会延迟拖动反馈。需要实时跟手时可用 `createRaceRule`。组合范围从首次按下到最后一个触点离开，部分抬指保留当前结果。取消会清除等待中的事件和定时器，已激活的连续手势可先发送取消事件。`reset()` 静默清理并保留订阅。

## 自定义识别器

以下识别器只接受起点距左边缘不超过 24 个坐标单位的单指操作。起点超限时调用 `fail()`，让拖动立即参与分派。手指向右移动 60 个单位时发送一次事件。

```ts
import { createManager, createExclusiveRule } from 'one-touch/manager'
import { defineRecognizer } from 'one-touch/plugin'
import { createPan } from 'one-touch/recognizers'

declare module 'one-touch/plugin' {
  interface GestureEventMap<TRaw = unknown> {
    edgeDrag: { dx: number }
  }
}

const edge = defineRecognizer({
  name: 'edgeDrag',
  events: ['edgeDrag'],
  setup({ emit, fail }) {
    let start: number | undefined
    return {
      onFrame(frame) {
        if (frame.isFirst) {
          start = frame.isHandoff ? undefined : frame.center.x
          if (start === undefined) fail()
        }
        if (start === undefined) return
        if (start < 0 || start > 24 || frame.points.length !== 1) {
          start = undefined
          fail()
          return
        }
        const dx = frame.center.x - start
        if (frame.type === 'move' && dx >= 60) {
          start = undefined
          emit('edgeDrag', { dx })
        }
      },
      reset() {
        start = undefined
      },
    }
  },
})

const gesture = createManager({
  plugins: [edge, createPan()],
  rules: [createExclusiveRule('edgeDrag', 'pan')],
})
gesture.subscribe('edgeDrag', event => console.log(event.dx))
```

`defineRecognizer` 与 `definePlugin` 使用相同的协议。每个管理器单独执行 `setup`。使用 `schedule` 安排延时任务，识别器退出竞争时会取消任务并调用 `reset`。分组内参与竞争的识别器各自保存测量状态。插件声明合并见[插件接口](../develop/plugin-api.md)，清理和异常处理见[扩展协议](../develop/plugin-protocol.md)。

移交时，路由在边界生成起始帧。自定义边缘识别器应在首帧检查 `isHandoff === true`，调用 `fail()` 退出竞争。内置边缘滑动要求手指实际按在边缘。若 `native`、`accepts` 或同步回调抛错，路由会清理所有候选管理器及待执行定时任务，再抛出原始异常。下一次按下可重新开始。取消和禁用时，当前管理器接收取消帧，其余候选管理器各重置一次。销毁路由时静默重置各候选管理器。
