# one-touch-press-counter

按压计数插件使用 OneTouch 的公开入口，示例包含延迟触发、额外计分和依赖校验。

```sh
pnpm install
pnpm run build
pnpm run typecheck
pnpm test
pnpm pack
```

`tests/example.test.ts` 使用 Vitest 验证计分和延迟。延迟从 24.5 毫秒向上取整到 25 毫秒，额外计分插件使本次按压计两分。

```ts
import { createPluginTester } from '@one-touch/test-utils'
import { bonus, counter, pulse } from 'one-touch-press-counter'
import { expect, test } from 'vitest'

test('rounds the delay up and applies bonus points', () => {
  const tester = createPluginTester([pulse, bonus, counter], {
    pulse: {
      delayMs: 24.5,
    },
  })

  tester.press()
  tester.advance(25)
  tester.assertEvents(['pulseReady', 'counted'])
  const { count, delayMs } = tester.assertEvent('counted')

  expect(tester.gesture.extensions.counter.read()).toBe(count)
  expect(count).toBe(2)
  expect(delayMs).toBe(25)
  tester.destroy()
})
```

## 入口与声明

- 从 `@one-touch/plugin` 导入 `definePlugin` 声明三个插件。`pulse` 和 `counter` 用事件字典声明局部载荷，`bonus` 使用空事件数组 `events: []`，只提供扩展。
- `src/index.ts` 导出 `pulse`、`bonus`、`counter` 和 `SUPPORTED_PROTOCOLS`。`package.json` 的 `exports["."]` 将 `types` 指向 `dist/index.d.ts`，将 `import` 指向 `dist/index.js`。源码用 `.js` 后缀引用相对模块，TypeScript 生成声明和 ESM。
- `pulse` 在 `resolveOptions` 中校验 `delayMs`，默认 100 毫秒。首个触点提前抬起或会话取消时停止任务，即使其他触点仍在屏幕上。`onReset` 和 `onDispose` 清除定时器引用。`pulseReady` 通过 `event<number>()` 声明载荷。
- `counter` 订阅必需插件 `pulse`，读取可选插件 `bonus` 的扩展。使用模板导出的同一个对象，先注册提供方。省略 `bonus` 时每次计一分。仅提供扩展的插件用 `events: []`。每次安装在 `setup` 内创建独立状态。
- 应用从 `@one-touch/manager` 导入 `createManager`，使用 `createManager({ plugins: [pulse, bonus, counter], options: { pulse: { delayMs: 25 } } })`。通过 `manager.subscribe('counted', listener)` 接收计数，通过 `manager.extensions.counter.read()` 读取状态。更新配置后重新读取扩展，卸载时调用 `manager.destroy()`。

## 兼容性记录

| 插件                            | 管理器                                     | 插件 SDK                                  | 测试工具                                      | 协议 | 验证结果                                       |
| ------------------------------- | ------------------------------------------ | ----------------------------------------- | --------------------------------------------- | ---- | ---------------------------------------------- |
| `one-touch-press-counter@0.1.0` | `@one-touch/manager@__ONE_TOUCH_VERSION__` | `@one-touch/plugin@__ONE_TOUCH_VERSION__` | `@one-touch/test-utils@__ONE_TOUCH_VERSION__` | 1    | 独立安装、组合安装、NodeNext 和 Bundler 均通过 |
| 同一模板的模拟错误注册          | `__ONE_TOUCH_VERSION__`                    | `__ONE_TOUCH_VERSION__`                   | `__ONE_TOUCH_VERSION__`                       | 2    | 在任何 `setup` 之前拒绝                        |

模板用 `peerDependencies` 指定宿主提供的管理器与插件 SDK 版本。OneTouch 依赖与脚手架版本一致。创建项目时，脚手架通过 npm Registry API 查询 `@types/node`、`typescript`、`vite` 和 `vitest` 的最新版本，并将 `^1.2.3` 形式的版本范围写入 `devDependencies`。查询失败时，该工具使用构建脚手架时仓库安装的版本，保留 `^` 前缀。提交锁文件后，后续安装会沿用已解析的版本。协议号独立于 npm 版本。`SUPPORTED_PROTOCOLS` 明确列出已验证的协议，模块加载时检查 SDK 的 `PLUGIN_PROTOCOL`。管理器还会校验每个注册对象的 `protocol`。扩大兼容范围前逐个验证新组合并更新表格。

## 调试与发布检查

1. 查看 `manager.getPlugins()` 中的 `meta.version` 和 `protocol`，通过 `getDependencyGraph()` 检查依赖顺序，通过 `getPluginOptions('pulse').resolved` 确认延迟。需要定位耗时时，同时传入 `trace` 和 `lifecycleNow`。
2. 参考 `tests/protocol.test.ts`。默认测试假设提供方按下后有一个定时器，消费方需要该提供方和一个可选依赖。`counter.test.ts` 另行验证载荷、安装失败回滚、重新安装及旧订阅隔离。
3. 修改包名时同步替换测试中的自引用和清单导入。发布前同步 `package.json` 的版本与 `PLUGIN_VERSION`，核对 `pnpm pack` 的归档清单。归档应包含入口、所有内部 ESM 模块、声明文件和双语说明。
4. 在空项目安装插件归档、宿主依赖、测试工具、Vite、Vitest、Node 类型和 TypeScript，复制 `tests/` 及测试脚本，复跑 `pnpm run typecheck` 和 `pnpm test`。类型检查分别使用 NodeNext 和 Bundler，覆盖正确的事件载荷、扩展返回值以及无效事件和依赖顺序。确认包名、许可证与发布权限后再发布。
