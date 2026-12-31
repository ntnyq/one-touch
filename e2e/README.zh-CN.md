# 仓库内部浏览器测试

[English](README.md) · 简体中文

从仓库根目录运行。首次使用或升级 Playwright 后安装对应的浏览器。

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm run test:e2e
```

`pnpm run test:e2e` 在临时工作区构建各包和 VitePress 静态页面。测试服务器使用 `127.0.0.1` 上的空闲端口提供 H5 示例和构建产物。使用 `pnpm run test:e2e --ui` 交互调试。测试失败时，可在启动日志所示工作区的 `.artifacts/playwright/` 目录中查看 Playwright 跟踪文件。

| 项目                                                          | 输入方式                                    | 验证范围                                                   |
| ------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------- |
| `chromium-synthetic`、`firefox-synthetic`、`webkit-synthetic` | 在目标元素上分派合成事件                    | 坐标、单击、双击、长按、多指、取消、页面生命周期和组件状态 |
| `chromium-cdp`                                                | 使用 CDP 向启用触摸的 Chromium 页面注入输入 | 同一组交互，以及指针捕获、浏览器滚动和触摸策略             |

```sh
pnpm run test:e2e --project=chromium-cdp
pnpm run test:e2e --project=webkit-synthetic
pnpm run test:e2e --repeat-each=2
```

## 编写用例

从 `./fixtures.ts` 导入 `test` 和 `expect`。通过 `await drive(locator)` 获得当前项目对应的驱动器。测试结束后自动销毁。各操作按顺序等待完成，同一页面的 CDP 输入共享触点状态，一次使用一个驱动器。

[Playwright 驱动、坐标与计时](https://one-touch.ntnyq.dev/zh/packages/test-utils) · [浏览器测试说明](https://one-touch.ntnyq.dev/zh/develop/monorepo#browser-tests)
