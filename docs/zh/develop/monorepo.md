# 工作区

`packages/` 下的库均独立发布到 npm。安装 `one-touch` 可使用聚合入口和子路径，也可以直接安装所需的包，例如 `pnpm add @one-touch/core`。

## 目录结构

分组目录只用于组织源码。导入时使用包名，例如 `@one-touch/core`。

```text
packages/
├── engine/        accessibility, animation, constraints, core, ink, interactions, manager, math, path, physics, plugin, presets, recognizers, scroll, spatial
├── platforms/     dom, miniprogram, wechat
├── integrations/  angular, bindings, react, react-native, react-native-reanimated, solid, svelte, vue
├── tooling/       devtools, test-utils
└── one-touch/
```

## 包与依赖

除 `one-touch` 外，包名均为 `@one-touch/<目录名>`。下表列出直接依赖和聚合包提供的子路径。

| 目录                                                              | 职责                                         | 依赖                                                            | 聚合包入口                        |
| ----------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------- | --------------------------------- |
| [math](../packages/math.md)                                       | 点、向量、距离、角度、速度和矩阵             | 无                                                              | one-touch/math                    |
| [core](../packages/core.md)                                       | 标准输入、触点和会话                         | math                                                            | one-touch/core                    |
| [plugin](../packages/plugin.md)                                   | 插件接口和协议版本                           | core、math（仅类型）                                            | one-touch/plugin                  |
| [manager](../packages/manager.md)                                 | 注册、分派、组合与清理                       | core、plugin                                                    | one-touch/manager                 |
| [interactions](../packages/interactions.md)                       | 尺寸调整、边缘滚动和拖放目标                 | constraints、math、physics                                      | one-touch/interactions            |
| [presets](../packages/presets.md)                                 | 交互预设                                     | core、interactions、manager、math、physics、plugin、recognizers | one-touch/presets                 |
| [recognizers](../packages/recognizers.md)                         | 内置手势、阈值、事件类型和默认识别器组合     | core、manager、math、plugin                                     | one-touch/recognizers             |
| [dom](../packages/dom.md)                                         | Pointer、Touch 监听、捕获与解绑              | core、interactions                                              | one-touch/dom                     |
| [miniprogram](../packages/miniprogram.md)                         | 小程序事件处理器和平台字段差异               | core                                                            | one-touch/miniprogram             |
| [wechat](../packages/wechat.md)                                   | 微信原生手势组件、Behavior 和 WXS 变换。     | core、manager、miniprogram、recognizers                         | 无                                |
| [animation](../packages/animation.md)                             | 调度运动采样，控制动画播放。                 | 无                                                              | one-touch/animation               |
| [constraints](../packages/constraints.md)                         | 组合位置、尺寸与吸附约束。                   | math、path、physics                                             | one-touch/constraints             |
| [accessibility](../packages/accessibility.md)                     | 键盘操作、焦点管理、状态播报与减少动态效果。 | interactions, math                                              | one-touch/accessibility           |
| [scroll](../packages/scroll.md)                                   | 分配嵌套滚动位移并传递惯性。                 | physics                                                         | one-touch/scroll                  |
| [ink](../packages/ink.md)                                         | 生成压感笔迹、检测橡皮擦命中并回放。         | math、path                                                      | one-touch/ink                     |
| [spatial](../packages/spatial.md)                                 | 按点、区域或距离查询矩形。                   | math                                                            | one-touch/spatial                 |
| [path](../packages/path.md)                                       | 轨迹几何计算与采样                           | math                                                            | one-touch/path                    |
| [physics](../packages/physics.md)                                 | 边界、吸附、惯性与回弹                       | 无                                                              | one-touch/physics                 |
| [devtools](../packages/devtools.md)                               | 轨迹录制、回放、调试与性能分析               | core、manager、plugin                                           | one-touch/devtools                |
| [test-utils](../packages/test-utils.md)                           | 触点模拟与逻辑时钟                           | core、manager                                                   | 无                                |
| [bindings](../packages/bindings.md)                               | 框架共用的绑定逻辑                           | core、dom、manager、miniprogram、plugin、recognizers            | 无                                |
| [vue](../packages/vue.md)                                         | Vue 组合式函数与指令                         | bindings、dom、manager                                          | one-touch/vue                     |
| [react](../packages/react.md)                                     | React Hook                                   | bindings、dom、manager                                          | one-touch/react                   |
| [react-native](../packages/react-native.md)                       | React Native 触摸事件处理器与 Hook           | bindings、core、manager、recognizers                            | one-touch/react-native            |
| [react-native-reanimated](../packages/react-native-reanimated.md) | React Native UI 线程手势                     | physics                                                         | one-touch/react-native-reanimated |
| [angular](../packages/angular.md)                                 | Angular 响应式手势绑定                       | bindings、manager                                               | one-touch/angular                 |
| [solid](../packages/solid.md)                                     | SolidJS 响应式手势绑定                       | bindings、manager                                               | one-touch/solid                   |
| [svelte](../packages/svelte.md)                                   | Svelte 动作                                  | bindings、dom、manager                                          | one-touch/svelte                  |
| [one-touch](../packages/one-touch.md)                             | 聚合入口和子路径                             | 除 bindings、test-utils 和 wechat 外的所有包                    | one-touch                         |

