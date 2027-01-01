<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/react-native-reanimated</h1>

<p align="center">在 React Native UI 线程处理平移、捏合与旋转。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/react-native-reanimated"><img src="https://img.shields.io/npm/v/@one-touch/react-native-reanimated.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/react-native-reanimated"><img src="https://img.shields.io/npm/dy/@one-touch/react-native-reanimated.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/react-native-reanimated">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/react-native-reanimated
```

## 用法

使用启用新架构的应用。[Expo SDK 55 示例](https://github.com/ntnyq/one-touch/tree/main/examples/react-native) 使用 Gesture Handler 2、Reanimated 4 和 Worklets。请在应用中安装兼容版本，原生依赖变更后重新构建开发客户端。

[Expo SDK 55](https://docs.expo.dev/versions/v55.0.0/sdk/reanimated/) 通过预设配置 Babel 插件。手动配置 Babel 时，将 `react-native-worklets/plugin` 放在插件列表末尾。确保 `@one-touch/react-native-reanimated` 和 `@one-touch/physics` 都参与编译。适配器报告缺少 worklet 时，检查 Babel 排除规则并清除 Metro 缓存后重启。

```ts
import { createReanimatedAdapter } from '@one-touch/react-native-reanimated'
import type { NativeSharedValue } from '@one-touch/react-native-reanimated'

export function createDrag(
  runtime: Parameters<typeof createReanimatedAdapter>[0],
  position: NativeSharedValue,
) {
  return createReanimatedAdapter(runtime).pan({
    x: { position, min: -96, max: 96, snapPoints: [-96, 0, 96] },
  })
}
```

## 运动参数与生命周期

- `pan({ x, y })` 至少配置一个轴，各轴使用独立共享值，单位为布局点。`pinch(options)` 将起始缩放值乘以手势缩放倍数，释放速度也乘以起始缩放值。`rotation(options)` 累加弧度。用 `Gesture.Simultaneous` 组合手势。
- 每个属性设置有限的 `min <= max`，初始共享值放在范围内。`overscroll` 默认为零，移动时直接限制在边界内。捏合需满足 `0 <= overscroll < min`。吸附点 `snapPoints` 必须在范围内。边界或吸附点变更时重新创建手势。
- 手势激活时中断当前动画，取消时恢复到边界内的起始值。激活前识别失败会保留原动画。释放时优先吸附到最近目标，未配置吸附点时越界回弹。在范围内释放且无吸附点时，可用 `decay: true` 启用有边界的惯性动画。速度单位为每秒对应的变化量。
- 保留适配器注册的 `onStart`、`onUpdate`、`onFinalize` 和 `runOnJS(false)`。在 `onEnd` 的 worklet 中用 [scheduleOnRN](https://docs.swmansion.com/react-native-worklets/docs/threading/scheduleOnRN/) 通知 JavaScript 手势成功结束。在 `useAnimatedStyle` 中读取位置，由同一组件管理共享值和检测器。

使用 [Expo 性能示例](https://github.com/ntnyq/one-touch/blob/main/examples/react-native/README.zh-CN.md) 对比基线与 JS 阻塞期间的 UI 回调帧率，验证拖动与长按竞争、动画中断。可连续采样并导出 JSON，在仓库根目录执行 `pnpm run bench:native reference.json current.json` 检查性能回归。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
