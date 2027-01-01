# 发布检查与兼容性

工作区内所有发布包使用同一版本。[API 参考](../guide/api.md)列出了根入口和子路径。使用 ESM 导入，并选择支持包 `exports` 的解析方式，例如 TypeScript 的 `NodeNext` 或 `Bundler`。直接依赖的各个 `@one-touch/*` 包与 `one-touch` 保持同一版本，使插件声明和注册使用同一份类型定义。

## 1.x 兼容性承诺

从 v1.0.0 起，兼容性覆盖每个发布包通过 `exports` 公开的入口、具名导出、类型签名、插件扩展协议，以及文档规定的默认值、事件顺序和取消、重置、销毁行为。源码路径、构建分块文件名和示例内部函数不在承诺范围内。宿主与设备支持范围见[兼容矩阵](compatibility.md)。

- 补丁版本修复偏离文档的行为。发布说明列出受影响的输入和修复前后的事件序列。
- 次版本可新增入口、按需注册的识别器和可选参数。省略新增参数时保留原有行为。弃用时标记 `@deprecated`，列出替代写法，并在 1.x 中保留原有调用方式。
- 移除或重命名入口和成员、收窄有效输入、增加必填参数、改变约定的默认行为或提高最低宿主版本，均留到下一主版本，并提供迁移示例。

发布测试检查 `one-touch/core` 和 `@one-touch/core` 的 `createSession` 及 `CoreGestureOptions`，并确认根入口的 `createGesture` 仍使用默认识别器。

## 检查候选版本

