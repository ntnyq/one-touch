<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/devtools</h1>

<p align="center">录制、回放和检查手势会话。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/devtools"><img src="https://img.shields.io/npm/v/@one-touch/devtools.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/devtools"><img src="https://img.shields.io/npm/dy/@one-touch/devtools.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/devtools">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/devtools one-touch
```

## 用法

```ts
import { createRecorder, replay } from '@one-touch/devtools'
import { createGesture } from 'one-touch'

const recorder = createRecorder()
const gesture = createGesture({ onInput: recorder.onInput })
const point = { id: 1, x: 20, y: 40 }

recorder.start()
gesture.feed({
  type: 'start',
  timeStamp: 0,
  points: [point],
  changedPoints: [point],
})
gesture.feed({ type: 'end', timeStamp: 80, points: [], changedPoints: [point] })
const recording = recorder.stop()
gesture.destroy()

await replay(recording, clock =>
  createGesture({ clock, onTap: frame => console.log(frame.center) }),
)
```

将回放时钟传给新建的手势管理器，使计时器按录制时间运行。使用 `inspectRecording` 查看输入帧，使用 `createDebugger` 跟踪识别过程。

## 实时诊断

将 `createLiveDebugger(notify?)` 的两个回调接入同一实例。每帧识别结束及定时事件分派时，读取 `getState()`。 `sample` 包含活动触点、中心、方向和相邻帧中心速度（坐标单位/毫秒）。换指时速度归零。 `decisions` 保存每个识别器最近一次事件或失败原因，`frameIndex` 从零开始。新会话、重置或销毁会清空结果。完整历史使用 `createDebugger`。调试器沿用应用的事件订阅。检查长按、单击确认和双击时，请先订阅对应事件。

```ts
import { createGesture } from 'one-touch'
import { createLiveDebugger } from 'one-touch/devtools'

const live = createLiveDebugger(() => console.log(live.getState()))
export const gesture = createGesture({
  trace: live.trace,
  onInput: live.onInput,
})
```

## 轨迹与识别性能

从 `one-touch/devtools` 或 `@one-touch/devtools` 导入 `createGestureProfiler({ now, sharedTimeOrigin, maxFrames })`。将 `trace` 和 `onInput` 接入同一管理器。`start()` 清空数据，从下一次按下开始采集。`stop()` 返回可直接交给 `replay` 的录制，保留相对时间和触点，移除原始事件。默认最多 4096 帧，超限后 `metrics.truncated` 为真，末尾可能缺少抬起帧。

`now()` 返回毫秒。`metrics.recognitionMs` 统计从输入分派开始到进入 `onInput` 的耗时，包含同步回调。`dispatches` 和 `events` 统计组合裁决后分派的事件总数及各事件次数，含定时事件。仅当输入时间戳与时钟同源时设置 `sharedTimeOrigin: true`，计算输入到识别开始的 `inputLatencyMs`。无原始事件的取消帧跳过延迟统计。两项耗时均提供 `count, mean, p95, max`，忽略负值和非有限值，无样本时耗时为 `null`。

## 插件生命周期追踪

同时传入 `trace` 和 `lifecycleNow: () => performance.now()` 可开启插件计时。缺少任一选项时，管理器跳过计时。通过 `entry.kind === 'lifecycle'` 筛选记录，读取插件名 `plugin`、阶段 `phase`、执行结果 `outcome`、逻辑时间 `timeStamp` 和耗时 `durationMs`。

从 `one-touch/devtools` 或 `@one-touch/devtools` 导入 `createDebugger`。将 `inspector.trace` 传给管理器后，调用 `inspector.getPluginStats(manager.getPlugins())` 按注册顺序查看各插件、各阶段的调用次数 `count`、总耗时 `totalMs`、平均耗时 `meanMs`、第 95 百分位数 `p95Ms` 和最大耗时 `maxMs`。耗时单位为毫秒。

```ts
import { createGesture } from 'one-touch'
import { createDebugger } from 'one-touch/devtools'

const inspector = createDebugger()
const manager = createGesture({
  trace: inspector.trace,
  lifecycleNow: () => performance.now(),
})
const plugins = manager.getPlugins()
const point = { id: 0, x: 1, y: 2 }
manager.feed({
  type: 'start',
  timeStamp: 0,
  points: [point],
  changedPoints: [point],
})
manager.cancel()
manager.destroy()

const calls = inspector
  .getState()
  .timeline.filter(entry => entry.kind === 'lifecycle')
console.table(inspector.getPluginStats(plugins))
inspector.clear()
```

`timeStamp` 使用输入帧或定时器的逻辑毫秒时间，安装时初值为 0。`lifecycleNow` 需要返回单调时钟的毫秒读数。定时器只计算回调执行时间，等待时间不计入耗时。读数异常、耗时非有限或时钟倒退时跳过该样本。

| 阶段                                                | 计时范围                                                     |
| --------------------------------------------------- | ------------------------------------------------------------ |
| `setup`                                             | 插件初始化及返回钩子的校验，不含配置解析                     |
| `onStart`、`onMove`、`onEnd`、`onCancel`、`onFrame` | 实际执行的输入钩子                                           |
| `subscription`、`timer`                             | 依赖订阅回调、实际触发的定时器回调                           |
| `reset`、`destroy`                                  | 每个插件的一次清理，包括对应的注册回调及安装失败后的资源释放 |

记录按完成顺序写入。父调用耗时包含同步子调用。例如，提供方在 `onStart` 中触发订阅，订阅耗时 3 ms，提供方自身耗时 2 ms，则先记录 3 ms 的 `subscription`，再记录 5 ms 的 `onStart`。相加会重复计算订阅耗时。

正常返回记为 `success`，同步抛错记为 `error`。记录排除原始事件、业务载荷和异常对象。生命周期记录的接收回调抛错时，管理器仍保留插件原有的返回值或异常。实时调试器单独维护 `debug` 测量值与识别决策。

传入插件清单可筛选插件并指定顺序。省略清单时按首次记录顺序统计，包括安装失败的插件。统计保留零耗时和抛错的调用，P95 取升序排列后第 `ceil(count × 0.95)` 项。调试器保留完整历史，调用 `clear()` 清空记录和统计。

## 插件调试记录

`createDebugger().getState().timeline` 保留完整调试记录。`createLiveDebugger().getState().debug` 按插件保留当前会话的最新记录，附带从零开始的 `frameIndex`。新会话、重置和销毁会清空实时记录。`decisions` 仍只包含事件和失败原因，性能分析器只统计手势事件。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
