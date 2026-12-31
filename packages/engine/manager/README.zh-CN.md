<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/manager</h1>

<p align="center">注册识别器并协调手势竞争。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/manager"><img src="https://img.shields.io/npm/v/@one-touch/manager.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/manager"><img src="https://img.shields.io/npm/dy/@one-touch/manager.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/manager">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/manager @one-touch/recognizers
```

## 用法

```ts
import { createManager, createRaceRule } from '@one-touch/manager'
import { createLongPress, createPan } from '@one-touch/recognizers'

export const manager = createManager({
  plugins: [createPan(), createLongPress()],
  rules: [createRaceRule('pan', 'longPress')],
  onPan: event => console.log(event.movement),
  onLongPress: frame => console.log(frame.center),
})
```

最先激活的识别器胜出。使用 `createNestedGesture` 将拖动从子组件移交给父组件。卸载时调用 `manager.destroy()`。

[手势组合规则](https://one-touch.ntnyq.dev/zh/guide/composition)

创建管理器时，顶层同名配置整体替换插件工厂配置。后续调用 `updateOptions()` 时，普通对象按字段浅合并，包括原型为 `null` 的对象。嵌套值整体替换。

管理器使用宿主定时器时，调度超过 2,147,483,647 毫秒的任务会抛出 `RangeError`。注入的 `clock` 可支持更长的有限延迟。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
