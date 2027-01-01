# 录制、回放与调试

从 `one-touch/devtools` 或 `@one-touch/devtools` 导入 `createRecorder`、`inspectRecording`、`replay`、`createDebugger`、`createGestureProfiler`、`createLiveDebugger`，以及类型 `Recording` 和 `ReplayOptions`。

## 导出

- **函数** [`createDebugger`](../api/debugging.md#create-debugger)、[`createGestureProfiler`](../api/debugging.md#create-gesture-profiler)、[`createLiveDebugger`](../api/debugging.md#create-live-debugger)、[`createRecorder`](../api/devtools.md#create-recorder)、[`inspectRecording`](../api/devtools.md#inspect-recording)、[`replay`](../api/devtools.md#replay)
- **类型** [`Recording`](../api/devtools.md#recording)、[`ReplayOptions`](../api/devtools.md#replay-options)

## 录制真机手势

将 `handlers` 绑定到组件的四个触摸事件。单指静止按住 600 ms，抬指后调用 `exportRecording()`，把返回的字符串保存为 `hold.json`。浏览器端可将同一个手势实例传给 `bindGesture`，卸载时解除绑定。

```ts
import { createGesture } from 'one-touch'
import { createRecorder } from 'one-touch/devtools'
import { createTouchHandlers } from 'one-touch/miniprogram'

const recorder = createRecorder()
const gesture = createGesture({ onInput: recorder.onInput })
const handlers = createTouchHandlers(gesture)
recorder.start()

function exportRecording() {
  const json = JSON.stringify(recorder.stop())
  gesture.destroy()
  return json
}
```

每次调用 `start()` 都会清空本次缓存，从下一个会话的首帧开始采集。版本 1 保存 `type`、`timeStamp`、`points` 和 `changedPoints`。时间从 0 开始，单位为毫秒，保留相邻会话的时间间隔。触点只保存 `id`、`x`、`y` 和可选的 `pressure`，压力值 0 会保留。录制器排除原始事件、额外字段和派生的几何数据。分享前请检查坐标信息。

## 在 Vitest 中复现长按

将[示例轨迹](/hold.json)保存到测试文件所在目录，也可替换为真机录制的文件。保持原有的阈值、订阅、插件和组合规则。示例在 600 ms 抬指，管理器在 500 ms 触发长按。

```ts
import { readFileSync } from 'node:fs'
import { createGesture } from 'one-touch'
import { createDebugger, replay } from 'one-touch/devtools'
import { expect, it } from 'vitest'

it('recognizes a 600 ms hold', async () => {
  const json = readFileSync(new URL('./hold.json', import.meta.url), 'utf8')
  const inspector = createDebugger()
  const events: string[] = []
  await replay(json, clock =>
    createGesture({
      clock,
      trace: inspector.trace,
      onLongPress: () => events.push('longPress'),
      onTap: () => events.push('tap'),
    }),
  )
  expect(events).toStrictEqual(['longPress'])
  expect(inspector.getState().timeline).toContainEqual({
    kind: 'event',
    plugin: 'longPress',
    event: 'longPress',
    timeStamp: 500,
  })
})
```

## 时间与清理

`replay(recording, create, options)` 接受录制对象或 JSON 字符串。每次在 `create` 中创建新管理器并传入回放提供的 `clock`。回放完成或出错时自动销毁该实例。插件通过 `schedule` 安排延迟任务。

| 参数             | 回放 600 ms 轨迹的等待时间 |
| ---------------- | -------------------------- |
| 省略             | 即时执行                   |
| `{ speed: 0.5 }` | 1200 ms                    |
| `{ speed: 2 }`   | 300 ms                     |

倍速须为有限正数，仅改变等待时间。定时任务与输入时间相同时，先按注册顺序执行到期任务。正常抬指后继续处理 `singleTap` 等延迟确认。触点仍处于按下状态时停止录制，回放只推进到最后一帧。录制文件只包含输入，在静默重置或更换配置前应结束当前录制。

## 排查识别结果

向管理器或框架绑定传入 `trace: inspector.trace`。调用 `getState()` 可读取当前触点数 `contacts`、销毁标记 `isDestroyed`、按分派顺序排列的 `timeline` 和失败记录 `failures`。输入记录先于识别，事件记录位于组合规则判定之后，包含没有监听器但已发出的事件。调试器不会额外订阅手势。例如，长按未参与竞争时，需注册 `onLongPress` 才会启动定时器。

失败记录包含插件名称、逻辑时间和原因，可用于区分移动超限和竞争失败。自定义插件可调用 `fail('Outside edge')` 说明原因。调用 `clear()` 清除历史记录并保留当前状态。

## 回放已转换的坐标

`createRecorder` 保存 `mapPoint` 转换后的坐标。回放时沿用默认坐标，避免再次应用逆矩阵。跨设备对比时，在 JSON 之外记录设备、运行时、视口和像素比。

## 接入与升级

升级时，用相同的插件回放已保存的版本 1 轨迹，比较事件名和逻辑时间戳。分别记录 npm 包版本和轨迹格式版本。

[发布检查与兼容性](../develop/release.md)

## 逐帧检查

向 `inspectRecording(recording, options => createGesture(options))` 传入录制对象或 JSON 和实例工厂。每一步包含输入 frame 和按分派顺序排列的 entries。输入前到期的定时器归入当前帧，最后一帧仅在会话已结束时执行剩余定时器。对比延迟识别事件时需启用对应回调。可在 Playground 导入其他版本导出的 JSON，对比同一条轨迹。

## 触控笔数据

在 `onInput` 中读取 `TouchPoint.pressure` 和可选的 `TouchPoint.pen`。触控笔的 `tiltX`、`tiltY`、`twist` 以度为单位，`tangentialPressure` 范围为 −1 到 1。DOM 适配器将缺失的笔轴读数设为 0。坐标映射、录制与回放保留这些字段。

## 轨迹调试器

在 Playground 的轨迹调试区调整 `pinch.threshold`（倍率变化）、`rotate.threshold`（度）、`swipe.velocity`（px/ms）、拖动阈值和长按延迟。首个差异按钮定位事件时间、名称或参数变化。两栏高亮差异字段，包括矩阵、平均速度、瞬时速度和松手速度。导出的 JSON 包含逐帧参数，旧文件按名称和时间比较。生成的 Vitest 用例会断言当前配置的事件参数、顺序和时间。

展开 Playground 的「识别器、组合规则与自定义插件」，启用 `travel`，指定轴和距离。单指沿指定轴首次达到阈值时触发一次。可逐项启停插件，按优先级选两个不同插件，对比 `race`、`exclusive`、`sequence` 和 `simultaneous`。JSON 保存规则和配置。生成的 Vitest 文件内嵌插件，并断言参数、顺序和时间。要调试自己的识别逻辑，可修改 `examples/vanilla/inspectPreset.ts` 后重新构建。导入的 JSON 仅选择已注册的代码。回放保留 `isHandoff`。

Playground 最多接收 50,000 帧，活动触点和变化触点的样本总数上限也为 50,000。旧版导出文件缺少事件参数时，仅比较事件名和时间戳。在 Vitest 项目中运行 `pnpm exec vitest run gesture.test.ts`。生成的测试精确比较事件顺序、时间戳和触点 ID，运动数值允许浮点舍入误差。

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

从 `one-touch/devtools` 或 `@one-touch/devtools` 导入 `createGestureProfiler({ now, sharedTimeOrigin, maxFrames })`。将 `trace` 和 `onInput` 接入同一管理器。使用[交互预设](presets.md)时，通过工厂的第二个参数传入这两个回调。`start()` 清空数据，从下一次按下开始采集。`stop()` 返回可直接交给 `replay` 的录制，保留相对时间和触点，移除原始事件。默认最多 4096 帧，超限后 `metrics.truncated` 为真，末尾可能缺少抬起帧。

`now()` 返回毫秒。`metrics.recognitionMs` 统计从输入分派开始到进入 `onInput` 的耗时，包含同步回调。`dispatches` 和 `events` 统计组合裁决后分派的事件总数及各事件次数，含定时事件。仅当输入时间戳与时钟同源时设置 `sharedTimeOrigin: true`，计算输入到识别开始的 `inputLatencyMs`。无原始事件的取消帧跳过延迟统计。两项耗时均提供 `count, mean, p95, max`，忽略负值和非有限值，无样本时耗时为 `null`。

运行 `pnpm run example:h5 --host`，在手机浏览器选择 Start recording，操作后停止并下载 JSON。微信运行 `pnpm run example:wechat`，在真机回归页选择“录制轨迹”，停止后复制轨迹 JSON。微信采用毫秒系统时钟，输入时钟来源未确认，延迟留空。三轮 JSONL 仍独立采集。分享前检查触点、设备和版本信息。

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
