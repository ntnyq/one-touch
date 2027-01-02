<p align="center"><img src="docs/public/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">OneTouch</h1>

<p align="center">适用于 Web 和小程序的类型安全多点触控手势库。</p>

<p align="center">
  <a href="https://github.com/ntnyq/one-touch/actions"><img src="https://github.com/ntnyq/one-touch/workflows/CI/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/one-touch"><img src="https://img.shields.io/npm/v/one-touch.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/one-touch"><img src="https://img.shields.io/npm/dy/one-touch.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/guide/playground">在线演示</a>
</p>

## 特性

- 通过有类型提示的回调处理点击、长按、拖动、滑动、捏合和旋转。
- 使用优先级、竞争、顺序或同时识别规则组合手势。
- 在浏览器、小程序和小游戏之间复用手势逻辑。
- 在 React、React Native、Vue、Angular、SolidJS 和 Svelte 组件中绑定手势。
- 在设备上录制输入，在自动化测试中回放。

## 安装

```sh
pnpm add one-touch
```

## 用法

调用 `mount(element)` 显示水平拖动距离，保留浏览器原生纵向滚动。卸载时调用返回的清理函数。

```ts
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mount(surface: HTMLElement) {
  const gesture = createGesture({
    pan: { axis: 'x' },
    onPan: ({ movement }) => {
      surface.textContent = `Δx = ${movement.x}px`
    },
  })
  const unbind = bindGesture(surface, gesture, { touchAction: 'pan-y' })
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

## 包列表

| 包名                                                                                                    | 用途                                                     |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| [`one-touch`](https://one-touch.ntnyq.dev/zh/packages/one-touch)                                        | 预设手势和框架入口                                       |
| [`@one-touch/core`](https://one-touch.ntnyq.dev/zh/packages/core)                                       | 跟踪触点并生成输入帧，可独立于手势识别器使用。           |
| [`@one-touch/math`](https://one-touch.ntnyq.dev/zh/packages/math)                                       | 计算距离、角度、中心点和仿射变换。                       |
| [`@one-touch/manager`](https://one-touch.ntnyq.dev/zh/packages/manager)                                 | 注册识别器并协调手势竞争。                               |
| [`@one-touch/plugin`](https://one-touch.ntnyq.dev/zh/packages/plugin)                                   | 定义自定义手势插件和识别器。                             |
| [`@one-touch/recognizers`](https://one-touch.ntnyq.dev/zh/packages/recognizers)                         | 使用预设手势或按需选择识别器。                           |
| [`@one-touch/interactions`](https://one-touch.ntnyq.dev/zh/packages/interactions)                       | 调整尺寸、边缘滚动与拖放目标。                           |
| [`@one-touch/animation`](https://one-touch.ntnyq.dev/zh/packages/animation)                             | 调度运动采样，控制动画播放。                             |
| [`@one-touch/constraints`](https://one-touch.ntnyq.dev/zh/packages/constraints)                         | 组合位置、尺寸与吸附约束。                               |
| [`@one-touch/accessibility`](https://one-touch.ntnyq.dev/zh/packages/accessibility)                     | 键盘操作、焦点管理、状态播报与减少动态效果。             |
| [`@one-touch/scroll`](https://one-touch.ntnyq.dev/zh/packages/scroll)                                   | 分配嵌套滚动位移并传递惯性。                             |
| [`@one-touch/ink`](https://one-touch.ntnyq.dev/zh/packages/ink)                                         | 生成压感笔迹、检测橡皮擦命中并回放。                     |
| [`@one-touch/spatial`](https://one-touch.ntnyq.dev/zh/packages/spatial)                                 | 按点、区域或距离查询矩形。                               |
| [`@one-touch/path`](https://one-touch.ntnyq.dev/zh/packages/path)                                       | 在局部坐标系中测量、采样和处理折线轨迹。                 |
| [`@one-touch/presets`](https://one-touch.ntnyq.dev/zh/packages/presets)                                 | 图片、轮播、画布、抽屉、排序、分栏、看板与裁剪预设。     |
| [`@one-touch/physics`](https://one-touch.ntnyq.dev/zh/packages/physics)                                 | 模拟松手后的惯性运动、弹簧回弹和吸附。                   |
| [`@one-touch/dom`](https://one-touch.ntnyq.dev/zh/packages/dom)                                         | 将手势绑定到 DOM 元素并控制原生滚动。                    |
| [`@one-touch/miniprogram`](https://one-touch.ntnyq.dev/zh/packages/miniprogram)                         | 处理小程序和小游戏的触摸事件。                           |
| [`@one-touch/wechat`](https://one-touch.ntnyq.dev/zh/packages/wechat)                                   | 微信原生手势组件、Behavior 和 WXS 变换。                 |
| [`@one-touch/bindings`](https://one-touch.ntnyq.dev/zh/packages/bindings)                               | 在框架适配器之间复用手势生命周期管理逻辑。               |
| [`@one-touch/react`](https://one-touch.ntnyq.dev/zh/packages/react)                                     | 通过 Hook 管理 React 组件中的手势会话。                  |
| [`@one-touch/react-native`](https://one-touch.ntnyq.dev/zh/packages/react-native)                       | 在 React Native 视图中处理多点触摸手势。                 |
| [`@one-touch/react-native-reanimated`](https://one-touch.ntnyq.dev/zh/packages/react-native-reanimated) | 在 React Native UI 线程处理平移、捏合与旋转。            |
| [`@one-touch/vue`](https://one-touch.ntnyq.dev/zh/packages/vue)                                         | 通过组合式函数或指令在 Vue 中绑定手势。                  |
| [`@one-touch/angular`](https://one-touch.ntnyq.dev/zh/packages/angular)                                 | 在 Angular 中绑定手势并响应配置变化。                    |
| [`@one-touch/solid`](https://one-touch.ntnyq.dev/zh/packages/solid)                                     | 在 SolidJS 中绑定手势并响应配置变化。                    |
| [`@one-touch/svelte`](https://one-touch.ntnyq.dev/zh/packages/svelte)                                   | 通过 Svelte 动作将手势绑定到元素。                       |
| [`@one-touch/devtools`](https://one-touch.ntnyq.dev/zh/packages/devtools)                               | 录制和回放手势，调试识别过程并分析耗时。                 |
| [`@one-touch/create`](https://one-touch.ntnyq.dev/zh/packages/create)                                   | 创建带有 TypeScript 和 Vitest 测试的 OneTouch 插件项目。 |
| [`@one-touch/test-utils`](https://one-touch.ntnyq.dev/zh/packages/test-utils)                           | 在单元测试和浏览器测试中模拟触摸输入。                   |

[快速开始](https://one-touch.ntnyq.dev/zh/guide/quick-start) · [API 参考](https://one-touch.ntnyq.dev/zh/guide/api) · [编程助手技能](https://one-touch.ntnyq.dev/zh/guide/quick-start#agent-skill)

## 平台支持矩阵

| 平台或框架                                                                                                                                                                                                                                                                                                                                                                                                                | 验证范围                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [H5](https://one-touch.ntnyq.dev/zh/packages/dom)、[桌面浏览器](https://one-touch.ntnyq.dev/zh/packages/dom)                                                                                                                                                                                                                                                                                                              | 已通过 Chromium、Firefox 和 WebKit 浏览器测试。                        |
| [React](https://one-touch.ntnyq.dev/zh/packages/react)、[Vue](https://one-touch.ntnyq.dev/zh/packages/vue)、[Angular](https://one-touch.ntnyq.dev/zh/packages/angular)、[SolidJS](https://one-touch.ntnyq.dev/zh/packages/solid)、[Svelte](https://one-touch.ntnyq.dev/zh/packages/svelte)                                                                                                                                | 已通过绑定和生命周期自动化测试。                                       |
| [React Native](https://one-touch.ntnyq.dev/zh/packages/react-native)                                                                                                                                                                                                                                                                                                                                                      | 模拟触摸测试已通过，待验证 iOS 和 Android 真机滚动冲突与中断。         |
| [React Native Reanimated](https://one-touch.ntnyq.dev/zh/packages/react-native-reanimated)                                                                                                                                                                                                                                                                                                                                | 已验证 Worklets 序列化和 Hermes 打包，待验证 iOS 和 Android 真机行为。 |
| [微信小程序](https://one-touch.ntnyq.dev/zh/packages/miniprogram#微信原生)、[微信小游戏](https://one-touch.ntnyq.dev/zh/develop/compatibility#微信小游戏)、[Taro React](https://one-touch.ntnyq.dev/zh/packages/miniprogram#taro-react)、[Taro Vue](https://one-touch.ntnyq.dev/zh/packages/miniprogram#taro-vue)、[uni-app Vue 3](https://one-touch.ntnyq.dev/zh/packages/miniprogram#uni-app-vue-3)                     | 已通过微信开发者工具模拟器测试。                                       |
| [微信原生组件](https://one-touch.ntnyq.dev/zh/packages/wechat)                                                                                                                                                                                                                                                                                                                                                            | 已验证组件行为与 WXS 编译。                                            |
| [支付宝小程序](https://one-touch.ntnyq.dev/zh/develop/compatibility#支付宝-axml)、[抖音小程序](https://one-touch.ntnyq.dev/zh/develop/compatibility#抖音-ttml)、[Mpx](https://one-touch.ntnyq.dev/zh/develop/compatibility#mpx)、[快手小程序](https://one-touch.ntnyq.dev/zh/develop/compatibility#快手、百度与-uni-app-x)、[百度智能小程序](https://one-touch.ntnyq.dev/zh/develop/compatibility#快手、百度与-uni-app-x) | 已验证模板绑定与模拟输入，待宿主验证。                                 |
| [抖音小游戏](https://one-touch.ntnyq.dev/zh/develop/compatibility#抖音小游戏与渲染器示例)                                                                                                                                                                                                                                                                                                                                 | 已验证模拟触摸输入，待开发者工具与真机验证。                           |
| [uni-app x](https://one-touch.ntnyq.dev/zh/packages/miniprogram#uts)                                                                                                                                                                                                                                                                                                                                                      | 已验证 WebView 输入和 UTS 代码生成，待原生运行验证。                   |
| [Canvas、WebGL](https://one-touch.ntnyq.dev/zh/develop/compatibility#canvas-和-webgl)                                                                                                                                                                                                                                                                                                                                     | 已在微信模拟器验证 Canvas 2D，在浏览器验证 WebGL。                     |
| [鸿蒙 ArkUI](https://one-touch.ntnyq.dev/zh/develop/compatibility#engine-input)                                                                                                                                                                                                                                                                                                                                           | 事件转换和 JavaScript 桥接测试通过，待原生编译和真机验证。             |
| [Phaser](https://one-touch.ntnyq.dev/zh/develop/compatibility#engine-input)                                                                                                                                                                                                                                                                                                                                               | 3.90.0 已通过 Chromium 拖动、缩放和取消测试。                          |
| [Cocos Creator](https://one-touch.ntnyq.dev/zh/develop/compatibility#engine-input)                                                                                                                                                                                                                                                                                                                                        | 3.8.8 类型检查和模拟节点测试通过，待编辑器和真机验证。                 |
| [PixiJS](https://one-touch.ntnyq.dev/zh/develop/compatibility#抖音小游戏与渲染器示例)、[Three.js](https://one-touch.ntnyq.dev/zh/develop/compatibility#抖音小游戏与渲染器示例)                                                                                                                                                                                                                                            | 示例已通过模拟对象测试，待实际渲染器验证。                             |

查看[平台兼容矩阵](https://one-touch.ntnyq.dev/zh/develop/compatibility)了解测试版本与复现步骤。

## 本地开发

在仓库根目录运行。首次测试前需安装浏览器。

```sh
pnpm install
pnpm exec playwright install chromium firefox webkit
pnpm run format:check
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run example
pnpm run docs:dev
pnpm run docs:build
```

[仓库结构](https://one-touch.ntnyq.dev/zh/develop/monorepo) · [基准测试](https://one-touch.ntnyq.dev/zh/develop/benchmarks) · [路线图](https://one-touch.ntnyq.dev/zh/develop/roadmap) · [发布检查](https://one-touch.ntnyq.dev/zh/develop/release)

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