使用 Node.js LTS 和仓库指定的 pnpm 版本，在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm run release:check
```

无真机时可单独运行 `pnpm run release:local`，依次执行格式检查、代码规范检查、类型检查、构建、单元测试、发布包与示例回归、文档构建。`pnpm run release:check` 在本地检查通过后继续运行 `pnpm run release:devices`。两条命令均保留当前版本和标签，不向 npm 发布。

单独运行 `pnpm run release:pack` 可用同一批压缩包验证运行时导出、示例和类型声明。检查通过后，脚本将 各包的压缩包和按依赖顺序排列的 `SHA256SUMS` 写入 `.artifacts/tarballs/`。标签触发的发布流程仍会重新打包。

| 检查项   | 验证内容                                                                                                                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 压缩包   | pnpm 打包当前构建产物。每个包包含中英文 README、许可证和公开入口。工作区依赖指向本次发布的确切版本。                                                                                                                            |
| API      | tsnapi 对照各包的 `__snapshots__/tsnapi/` 快照检查所有入口的运行时导出和类型声明。Node.js 先加载跨平台入口，再链接框架依赖。                                                                                                    |
| 声明文件 | `.artifacts/runs/run-*/.artifacts/release-types` 下的消费项目使用解压后的包，关闭路径映射，设置 `skipLibCheck: false`。分别用 `NodeNext` 和 `Bundler` 检查同一批入口。跨平台项目只加载 ES2023 类型，框架项目额外加载 DOM 类型。 |
| 示例     | Rolldown 构建原生 JavaScript、H5、微信小程序、微信与抖音小游戏、共享平台页面、Taro React、Taro Vue 和 uni-app 示例。运行原生示例中的断言。平台全局类型由独立 TypeScript 项目检查。                                              |
| 文档     | 测试核对中英文导出名称。TypeScript 检查各包 README 中的示例，包括 TSX 和 Vue setup 脚本。Vue 单文件组件编译器检查模板。                                                                                                         |

调整 API 时，在仓库根目录执行 `pnpm run api:update`，审核并提交快照差异，同步更新中英文文档及消费项目回归用例。确认需要引入破坏性变更时，执行 `TSNAPI_ALLOW_BREAKING=1 pnpm run api:update`。移除成员时，注明原名称、替代导入路径和行为差异。

执行 `pnpm run test:packages` 时还会调用 Taro 和 uni-app 编译器并检查微信产物。[本地模拟器回归](compatibility.md)单独使用 `pnpm run test:simulator`，需要登录微信开发者工具。

## 真机验收

`pnpm run test:packages` 从压缩包构建微信测试页，检查两种滚动绑定，并用模拟宿主验证隐藏、取消、卸载、重新挂载及清空后旧回调的隔离。发布负责人在打标签前按[真机回归步骤](compatibility.md#微信-ios-与-android-真机回归)分别完成 iOS 与 Android 验收，保留每台设备的记录。

| 检查项         | 通过条件                                                                   | 归档内容                                                                          |
| -------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 滚动与双指换指 | A 可滚动、B 拦截移动，横拖无误点击，换指时矩阵连续                         | 录屏、两区滚动距离和输入轨迹                                                      |
| 系统切后台     | 长按识别前切后台，恢复后无延迟回调                                         | 隐藏和取消次数、恢复前后的计数                                                    |
| 组件卸载       | 按住时卸载并重挂载三轮，重新进入页面两次，无重复分派                       | 每轮点击、长按和移除计数                                                          |
| 性能           | 同机基线与候选各三轮有效样本，复核处理耗时、更新频率、回调 P95、掉帧和内存 | 两份 JSONL、`pnpm run bench:wechat baseline.jsonl candidate.jsonl` 输出和性能报告 |

每条记录填写日期、测试人、基线与候选提交号、设备及运行环境、场景、预期与实测、结论、证据链接和关联问题。结果使用「通过」「失败」「待测」。缺少设备或可比基线时保留待测。功能失败或性能持续退化时暂停打标签，复测并记录原因和处理结论。性能对比脚本只输出差值，发布负责人结合相同负载下的多轮数据判定。

## 真机报告与发布条件

### 真机自动回放

iOS 和 Android 分别选择手工采样或真机自动回放。同一平台只使用一种方式。模拟器记录不能用于真机验收。自动回放使用真机微信、程序触点和实际系统切换，检查两区横拖与滚动偏移。手指纵向滚动冲突、物理刷新率和内存需另测。未采集的指标明确标注。

按仓库 `verification/wechat/ios/replay.json` 的结构准备当前平台的实测数据。记录设备环境、两版构建标识、逐轮断言和各场景实测值。B 为基线，C 为候选。预热后按 BCCBBC 和 CBBCCB 各跑一组。每轮约 10 秒，B 区每秒输入 60 次，共移动 600 次、约 2,000 px，完成 598 次更新。每版取六轮中位数。

将两组结果截图 `forward.png`、`reverse.png`，以及 `scroll.png`、`background.png`、`gestures.png`、`game.png` 和 `replay.json` 放在同一个临时目录。核查截图中的构建号、平台、数据和隐私信息后导入。

```sh
pnpm run device:collect ios replay /path/to/replay.json
```

导入命令校验数据，复制六张截图，生成待复核的 `review.json`。保留 `mode`、`sampleId`、`targetHz` 和证据文件名，填写复核身份、日期、渲染模式和六项结果。复核身份需注明自动化工具或实际复核人。`targetHz` 是输入频率。替换截图或数据后必须重新导入并复核。两端使用同一个基线构建。

### 手工采样

按[采集与导入步骤](compatibility.md#导入真机记录)准备两端数据。每个平台导入第二组样本后，命令在 `verification/wechat/ios/` 或 `verification/wechat/android/` 生成 `review.json`。保留自动生成的 `sampleId`，填写复核人代号 `reviewer`、日期 `date`（YYYY-MM-DD）、渲染模式 `renderer` 和屏幕刷新率 `refreshHz`。

### 检查两端结果

每次成功导入后，终端会显示保存路径并更新两端报告。打开 `.artifacts/wechat/report.md`，按平台查看缺少的文件、复核文件路径、六项场景状态和性能差值。在对应的 `review.json` 中填写实测结果，执行 `pnpm run device:report` 刷新。更换样本须重新复核，导入不会自动将场景标为通过。

逐项填写 `scenarios` 下的滚动 `scroll`、切后台 `background`、卸载重挂载 `remount`、双指换指 `replacement`、小游戏 `game` 和性能 `performance`。每项使用 `status` 标记 `pending`、`fail` 或 `pass`。通过时须填写实测现象 `observation` 和可复核的证据位置 `evidence`。性能项记录基线与候选提交号、负载、帧率、掉帧、内存和差异结论。小游戏单独验证后台恢复、重新进入、监听器清理和帧率。

```sh
pnpm run device:report
pnpm run release:devices
```

- `device:report` 在 `.artifacts/wechat/` 写入 `report.md` 与 `report.json`。前者汇总环境、各指标中位数和差值，后者包含复核详情。缺少样本时仍生成待测报告。
- `release:devices` 从样本重新生成报告。缺少任一平台、样本无效、源码或样本标识不匹配、场景未全部通过时返回非零退出码。复核人负责检查证据和性能变化。
- 提交前检查每个平台的 `review.json`，以及手工采样的两份 JSONL 或自动回放的数据和截图。仅提交允许公开的设备信息和证据引用，移除个人信息、密钥和带鉴权参数的链接。原始录屏和性能文件单独保管。
- 日常 CI 运行自动化测试。本地 `release:check` 在升级版本前检查真机记录。标签工作流从已提交的两端验收记录重新检查，将摘要写入 GitHub Actions，检查失败时停止发布。

微信小程序与小游戏已通过[模拟器回归](compatibility.md)，构建 `ae8f71f` 已归档 iOS 和 Android 真机自动回放结果。当前构建通过验收后，在已审核的分支执行 `pnpm run release`，检查并统一升级各包版本。推送对应的 `v<版本号>` 标签后，发布工作流核对各包版本与标签，重新执行检查，通过后发布到 npm。若检查失败，修复候选版本并重新验证。

单元测试执行生成的 Vitest 文件，并用相同轨迹对比 TypeScript、UTS 和 WXS。发布包检查逐字节核对两个平台文件。浏览器测试覆盖小数滚动、调试器配置、两个 WebGL 对象、缩放、旋转和取消。上下文恢复测试依赖 `WEBGL_lose_context` 扩展。缺少 WebGL 时检查降级提示。
