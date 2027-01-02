# 仓库内部浏览器测试

[English](README.md) · 简体中文

从仓库根目录运行。首次使用或升级 Playwright 后安装对应的浏览器。

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm run test:e2e
```

`pnpm run test:e2e` 在临时工作区构建各包和 VitePress 静态页面。测试服务器使用 `127.0.0.1` 上的空闲端口提供 H5 示例和构建产物。使用 `pnpm run test:e2e --ui` 交互调试。测试失败时，可在启动日志所示工作区的 `.artifacts/playwright/` 目录中查看 Playwright 跟踪文件。

运行 `pnpm run test:e2e e2e/webview.spec.ts` 验证微信 WebView 页面。该命令使用工作区构建的页面，完整的 `pnpm run test` 使用发布包构建的页面。浏览器验证合成笔事件、长按、菜单默认行为和横向拖动，Chromium CDP 另测纵向滚动。微信内的系统菜单与真实触控笔需在设备上复测。

| 项目                                                          | 输入方式                                    | 验证范围                                                   |
| ------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------- |
| `chromium-synthetic`、`firefox-synthetic`、`webkit-synthetic` | 在目标元素上分派合成事件                    | 坐标、单击、双击、长按、多指、取消、页面生命周期和组件状态 |
| `chromium-cdp`                                                | 使用 CDP 向启用触摸的 Chromium 页面注入输入 | 同一组交互，以及指针捕获、浏览器滚动和触摸策略             |

```sh
pnpm run test:e2e --project=chromium-cdp
pnpm run test:e2e --project=webkit-synthetic
pnpm run test:e2e --repeat-each=2
```

## Playground 无障碍测试

运行 `pnpm run test:e2e playgroundAccessibility.spec.ts`。测试使用 axe-core 扫描英文浅色页面和中文深色页面，覆盖控件展开和录制无效等状态，并通过 Playwright 检查角色、描述、可聚焦操作和状态消息。使用屏幕阅读器人工复核连续缩放、逐帧切换、删除后撤销时的播报时机。

### Safari 与 VoiceOver 复测

在 Safari 中打开中文 Playground，启用 VoiceOver 和字幕面板。按 Tab 移动键盘焦点，用 Control + Option + 空格键激活按钮。

1. 放大图片后重新聚焦预览区，核对图片名称、缩放比例和偏移量。轮播切到第二张后重新聚焦，核对“落日灯塔”和“2 / 3”。
2. 在“滑动删除”中删除首项，再撤销。操作说明应在选择场景时读出。删除后焦点应落在下一项，撤销后应回到恢复项。
3. 将“录制 JSON”留空并按 Enter，载入示例。用滑块切到第 4 帧，按 Tab 和 Shift + Tab 分别聚焦前后两个按钮。核对滑块和按钮均读出“4 / 6”和“120 ms”。切换焦点后仍读出旧帧号时，检查按钮的 `aria-describedby` 是否随当前帧更新。

## 编写用例

从 `./fixtures.ts` 导入 `test` 和 `expect`。通过 `await createGestureDriver(locator)` 获得当前项目对应的驱动器。测试结束后自动销毁。各操作按顺序等待完成，同一页面的 CDP 输入共享触点状态，一次使用一个驱动器。

[Playwright 驱动、坐标与计时](https://one-touch.ntnyq.dev/zh/packages/test-utils) · [浏览器测试说明](https://one-touch.ntnyq.dev/zh/develop/monorepo#browser-tests)
