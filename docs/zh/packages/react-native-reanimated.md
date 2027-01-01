# React Native Reanimated

从 `@one-touch/react-native-reanimated` 或 `one-touch/react-native-reanimated` 导入适配器，在 UI 线程处理平移、捏合与旋转。需要在 JavaScript 中处理触摸事件时，请参阅 [React Native](react-native.md)。

## 导出

- **函数** [`createReanimatedAdapter`](../api/react-native-reanimated.md#create-reanimated-adapter)
- **类型** [`NativeSharedValue`](../api/react-native-reanimated.md#native-shared-value)、[`NativeMotion`](../api/react-native-reanimated.md#native-motion)、[`NativePanOptions`](../api/react-native-reanimated.md#native-pan-options)、[`NativeAnimationRuntime`](../api/react-native-reanimated.md#native-animation-runtime)

## 接入

使用启用新架构的应用。[Expo SDK 55 示例](https://github.com/ntnyq/one-touch/tree/main/examples/react-native) 使用 Gesture Handler 2、Reanimated 4 和 Worklets。请在应用中安装兼容版本，原生依赖变更后重新构建开发客户端。

[Expo SDK 55](https://docs.expo.dev/versions/v55.0.0/sdk/reanimated/) 通过预设配置 Babel 插件。手动配置 Babel 时，将 `react-native-worklets/plugin` 放在插件列表末尾。确保 `@one-touch/react-native-reanimated` 和 `@one-touch/physics` 都参与编译。适配器报告缺少 worklet 时，检查 Babel 排除规则并清除 Metro 缓存后重启。

```sh
pnpm add @one-touch/react-native-reanimated
npx expo install react-native-gesture-handler react-native-reanimated react-native-worklets
```

```tsx
import { createReanimatedAdapter } from '@one-touch/react-native-reanimated'
import { useMemo } from 'react'
import { View } from 'react-native'
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler'
import Animated, {
  cancelAnimation,
  makeMutable,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withSpring,
} from 'react-native-reanimated'
import { isWorkletFunction } from 'react-native-worklets'

const native = createReanimatedAdapter({
  Gesture,
  makeMutable,
  cancelAnimation,
  withDecay,
  withSpring,
  isWorkletFunction,
})

export function Slider() {
  const x = useSharedValue(0)
  const drag = useMemo(
    () =>
      native.pan({
        x: {
          position: x,
          min: -96,
          max: 96,
          overscroll: 24,
          snapPoints: [-96, 0, 96],
        },
      }),
    [x],
  )
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }))

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <GestureDetector gesture={drag}>
        <View
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <Animated.View
            style={[
              { width: 64, height: 64, backgroundColor: '#17685c' },
              style,
            ]}
          />
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  )
}
```

## 运动参数与生命周期

- `pan({ x, y })` 至少配置一个轴，各轴使用独立共享值，单位为布局点。`pinch(options)` 将起始缩放值乘以手势缩放倍数，释放速度也乘以起始缩放值。`rotation(options)` 累加弧度。用 `Gesture.Simultaneous` 组合手势。
- 每个属性设置有限的 `min <= max`，初始共享值放在范围内。`overscroll` 默认为零，移动时直接限制在边界内。捏合需满足 `0 <= overscroll < min`。吸附点 `snapPoints` 必须在范围内。边界或吸附点变更时重新创建手势。
- 手势激活时中断当前动画，取消时恢复到边界内的起始值。激活前识别失败会保留原动画。释放时优先吸附到最近目标，未配置吸附点时越界回弹。在范围内释放且无吸附点时，可用 `decay: true` 启用有边界的惯性动画。速度单位为每秒对应的变化量。
- 保留适配器注册的 `onStart`、`onUpdate`、`onFinalize` 和 `runOnJS(false)`。在 `onEnd` 的 worklet 中用 [scheduleOnRN](https://docs.swmansion.com/react-native-worklets/docs/threading/scheduleOnRN/) 通知 JavaScript 手势成功结束。在 `useAnimatedStyle` 中读取位置，由同一组件管理共享值和检测器。

## UI 线程性能测试

在仓库根目录运行 `pnpm run example:native` 打开 [Expo 示例](https://github.com/ntnyq/one-touch/tree/main/examples/react-native)。先用开发客户端检查交互，再用同一真机的 Release 构建采集数据。关闭调试器，保持系统刷新率、节电设置和设备温度接近。选择 60、90 或 120 Hz 作为慢帧判定基准。按钮不会修改屏幕刷新率。

### 多轮采样与基线

1. 填写 Device label 和 Build label。设备标签使用可重复识别同一台真机的代号，例如 `lab-ios-01`，构建标签可填写提交号。导出文件包含这两个标签，请避免填写个人信息。
2. 选择 1、3、5 或 10 轮，默认 5 轮。每轮采集 4 秒。打开 Warm-up 会先执行一轮相同场景，预热结果不进入报告。5 轮加预热约需 24 秒。
3. 点击场景后自动连续运行，每轮重新创建手势和动画。Race 每轮做同一种操作，Interrupt 每轮都要拖动。观察轮次标记和进度条。Stop and discard 或进入后台会丢弃整组未完成数据，保留上一组结果。
4. 向下滚动查看逐轮数据、汇总和无效原因。点击 Set reference 将当前组设为内存基线，再按相同设置采样。Replace reference 会替换基线，Clear 清除基线。Baseline 按钮用于播放标准动画，任一场景均可建立自己的对照基线。
5. 分别点击 Share JSON 保存两组结果，跨启动或跨构建对比时使用下方命令。建议在 Release 构建上测量，并保持同一屏幕刷新策略、温度和电源模式。

### 汇总与回归判定

JSON 中的 `batch.samples` 保留全部正式轮次，`summary` 记录有效轮数、被排除的轮次和原因、指标中位数以及全组有效轮次的最大帧间隔 `worstGap`。中位数按轮次等权计算。单次极端停顿可以在 `worstGap` 和逐轮数据中查看。

至少 3 轮、设备标签非空且所有正式轮次有效才会判定回归。平台、系统版本、设备标签、开发模式、场景、目标 Hz、轮数、预热设置和手势结果须一致。构建标签允许不同。缺少完整采样或阻塞窗口、播放未完成或位置变化不足两次、手势竞争结果混杂、中断未触发时，请按报告提示重测。完整阻塞窗口内零回调按 0 FPS 参与比较。

| 指标                             | 默认回归条件                                        |
| -------------------------------- | --------------------------------------------------- |
| `fps`                            | 下降超过 5%                                         |
| `p95`                            | 增加超过 15%                                        |
| `max`                            | 每轮最大帧间隔的中位数增加超过 25%                  |
| `slowPercent`                    | 慢帧间隔占比增加超过 2 个百分点                     |
| `blockedFps`、`changesPerSecond` | JS 阻塞期间的回调频率或每秒位置变化次数下降超过 10% |

严格超过任意阈值即为回归，等于阈值仍通过。阈值为示例默认值，可根据同机重复测量的波动调整。仅 Block JS 使用最后两项。慢帧占比按百分点比较，其他指标相对基线比较。基线为零时相对变化字段为 `null`，允许的绝对退化量为零。

### 命令行示例

在仓库根目录执行。输入为 Share JSON 导出的版本 1 文件。命令会校验各轮数据并重新汇总。第三个参数可选，使用[阈值文件](https://github.com/ntnyq/one-touch/blob/main/examples/react-native/limits.json)中的任意字段覆盖默认值，数值须为非负有限数。

```sh
pnpm --silent run bench:native reference.json
pnpm --silent run bench:native reference.json current.json > comparison.json
pnpm --silent run bench:native reference.json current.json examples/react-native/limits.json
```

退出码 0 表示汇总有效或对比通过，1 表示性能回归，2 表示无法判定或输入错误。CI 可直接读取退出码和 `comparison.changes` 中的基线值、当前值、差值、阈值和 `bad` 标记。

### 多设备基线和历史趋势

以下命令生成两台设备的合成数据。使用尚不存在的示例目录。打开 `.artifacts/trends.html` 可离线查看趋势。倒数第二条命令通过，最后一条模拟 Android 性能回归，预期退出码为 1。

```sh
pnpm --silent run bench:native:lab demo .artifacts/native-demo
pnpm --silent run bench:native:lab trend .artifacts/native-demo > .artifacts/trend.json
pnpm --silent run bench:native:lab chart .artifacts/native-demo > .artifacts/trends.html
pnpm --silent run bench:native:lab check .artifacts/native-demo .artifacts/native-demo/current
pnpm --silent run bench:native:lab check .artifacts/native-demo .artifacts/native-demo/slower
```

应用按设备标签、平台、系统版本、开发模式、场景、目标 Hz、轮数、预热设置和手势结果匹配基线。不同配置可在同一会话内分别保存。每次手动设置或替换基线都会保留当前配置的一条记录。填写构建标签后可查看最近五组 FPS 和校准信息，Clear 仅清除当前配置的记录。重启前用 Share JSON 分别保存可信批次。

跨设备使用以下流程。为每台真机设置稳定的设备标签，填入非空构建标签。示例假设两台设备各有五组已审核的同版本报告，文件名为 01.json 至 05.json。将新版本报告单独放在 `bench/native/current/`，每个基线配置对应一个文件。请勿提前归档候选报告。

```sh
pnpm --silent run bench:native:lab record bench/native runs/ios/*.json
pnpm --silent run bench:native:lab record bench/native runs/android/*.json
pnpm --silent run bench:native:lab pin bench/native ios-pan runs/ios/05.json
pnpm --silent run bench:native:lab pin bench/native android-pan runs/android/05.json
pnpm --silent run bench:native:lab trend bench/native
pnpm --silent run bench:native:lab check bench/native bench/native/current > comparison.json
```

- `record` 将有效批次保存到 `history/`。同配置、同时间、同内容的重复导入只计一次，内容冲突会报错。
- `pin` 在 `baselines/` 建立命名基线并归档。需要替换时，在同一命令末尾加 `--replace`，旧记录保留在历史中。名称使用小写字母、数字、连字符和下划线。同一配置只能有一个生效的名称。移除对应基线 JSON 可停用该配置。
- `trend` 输出每个生效配置的时间序列、首尾变化、极值、最近五组中位数和阈值。`chart` 输出独立 HTML。各点按时间顺序等距排列，橙色点标记基线，展开表格可核对时间和构建标签。

### 自动校准和 CI

校准仅使用同配置、同基线构建、采样时间不晚于基线的最近 20 个不同批次，包含基线本身。每批次先计算各指标的轮次中位数。少于 5 批时使用原阈值。达到 5 批后，取批次中位数 M 和中位绝对偏差 MAD，估计波动范围 `3 × 1.4826 × MAD`。慢帧占比直接使用百分点，其他指标除以 M 后转成百分比，M 为零时保留原阈值。最终阈值限制在原值至原值两倍之间。可在归档根目录创建 `limits.json` 覆盖原值。候选数据不参与校准。

[Native performance 工作流](https://github.com/ntnyq/one-touch/blob/main/.github/workflows/native-performance.yml) 在相关文件向 main 推送、创建或更新 PR 时运行，也支持手动触发。先提交基线和已审核历史，再单独提交候选目录。PR 从目标分支的基准提交读取基线、历史和阈值，推送与手动运行使用当前提交。普通运行缺少整个候选目录时，仅检查历史和合成样例。手动运行必须提供候选目录。CI 读取已采集的报告，设备端采样由 Expo 示例执行。

检查要求覆盖全部生效配置。缺失、重复、多余、无效或不晚于最新历史记录的报告返回 2，全部可比且任一设备发生回归返回 1，全部通过返回 0。工作流在摘要中列出设备基线名称和回归指标，并上传 JSON 与 HTML。审核后再归档候选，归档时移走已处理的候选目录，避免下次重复比较。

### 场景操作

| 场景      | 操作                                                                                               | 观察项                                                                                     |
| --------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Baseline  | 保持双手离开屏幕，方块在三秒内从左移到右                                                           | 动画完成，平移成功次数为零                                                                 |
| Block JS  | 保持相同动作。第一秒后，示例在 JS 线程同步忙等约 750 ms                                            | 对照基线，检查阻塞期间 UI 回调数、位置变化次数和全程最大帧间隔。阻塞期间 JS 按钮响应会延后 |
| Race      | 分两轮操作。一轮快速拖动至少 12 个布局点，另一轮按住至少 450 ms 且移动不超过 10 个布局点，然后松手 | `Gesture.Race` 每轮只允许一次成功结束，分别显示 Pan won、Hold won。零次或多次成功需重测    |
| Interrupt | 方块移动时拖动并在三秒内松手。再做一轮不触碰的对照                                                 | 首轮动画回调应报告取消且平移成功一次，方块从中断位置继续移动。对照轮应报告未观察到中断     |

### 结果字段

- `total.fps` 为有效帧间隔数除以经过的秒数。首帧仅建立时间基准。帧间隔来自 UI 线程的 `useFrameCallback` 时间戳，反映回调频率。屏幕实际呈现帧率需用平台分析工具另测。
- `p95` 取按升序排列后第 ⌈0.95 × 间隔数⌉ 项，`max` 为最大值，单位均为毫秒。`slow` 统计严格超过 1.5 倍目标帧预算的间隔，例如 60 Hz 时超过 25 ms。
- `blockedMs` 使用 JS 忙等的实际起止时刻。以相同设备时钟对齐 UI 回调，统计左闭右开的阻塞区间。`blockedFps` 用 `blockedFrames` 除以整个阻塞时长（秒），包括两端空白。完整区间内没有回调时为 0，未覆盖完整区间时为 `null`。
- `blocked.moving` 统计区间内相邻回调间横坐标变化的次数。`blocked.fps` 仅覆盖这些回调的首尾时间。少于两帧时 `blocked` 为 `null`。若 JS 阻塞未触发、动画被系统减弱动态效果设置跳过或采样窗口不完整，请重测。
- `events` 包含成功平移次数、成功长按次数和动画结束状态。采样期间逐帧数据留在 UI 线程，结束时一次性传回 JS 汇总。

### 自动化验证

```sh
pnpm exec vitest run examples/react-native packages/integrations/react-native-reanimated
pnpm run test:packages
```

定向测试使用合成时间戳和手势事件。发布包测试用 Worklets 插件编译采样器和适配器，在 Node 主事件循环阻塞时由独立工作线程重放 241 个样本。真机上的刷新率、原生识别器竞争和动画调度由上述设备流程验证。