### 依赖边界

- 各包只能通过工作区包名引用下层包，禁止跨包引用 src 文件或从聚合包反向导入。示例只使用公开路径。
- plugin 维护类型和协议版本，manager 执行协议与组合规则，recognizers 提供内置插件和预设。
- 根入口的 `createGesture` 负责装配默认识别器。`one-touch/core` 的 `createSession` 负责跟踪触点。示例验证两者共有的 feed、取消和销毁行为。低层入口不加载内置识别器。
- Taro React、Taro Vue 和 uni-app 优先在 examples 下单独验证编译器与事件绑定。只有出现无法由现有处理器覆盖的平台差异时才增加适配包。测试工具单独发布为 `@one-touch/test-utils`。

## 构建与发布

1. 直接依赖通过 `workspace:*` 声明。各包使用 tsdown 独立构建。pnpm 打包时按 `publishConfig` 将源码入口替换为编译后的 JavaScript 和类型声明，并把工作区依赖转换为确切版本。
2. 在根目录执行 `pnpm run release` 统一升级各库版本。发布工作流核对所有包的版本与 Git 标签，再按依赖顺序发布。根目录、文档和示例保持私有。

## 验证

运行 `pnpm run release:check` 检查源码、文档、压缩包和示例，按变更风险追加性能基准或双端真机验收。详见[发布检查与真机验收](release.md)。

执行 `pnpm run test:contracts` 运行技能示例并核对双语导出列表。CI 还通过 `pnpm run test:packages` 对照同一份 API 清单检查打包后的运行时入口与类型声明。

### API 参考 {#api-reference}

同步修改 `docs/api/` 和 `docs/zh/api/` 下的同名文件。新增主题时，在 `docs/.vitepress/api.ts` 中登记。参照 [createPan()](../api/recognizers-pan.md#create-pan) 编写标题、摘要、导入路径、类型签名、示例和源码链接。修改标题时保留原有锚点，确保已有书签仍能定位到对应章节。

- `pnpm run test:contracts` 对照公开 API 快照检查导入路径和导出名称，核对中英文签名，并检查 [API 总览](../guide/api.md#公开入口)的历史锚点。
- `pnpm run typecheck` 使用打包后的类型声明检查示例。每个示例需要独立导入所用的 API。
- `pnpm run docs:build` 核对构建后的索引与详情页标题，并检查指向详情页和总览页的章节链接。
- `pnpm run test:e2e e2e/apiReference.spec.ts` 检查筛选、书签定位、窄屏布局和主题切换。

## 浏览器测试 {#browser-tests}

从仓库根目录运行 `pnpm run test:e2e`。当前测试覆盖主文档。精确到毫秒的阈值断言放在单元测试中。

- 合成事件直接送达指定元素，浏览器不会据此执行原生滚动。CDP 按坐标命中元素，浏览器自行分配指针编号。部分抬指时向 Chromium 传入离开的触点，最后一指离开时发送空列表。升级浏览器后需复查该行为。
- 节点替换会中断已有手势。合成的 `pagehide` 验证页面处理逻辑。真机触摸和浏览器往返缓存仍需独立验证。

测试通过公开入口 `@one-touch/test-utils/playwright` 使用驱动器。`e2e/fixtures.ts` 仅供仓库测试使用。Playwright 只声明在工作区根目录的开发依赖中。
