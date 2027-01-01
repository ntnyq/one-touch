# one-touch-press-counter

将 [`templates/press-counter`](https://github.com/ntnyq/one-touch/tree/main/templates/press-counter) 复制到工作区外。模板是独立的 ESM 包，仅使用公开入口，无需工作区别名、全局事件声明或共享 TypeScript 配置。

## 运行示例

在仓库根目录运行以下命令。发布测试把当前 OneTouch 包打成 tarball，在临时作者项目安装后构建插件，再将插件的 tarball 安装到另一个消费端项目。两个项目都运行相同的类型检查、示例和七项协议测试。

```sh
pnpm run test:packages -t "external plugin"
```

独立开发时，在复制出的目录执行以下命令。依赖源需要提供下表中的包版本。验证尚未发布的版本时，先在仓库根目录运行 `pnpm run release:pack`，再通过独立项目的 `pnpm-workspace.yaml` 中的 `overrides` 将 OneTouch 直接和间接依赖指向 `.artifacts/tarballs/` 中对应的 `file:` 归档。

```sh
pnpm install
pnpm run build
pnpm run typecheck
pnpm test
pnpm pack
```

`tests/example.mjs` 输出 `2 25`。延迟从 24.5 毫秒向上取整到 25 毫秒，额外计分插件使本次按压计两分。

```js
import assert from 'node:assert/strict'
import { createPluginTester } from '@one-touch/test-utils'
import { bonus, counter, pulse } from 'one-touch-press-counter'

const tester = createPluginTester([pulse, bonus, counter], {
  pulse: {
    delayMs: 24.5,
  },
})

tester.press()
tester.advance(25)
tester.assertEvents(['pulseReady', 'counted'])
const { count, delayMs } = tester.assertEvent('counted')

assert.equal(tester.gesture.extensions.counter.read(), count)
assert.equal(count, 2)
assert.equal(delayMs, 25)
console.log(count, delayMs)
tester.destroy()
```

## 入口与声明

- 从 `@one-touch/plugin` 导入 `definePlugin` 声明三个插件。`pulse` 和 `counter` 用事件字典声明局部载荷，`bonus` 使用空事件数组 `events: []`，只提供扩展。
- `src/index.ts` 导出 `pulse`、`bonus`、`counter` 和 `SUPPORTED_PROTOCOLS`。`package.json` 的 `exports["."]` 将 `types` 指向 `dist/index.d.ts`，将 `import` 指向 `dist/index.js`。源码用 `.js` 后缀引用相对模块，TypeScript 生成声明和 ESM。
- `pulse` 在 `resolveOptions` 中校验 `delayMs`，默认 100 毫秒。首个触点提前抬起或会话取消时停止任务，即使其他触点仍在屏幕上。`onReset` 和 `onDispose` 清除定时器引用。`pulseReady` 通过 `event<number>()` 声明载荷。
- `counter` 订阅必需插件 `pulse`，读取可选插件 `bonus` 的扩展。使用模板导出的同一个对象，先注册提供方。省略 `bonus` 时每次计一分。仅提供扩展的插件用 `events: []`。每次安装在 `setup` 内创建独立状态。
- 应用从 `@one-touch/manager` 导入 `createManager`，使用 `createManager({ plugins: [pulse, bonus, counter], options: { pulse: { delayMs: 25 } } })`。通过 `manager.subscribe('counted', listener)` 接收计数，通过 `manager.extensions.counter.read()` 读取状态。更新配置后重新读取扩展，卸载时调用 `manager.destroy()`。

## 兼容性记录

| 插件                            | 管理器                     | 插件 SDK                  | 测试工具                      | 协议 | 验证结果                                       |
| ------------------------------- | -------------------------- | ------------------------- | ----------------------------- | ---- | ---------------------------------------------- |
| `one-touch-press-counter@0.1.0` | `@one-touch/manager@0.0.1` | `@one-touch/plugin@0.0.1` | `@one-touch/test-utils@0.0.1` | 1    | 独立安装、组合安装、NodeNext 和 Bundler 均通过 |
| 同一模板的模拟错误注册          | 0.0.1                      | 0.0.1                     | 0.0.1                         | 2    | 在任何 `setup` 之前拒绝                        |

模板用 `peerDependencies` 指定宿主提供的管理器与插件 SDK 版本，用 `devDependencies` 固定开发依赖及 TypeScript 7.1.2。协议号独立于 npm 版本。`SUPPORTED_PROTOCOLS` 明确列出已验证的协议，模块加载时检查 SDK 的 `PLUGIN_PROTOCOL`。管理器还会校验每个注册对象的 `protocol`。扩大兼容范围前逐个验证新组合并更新表格。

## 调试与发布检查

1. 查看 `manager.getPlugins()` 中的 `meta.version` 和 `protocol`，通过 `getDependencyGraph()` 检查依赖顺序，通过 `getPluginOptions('pulse').resolved` 确认延迟。需要定位耗时时，同时传入 `trace` 和 `lifecycleNow`。
2. 复用 `tests/protocol.mjs` 的 `testProtocol`。默认测试假设提供方按下后有一个定时器，消费方需要该提供方和一个可选依赖。按插件行为调整 `checkTimerCleanup`。`counter.test.mjs` 另行验证载荷、安装失败回滚、重新安装及旧订阅隔离。
3. 修改包名时同步替换测试中的自引用和清单导入。发布前同步 `package.json` 的版本与 `PLUGIN_VERSION`，核对 `pnpm pack` 的归档清单。归档应包含入口、所有内部 ESM 模块、声明文件和双语说明。
4. 在空项目安装插件归档、宿主依赖、测试工具和 TypeScript，复制 `tests/` 及测试脚本，复跑 `pnpm run typecheck` 和 `pnpm test`。类型检查分别使用 NodeNext 和 Bundler，覆盖正确的事件载荷、扩展返回值以及无效事件和依赖顺序。确认包名、许可证与发布权限后再发布。
