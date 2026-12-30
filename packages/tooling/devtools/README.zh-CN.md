# @one-touch/devtools

[English](README.md) · 简体中文 · [录制、回放与调试](https://one-touch.ntnyq.dev/zh/packages/devtools)

```sh
pnpm add @one-touch/devtools one-touch
```

从 `one-touch/devtools` 或 `@one-touch/devtools` 导入 `createRecorder`、`inspectRecording`、`replay`、`createDebugger`，以及类型 `Recording` 和 `ReplayOptions`。

## 导出

- **函数** `createDebugger`、`createRecorder`、`inspectRecording`、`replay`
- **类型** `Recording`、`ReplayOptions`

## 录制真机手势

将 `handlers` 绑定到组件的四个触摸事件。单指静止按住 600 ms，抬指后调用 `exportRecording()`，把返回的字符串保存为 `hold.json`。浏览器端可将同一个手势实例传给 `bindGesture`，卸载时解除绑定。

```ts
import { createRecorder } from '@one-touch/devtools'
import { createGesture } from 'one-touch'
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

将[示例轨迹](https://one-touch.ntnyq.dev/hold.json)保存到测试文件所在目录，也可替换为真机录制的文件。保持原有的阈值、订阅、插件和组合规则。示例在 600 ms 抬指，管理器在 500 ms 触发长按。

```ts
import { readFileSync } from 'node:fs'
import { createDebugger, replay } from '@one-touch/devtools'
import { createGesture } from 'one-touch'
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

[发布检查与兼容性](https://one-touch.ntnyq.dev/zh/develop/release)

## 逐帧检查

向 `inspectRecording(recording, options => createGesture(options))` 传入录制对象或 JSON 和实例工厂。每一步包含输入 frame 和按分派顺序排列的 entries。输入前到期的定时器归入当前帧，最后一帧仅在会话已结束时执行剩余定时器。对比延迟识别事件时需启用对应回调。可在 Playground 导入其他版本导出的 JSON，对比同一条轨迹。

## 触控笔数据

在 `onInput` 中读取 `TouchPoint.pressure` 和可选的 `TouchPoint.pen`。触控笔的 `tiltX`、`tiltY`、`twist` 以度为单位，`tangentialPressure` 范围为 −1 到 1。DOM 适配器将缺失的笔轴读数设为 0。坐标映射、录制与回放保留这些字段。

## 轨迹调试器

在 Playground 的轨迹调试区调整 `pinch.threshold`（倍率变化）、`rotate.threshold`（度）、`swipe.velocity`（px/ms）、拖动阈值和长按延迟。首个差异按钮定位事件时间、名称或参数变化。两栏高亮差异字段，包括矩阵、平均速度、瞬时速度和松手速度。导出的 JSON 包含逐帧参数，旧文件按名称和时间比较。生成的 Vitest 用例会断言当前配置的事件参数、顺序和时间。

展开 Playground 的「识别器、组合规则与自定义插件」，启用 `travel`，指定轴和距离。单指沿指定轴首次达到阈值时触发一次。可逐项启停插件，按优先级选两个不同插件，对比 `race`、`exclusive`、`sequence` 和 `simultaneous`。JSON 保存规则和配置。生成的 Vitest 文件内嵌插件，并断言参数、顺序和时间。要调试自己的识别逻辑，可修改 `examples/vanilla/inspectPreset.ts` 后重新构建。导入的 JSON 仅选择已注册的代码。回放保留 `isHandoff`。

Playground 最多接收 50,000 帧，活动触点和变化触点的样本总数上限也为 50,000。旧版导出文件缺少事件参数时，仅比较事件名和时间戳。在 Vitest 项目中运行 `pnpm exec vitest run gesture.test.ts`。生成的测试精确比较事件顺序、时间戳和触点 ID，运动数值允许浮点舍入误差。
