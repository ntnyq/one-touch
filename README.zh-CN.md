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
- 使用 React Hook、Vue 组合式函数或 Vue 指令绑定组件。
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

| 包名                                                                            | 用途                                           |
| ------------------------------------------------------------------------------- | ---------------------------------------------- |
| [`one-touch`](https://one-touch.ntnyq.dev/zh/packages/one-touch)                | 预设手势和框架入口                             |
| [`@one-touch/core`](https://one-touch.ntnyq.dev/zh/packages/core)               | 跟踪触点并生成输入帧，可独立于手势识别器使用。 |
| [`@one-touch/math`](https://one-touch.ntnyq.dev/zh/packages/math)               | 计算距离、角度、中心点和仿射变换。             |
| [`@one-touch/manager`](https://one-touch.ntnyq.dev/zh/packages/manager)         | 注册识别器并协调手势竞争。                     |
| [`@one-touch/plugin`](https://one-touch.ntnyq.dev/zh/packages/plugin)           | 定义自定义手势插件和识别器。                   |
| [`@one-touch/recognizers`](https://one-touch.ntnyq.dev/zh/packages/recognizers) | 使用预设手势或按需选择识别器。                 |
| [`@one-touch/physics`](https://one-touch.ntnyq.dev/zh/packages/physics)         | 模拟松手后的惯性运动、弹簧回弹和吸附。         |
| [`@one-touch/dom`](https://one-touch.ntnyq.dev/zh/packages/dom)                 | 将手势绑定到 DOM 元素并控制原生滚动。          |
| [`@one-touch/miniprogram`](https://one-touch.ntnyq.dev/zh/packages/miniprogram) | 处理小程序和小游戏的触摸事件。                 |
| [`@one-touch/bindings`](https://one-touch.ntnyq.dev/zh/packages/bindings)       | 在框架适配器之间复用手势生命周期管理逻辑。     |
| [`@one-touch/react`](https://one-touch.ntnyq.dev/zh/packages/react)             | 通过 Hook 管理 React 组件中的手势会话。        |
| [`@one-touch/vue`](https://one-touch.ntnyq.dev/zh/packages/vue)                 | 通过组合式函数或指令在 Vue 中绑定手势。        |
| [`@one-touch/devtools`](https://one-touch.ntnyq.dev/zh/packages/devtools)       | 录制、回放和检查手势会话。                     |
| [`@one-touch/test-utils`](https://one-touch.ntnyq.dev/zh/packages/test-utils)   | 在单元测试和浏览器测试中模拟触摸输入。         |

[快速开始](https://one-touch.ntnyq.dev/zh/guide/quick-start) · [API 参考](https://one-touch.ntnyq.dev/zh/guide/api) · [平台兼容性](https://one-touch.ntnyq.dev/zh/develop/compatibility) · [编程助手技能](https://one-touch.ntnyq.dev/zh/guide/quick-start#agent-skill)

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
