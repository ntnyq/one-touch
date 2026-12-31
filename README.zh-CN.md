<p align="center"><img src="docs/public/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">OneTouch</h1>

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
  <a href="https://one-touch.ntnyq.dev/zh/packages/one-touch">API 与示例</a>
</p>

适用于 Web 和小程序的类型安全、可组合的多点触控手势库。支持点击、拖动、滑动、捏合缩放和旋转，可通过扩展识别器实现自定义手势，并提供 React Hooks 和 Vue 组合式函数。

H5 使用 [bindGesture](https://one-touch.ntnyq.dev/zh/packages/dom) 绑定元素。微信原生、Taro React、Taro Vue 和 uni-app Vue 3 使用 [createTouchHandlers](https://one-touch.ntnyq.dev/zh/packages/miniprogram) 转发组件事件。每个区域只绑定一次。

通过 [手势组合](https://one-touch.ntnyq.dev/zh/guide/composition) 配置并行识别、互斥优先级、竞争和顺序识别，使用 `defineRecognizer` 添加自定义手势。

在 [Vue](https://one-touch.ntnyq.dev/zh/packages/vue) 和 [React](https://one-touch.ntnyq.dev/zh/packages/react) 组件中通过 `useGesture` 管理会话。浏览器使用元素引用，小程序使用 `handlers`，组件卸载时自动清理。

在 [Playground](https://one-touch.ntnyq.dev/zh/guide/playground) 体验图片预览、轮播、底部抽屉和滑动删除。支持触摸、鼠标拖动和按钮操作。

```sh
pnpm add one-touch
```

每个交互区域使用一个独立会话。示例在抬指时输出位置 (20, 40) 和持续时间 80 ms。

```ts
import { createGesture, normalizeTouch } from 'one-touch'

const gesture = createGesture({
  onTap(frame) {
    console.log(frame.center, frame.duration)
  },
  onPan({ delta }) {
    console.log(delta.x, delta.y)
  },
})

const point = { identifier: 1, clientX: 20, clientY: 40 }
gesture.feed(
  normalizeTouch('start', {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  }),
)
gesture.feed(
  normalizeTouch('end', {
    timeStamp: 80,
    touches: [],
    changedTouches: [point],
  }),
)
gesture.destroy()
```

[平台兼容矩阵与示例](docs/zh/develop/compatibility.md) · [性能基准与覆盖率](docs/zh/develop/benchmarks.md)

在仓库根目录执行 `pnpm run example:hosts`，将 Taro React、Taro Vue 和 uni-app Vue 3 示例编译为微信小程序。按兼容矩阵配置测试号和微信开发者工具后，执行 `pnpm run test:simulator` 验证点击、长按和页面重启。

## 按需注册侧滑列表的识别器

`createGesture` 默认安装内置识别器。按需打包时用 `createManager` 显式注册工厂，运行时 `disable()` 仍会保留代码。若抬手前有 9 px 的移动帧，默认 Pan 达到 8 px 阈值，即使只订阅 Tap 也会抑制点击。仅注册 Tap 时容差为 10 px。若位移仅在抬手时上报，两种配置都会触发 Tap。

侧滑超过 88 px 操作区的一半时，松手后展开。取消时恢复上次位置，删除操作由用户点击按钮确认。

```ts
import { bindGesture } from 'one-touch/dom'
import { createManager } from 'one-touch/manager'
import { createTouchHandlers } from 'one-touch/miniprogram'
import { createPan } from 'one-touch/recognizers'

export function createRow(render: (x: number) => void) {
  let saved = 0
  const offset = (x: number) => Math.max(-88, Math.min(0, saved + x))
  return createManager({
    plugins: [createPan({ axis: 'x', shouldLockAxis: true })],
    onPan: ({ movement }) => render(offset(movement.x)),
    onPanEnd({ movement }) {
      saved = offset(movement.x) < -44 ? -88 : 0
      render(saved)
    },
    onPanCancel: () => render(saved),
  })
}

export function mountRow(surface: HTMLElement) {
  const row = createRow(x => {
    surface.style.transform = `translateX(${x}px)`
  })
  const unbind = bindGesture(surface, row, { touchAction: 'pan-y pinch-zoom' })
  return () => {
    unbind()
    row.destroy()
  }
}

export function setupWeChatRow(render: (x: number) => void) {
  const row = createRow(render)
  return {
    handlers: createTouchHandlers(row),
    hide: row.cancel,
    unload: row.destroy,
  }
}
```

每行创建独立实例。微信端用 `setData` 渲染，将按下、移动、抬起、取消分别转发给对应处理器，页面隐藏和卸载时分别调用 `hide` 和 `unload`。用 `bindtouchmove` 放行冒泡，或用 `catchtouchmove` 拦截，并在宿主滚动容器中验证。

普通按钮沿用 CSS。横滚容器中的垂直抽屉可用 `pan-x pinch-zoom`。仅在自定义缩放区设置 `none`，并提供缩放按钮。只需输入帧时可使用 `import { createSession } from 'one-touch/core'`。

React 和 Vue 的 `useGesture` 使用默认预设。用 `usePluginGesture` 按需注册时，传入引用稳定的 `plugins` 元组。`PluginGestureOptions` 根据元组推导回调和组合规则名称。按默认阈值，仅注册 Tap 时移动 9 px 仍可触发点击。加入 Pan 后，中间移动事件可使点击失效。

[npm 已发布 v0.0.1](https://www.npmjs.com/package/one-touch/v/0.0.1)。本次输入校验与绑定修复请使用工作区构建产物试用。微信 iOS 和 Android 真机验收待完成。

## 编程助手技能

在 [OneTouch 源码仓库](https://github.com/ntnyq/one-touch)根目录运行以下命令，安装 [one-touch](skills/one-touch/SKILL.md) 技能。

```sh
pnpm dlx skills add ./skills/one-touch
```

如需在多个项目中使用，可在命令末尾加上 `-g`。在 Codex 中输入「`$one-touch` 根据当前项目选择绑定方式，为 React 组件添加横向拖动，保留页面纵向滚动，并在组件卸载时清理资源」。

## 工作区

通过 `one-touch/core` 使用基础会话，通过 `one-touch/math` 计算几何数据，通过 `one-touch/recognizers` 创建内置手势实例。

所有库包均可单独安装。例如，运行 `pnpm add @one-touch/math` 后，从 `@one-touch/math` 导入几何函数。

- [math](packages/engine/math/README.zh-CN.md) — 坐标计算
- [core](packages/engine/core/README.zh-CN.md) — 触点跟踪与会话
- [manager](packages/engine/manager/README.zh-CN.md) — 插件注册、事件订阅与手势组合
- [plugin](packages/engine/plugin/README.zh-CN.md) — 插件定义与扩展类型
- [recognizers](packages/engine/recognizers/README.zh-CN.md) — 单指与多指手势识别
- [dom](packages/platforms/dom/README.zh-CN.md) — bindGesture、指针捕获、滚动策略和解绑
- [miniprogram](packages/platforms/miniprogram/README.zh-CN.md) — 使用 `createTouchHandlers` 转发组件事件，使用 `bindMiniGame` 绑定小游戏全局触摸
- [vue](packages/integrations/vue/README.zh-CN.md) — Vue 组合式函数和指令
- [react](packages/integrations/react/README.zh-CN.md) — React Hook
- [physics](packages/engine/physics/README.zh-CN.md) — 边界、吸附、惯性与回弹
- [devtools](packages/tooling/devtools/README.zh-CN.md) — 录制、回放与调试
- [test-utils](packages/tooling/test-utils/README.zh-CN.md) — 自动化测试工具
- [bindings](packages/integrations/bindings/README.zh-CN.md) — 框架共用的绑定逻辑
- [one-touch](packages/one-touch/README.zh-CN.md) — 聚合入口和子路径

## 本地开发

在根目录执行。一般只需运行 `pnpm run typecheck` 和 `pnpm run test`。前者检查源码、示例、发布包声明和 README 代码片段，后者执行单元测试、发布包与宿主测试及浏览器测试。首次运行浏览器测试前需安装 Playwright 浏览器。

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

[开发规划](https://one-touch.ntnyq.dev/zh/develop/roadmap) · [发布检查](https://one-touch.ntnyq.dev/zh/develop/release) · [MIT](LICENSE)
