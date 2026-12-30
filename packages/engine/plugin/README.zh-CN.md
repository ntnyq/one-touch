# @one-touch/plugin

[English](README.md) · 简体中文 · [文档](https://one-touch.ntnyq.dev/zh/packages/plugin)

```sh
pnpm add @one-touch/manager @one-touch/recognizers @one-touch/plugin
```

向 [Vue](https://one-touch.ntnyq.dev/zh/packages/vue) 或 [React](https://one-touch.ntnyq.dev/zh/packages/react) 的 `useGesture` 传入 `plugins` 时，复用插件定义对象。每次挂载独立执行 `setup`，服务端渲染跳过初始化。

## 导出

以下成员可从 `@one-touch/plugin` 或 `one-touch/plugin` 导入。

- **函数** `definePlugin`、`defineRecognizer`
- **常量** `PLUGIN_PROTOCOL`
- **类型** `AdvancedOptions`、`Edge`、`BuiltinOptions`、`EventName`、`GestureEventMap`、`GestureExtensionMap`、`GestureOptionsMap`、`GesturePlugin`、`GesturePluginMap`、`MotionEvent`、`PinchEvent`、`PluginContext`、`PluginDefinition`、`PluginHooks`、`RotateEvent`、`TransformEvent`、`TwoFingerPanEvent`

以下成员仅由 `@one-touch/plugin` 导出。

- **常量** `CALLBACK_PREFIX`、`POINTER_COUNT`、`EDGE`、`AXIS`、`DIRECTION`
- **类型** `CallbackName`、`GestureCallbacks`

`defineRecognizer` 是 `definePlugin` 的别名。两者均接收 `PluginDefinition`，返回带有协议版本 `PLUGIN_PROTOCOL`（值为 1）的 `GesturePlugin`。`CALLBACK_PREFIX` 的值为 `'on'`，`POINTER_COUNT.single` 和 `POINTER_COUNT.pair` 分别为 1 和 2。`CallbackName<'tap'>` 推导为 `'onTap'`，`GestureCallbacks<Events>` 将事件数据类型映射为可选回调。

## 示例

在 `GestureOptionsMap` 中以插件名声明配置类型。注册后，`frameLogger` 和 `pan` 都在顶层配置。观察插件通过 `setup({ options })` 读取自己的日志前缀。

```ts
import { createManager } from '@one-touch/manager'
import { definePlugin } from '@one-touch/plugin'
import { createPan } from '@one-touch/recognizers'

declare module '@one-touch/plugin' {
  interface GestureOptionsMap {
    frameLogger: { prefix: string }
  }
}

const frameLogger = definePlugin({
  name: 'frameLogger',
  events: [],
  setup({ options }) {
    return {
      onFrame(frame) {
        console.log(options?.prefix ?? 'input', frame.type, frame.timeStamp)
      },
    }
  },
})

const manager = createManager({
  plugins: [frameLogger, createPan()],
  frameLogger: { prefix: 'canvas' },
  pan: { threshold: 12 },
})
```

## 识别器上下文

`setup(context)` 接收 `PluginContext` 并返回 `PluginHooks`。必须实现 `onFrame` 处理输入帧，可选的 `reset` 和 `destroy` 分别用于重置会话状态和释放资源。

在 `setup` 中保存实例状态。用 `isEventNeeded(name)` 检查事件是否有订阅者或参与竞争。用 `emit` 发送已声明事件，使用 `schedule` 安排延时任务。返回的取消函数可重复调用。识别器在激活前可用 `fail()` 退出当前会话的竞争。`getShared` 按初始化函数引用缓存数据，显式分组的各个识别器独立保存缓存。

自定义事件和实例方法见[插件接口](https://one-touch.ntnyq.dev/zh/develop/plugin-api)。[手势组合](https://one-touch.ntnyq.dev/zh/guide/composition)展示如何让边缘拖动与普通拖动互斥，并优先识别边缘拖动。

通过 `schedule` 安排可回放的定时任务。激活前可调用 `fail(reason?)` 说明退出原因，避免在原因中包含私密数据。 详见[录制、回放与调试](https://one-touch.ntnyq.dev/zh/packages/devtools)。

`AdvancedOptions` 按插件名提供可选的进阶手势配置。`Edge` 由独立包常量 `EDGE` 的四个值推导。

## 跨会话匹配

`multiTap` 和 `doubleTapPan` 在 `setup` 返回的 `PluginHooks` 中设置 `shouldPreserveOnRelease: true`。竞争组在正常抬指且插件尚未发送事件时仍会取消任务，但保留下一次匹配所需的点击记录。默认值为 `false`。显式失败、被其他识别器淘汰、取消和重置都会清除记录。

## 帧坐标与宿主坐标

插件使用管理器选定的坐标系读取 `frame.center` 和触点列表。`frame.rawEvent` 保留宿主事件的原始单位。插件配置应避开保留名 `mapPoint`。

## 接入与升级

插件包与管理器包使用同一发布版本。`PLUGIN_PROTOCOL` 标识运行时协议版本，与 npm 包版本分别维护。

[发布检查与兼容性](https://one-touch.ntnyq.dev/zh/develop/release)

## 拖动意图与速度

仅 `@one-touch/plugin` 导出 `AXIS`（auto、x、y）和 `DIRECTION`（none、left、right、up、down），成员值与键名相同。

`pan.axis` 可选 `'auto'`（默认）、`'x'` 或 `'y'`。累计位移达到 `axisThreshold` 时比较两轴位移的绝对值，相等时选横轴。默认值 0 表示在达到 `threshold`（默认 8）时判断。初始主轴不匹配时，拖动退出本次竞争。两个阈值均满足后才触发 `panStart`。

`transform.shouldPreserveMotion` 默认为 `true`，触点变化时保留累计运动。设置为 `false` 后，触点变化时重新开始变换。

拖动事件包含 `isIntentional: true`，`initialDirection` 记录首次判定的方向。自动模式下 `axis` 随累计位移更新。指定轴或设置 `shouldLockAxis: true` 时，主轴固定，`direction` 只取该轴上的帧间方向。`shouldLockAxis` 默认为 `false`。原始 `movement` 和 `delta` 保留两个分量。原生滚动仍由平台控制。

`MotionEvent.velocity` 和滑动判定沿用全程平均速度。`instantaneousVelocity` 为帧间速度，`speed` 为其大小，单位为坐标单位/ms。`direction` 表示帧间方向（`left`、`right`、`up`、`down` 或静止时的 `none`）。`releaseVelocity` 按帧间隔平滑，反向时重置对应分量。相邻两帧静止且间隔至少 60 ms 时归零。重复时间戳下瞬时速度为零，松手速度沿用上次估计。

## 多指事件

内置 `GestureEventMap` 中的 `multiTouchStart` 和 `multiTouchEnd` 均使用当前 GestureFrame，对应回调为 `onMultiTouchStart` 和 `onMultiTouchEnd`。
