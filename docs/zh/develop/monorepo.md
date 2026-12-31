# 工作区

`packages/` 下的库均独立发布到 npm。安装 `one-touch` 可使用聚合入口和子路径，也可以直接安装所需的包，例如 `pnpm add @one-touch/core`。

## 目录结构

分组目录只用于组织源码。导入时使用包名，例如 `@one-touch/core`。

```text
packages/
├── engine/        core, manager, math, physics, plugin, recognizers
├── platforms/     dom, miniprogram
├── integrations/  bindings, react, vue
├── tooling/       devtools, test-utils
└── one-touch/
```

## 包与依赖

除 `one-touch` 外，包名均为 `@one-touch/<目录名>`。下表列出直接依赖和聚合包提供的子路径。

| 目录        | 职责                                     | 依赖                                                 | 聚合包入口            |
| ----------- | ---------------------------------------- | ---------------------------------------------------- | --------------------- |
| math        | 点、向量、距离、角度、速度和矩阵         | 无                                                   | one-touch/math        |
| core        | 标准输入、触点和会话                     | math                                                 | one-touch/core        |
| plugin      | 插件接口和协议版本                       | core、math（仅类型）                                 | one-touch/plugin      |
| manager     | 注册、分派、组合与清理                   | core、plugin                                         | one-touch/manager     |
| recognizers | 内置手势、阈值、事件类型和默认识别器组合 | core、math、plugin、manager                          | one-touch/recognizers |
| dom         | Pointer、Touch 监听、捕获与解绑          | core                                                 | one-touch/dom         |
| miniprogram | 小程序事件处理器和平台字段差异           | core                                                 | one-touch/miniprogram |
| physics     | 边界、吸附、惯性与回弹                   | 无                                                   | one-touch/physics     |
| devtools    | 轨迹录制、回放与调试                     | core、manager                                        | one-touch/devtools    |
| test-utils  | 触点模拟与逻辑时钟                       | core、manager                                        | 无                    |
| bindings    | 框架共用的绑定逻辑                       | core、dom、manager、miniprogram、plugin、recognizers | 无                    |
| vue         | Vue 组合式函数与指令                     | bindings、dom、manager                               | one-touch/vue         |
| react       | React Hook                               | bindings、dom、manager                               | one-touch/react       |
| one-touch   | 聚合入口和子路径                         | 除 bindings 和 test-utils 外的各库                   | one-touch             |

### 依赖边界

- 各包只能通过工作区包名引用下层包，禁止跨包引用 src 文件或从聚合包反向导入。示例只使用公开路径。
- plugin 维护类型和协议版本，manager 执行协议与组合规则，recognizers 提供内置插件和预设。
- 根入口的 createGesture 负责装配默认识别器。现有 `one-touch/core` 的 createGesture 保留基础会话功能。示例验证两者共有的 feed、取消和销毁行为。低层入口不加载内置识别器。
- Taro React、Taro Vue 和 uni-app 优先在 examples 下单独验证编译器与事件绑定。只有出现无法由现有处理器覆盖的平台差异时才增加适配包。测试工具单独发布为 `@one-touch/test-utils`。

## 构建与发布

1. 直接依赖通过 `workspace:*` 声明。各包使用 tsdown 独立构建。pnpm 打包时按 `publishConfig` 将源码入口替换为编译后的 JavaScript 和类型声明，并把工作区依赖转换为确切版本。
2. 在根目录执行 `pnpm run release` 统一升级各库版本。发布工作流核对所有包的版本与 Git 标签，再按依赖顺序发布。根目录、文档和示例保持私有。

## 验证

运行 `pnpm run release:check` 检查源码、文档、压缩包、示例和两端真机记录。详见[发布检查与真机验收](release.md)。

执行 `pnpm run test:contracts` 运行技能示例并核对双语导出列表。CI 还通过 `pnpm run test:packages` 对照同一份 API 清单检查打包后的运行时入口与类型声明。

## 浏览器测试 {#browser-tests}

从仓库根目录运行 `pnpm run test:e2e`。当前测试覆盖主文档。精确到毫秒的阈值断言放在单元测试中。

- 合成事件直接送达指定元素，浏览器不会据此执行原生滚动。CDP 按坐标命中元素，浏览器自行分配指针编号。部分抬指时向 Chromium 传入离开的触点，最后一指离开时发送空列表。升级浏览器后需复查该行为。
- 节点替换会中断已有手势。合成的 `pagehide` 验证页面处理逻辑。真机触摸和浏览器往返缓存仍需独立验证。

测试通过公开入口 `@one-touch/test-utils/playwright` 使用驱动器。`e2e/fixtures.ts` 仅供仓库测试使用。Playwright 只声明在工作区根目录的开发依赖中。
