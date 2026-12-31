<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/bindings</h1>

<p align="center">在框架适配器之间复用手势生命周期管理逻辑。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/bindings"><img src="https://img.shields.io/npm/v/@one-touch/bindings.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/bindings"><img src="https://img.shields.io/npm/dy/@one-touch/bindings.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/bindings">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/bindings
```

## 用法

```ts
import { createBinding } from '@one-touch/bindings'

export function mount(element: HTMLElement) {
  const controller = createBinding()
  controller.update({ onTap: event => console.log(event.center) })
  controller.binding.ref(element)
  return controller.dispose
}
```

卸载时调用返回的清理函数。使用 `createPluginBinding` 指定识别器集合。

绑定使用 `Object.is` 比较普通插件配置对象的第一层字段。更新嵌套对象或数组时请传入新引用。原地修改嵌套值会保留当前安装的插件。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
