# 插件接口

根入口的 `createGesture(options)` 和 `one-touch/recognizers` 的 `createBasicGesture(options)` 使用相同的默认插件预设。原有阈值、onXxx 回调和会话方法继续可用。仅需部分手势时，使用 `one-touch/manager` 的 `createManager`。

## 注册内置插件

```ts
import { createManager } from 'one-touch/manager'
import { createPan, createTap } from 'one-touch/recognizers'

const gesture = createManager({
  plugins: [createTap(), createPan()],
  pan: { threshold: 12 },
  onPan(event) {
    console.log(event.velocity)
  },
})
const stop = gesture.subscribe('tap', frame => console.log(frame.center))
stop()
gesture.destroy()
```

[进阶手势](../packages/recognizers.md)按需注册。默认预设按顺序注册九个手势插件，依次为 `tap`、`longPress`、`pan`、`swipe`、`pinch`、`rotate`、`twoFingerPan`、`transform` 和 `multiTouch`。按插件名设置[手势配置](../guide/api.md)。`tap`、`singleTap` 和 `doubleTap` 由同一个插件识别，共享点击记录。使用默认预设时，通过 `createGesture({ doubleTap: { interval: 300 } })` 设置双击间隔。

`createDefaultPlugins(options)` 返回只读元组。使用 `createGesture({ plugins: [edge] })` 时，默认手势先注册，随后按数组顺序追加插件。省略 plugins 或传入空数组都会保留默认手势。重复注册内置插件或同名事件会在初始化前抛错。管理器可直接传给 bindGesture 或 createTouchHandlers。订阅返回幂等退订函数，组件卸载时调用 destroy。

## 自定义插件

在插件自己的 TypeScript 模块中扩充 `one-touch/plugin`。下面的插件以 x = 0 为左边缘，识别向右移动至少 60 个坐标单位的单指手势。每个实例独立计数。

```ts
import { createGesture } from 'one-touch'
import type { GestureFrame } from 'one-touch/core'
import { defineRecognizer } from 'one-touch/plugin'

declare module 'one-touch/plugin' {
  interface GestureEventMap<TRaw = unknown> {
    edgeDrag: { dx: number; frame: GestureFrame<TRaw> }
  }
  interface GestureOptionsMap {
    edge: { width: number }
  }
  interface GestureExtensionMap {
    edge: { count: () => number }
  }
  interface GesturePluginMap {
    edge: 'edgeDrag'
  }
}

const edge = defineRecognizer({
  name: 'edge',
  events: ['edgeDrag'],
  setup({ emit, options }) {
    let count = 0
    let startX: number | undefined
    return {
      extension: { count: () => count },
      reset() {
        startX = undefined
      },
      onFrame(frame) {
        if (frame.isFirst) {
          startX =
            !frame.isHandoff
            && frame.center.x >= 0
            && frame.center.x <= (options?.width ?? 24)
              ? frame.center.x
              : undefined
        }
        if (frame.points.length !== 1) startX = undefined
        if (startX === undefined || frame.type !== 'move') return
        const dx = frame.center.x - startX
        if (dx >= 60) {
          startX = undefined
          count++
          emit('edgeDrag', { dx, frame })
        }
      },
    }
  },
})

const gesture = createGesture({
  plugins: [edge],
  edge: { width: 32 },
  pan: { threshold: 12 },
  onTap(frame) {
    console.log(frame.center)
  },
  onEdgeDrag(event) {
    console.log(event.dx)
  },
})
gesture.subscribe('edgeDrag', event =>
  console.log(event.dx, gesture.extensions.edge.count()),
)
```

## 类型边界

- `GestureEventMap<TRaw>` 声明事件载荷，`GesturePluginMap` 可选地限定某个插件允许声明的事件名。emit 只能发送该插件 events 中的事件。
- `GestureOptionsMap` 和 `GestureExtensionMap` 以插件名为键。例如插件名为 `edge`，事件名为 `edgeDrag`，配置写作 `edge: { width: 32 }`，回调写作 `onEdgeDrag`。插件内部通过 `setup({ options })` 读取自身配置。声明实例能力后，setup 必须返回对应的 extension。
- 声明合并作用于整个编译项目。管理器根据插件元组推导 `subscribe()` 可订阅的事件、`onXxx` 回调、顶层配置和 `extensions` 类型。上例可以订阅 tap 和 edgeDrag。移除 edge 后，onEdgeDrag、顶层 edge 和 extensions.edge 均会产生类型错误。单独保存插件数组时用 `as const` 保留元组，动态数组的类型只能描述可能出现的插件。
- 使用插件时，可通过 `onInput(frame: GestureFrame<MyEvent>)` 同时推导原始事件类型和插件元组。若显式指定泛型，先声明 `const plugins = [edge] as const`，再调用 `createGesture<MyEvent, typeof plugins>({ plugins })`。插件处理通用帧，平台字段需先做类型收窄。
- `definePlugin` 和 `defineRecognizer` 共用实现。只观察帧的插件声明 `events: []`。生命周期、冲突处理与版本校验见[扩展协议](plugin-protocol.md)。

## 配置优先级

`createGesture`、`createManager` 和框架绑定统一使用插件名作为顶层配置键。例如，注册 `edge` 后可传入 `edge: { width: 32 }`。省略该字段时使用插件工厂配置，传入时整体替换工厂配置。

选择插件名时避开 `plugins`、`rules`、`onInput`、`mapPoint`、`clock`、`trace`、`touchAction` 和 `doubleTap`。这些字段保留原有含义。同名插件仍可使用工厂配置。若插件名与已注册事件的回调名冲突，管理器会在调用 setup 前报错。
