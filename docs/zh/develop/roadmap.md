# one-touch 开发规划

目标是在原生小程序、移动 Web 和跨端框架中复用同一套手势逻辑。首批场景包括图片预览、画布编辑和普通组件。当前接口见 [API 参考](../guide/api.md)。第十阶段已加入自动化发布检查，v0.0.1 已发布，真机验收待完成。

第五阶段的[插件接口](plugin-api.md)与[扩展协议](plugin-protocol.md)分别维护，组合示例见[手势组合](../guide/composition.md)。

## 包结构

采用 pnpm workspace 管理各库，统一版本并独立发布到 npm。可安装聚合包 `one-touch` 或按需安装 `@one-touch/*`。详见[工作区](monorepo.md)。

核心包依赖 `@one-touch/math`，声明文件可在没有 DOM 类型的项目中使用。根入口提供常用功能，低层入口允许应用显式选择识别器。按需引入的效果通过打包样例验证。

输入经过标准化和触点跟踪后形成帧，管理器将帧分派给识别器，再按组合规则向业务层发出事件。平台负责事件传播、滚动策略和渲染。核心不访问 window、document 或小程序全局对象。

## 开发顺序与验收

| 阶段       | 工作                                             | 验收重点                                                             |
| ---------- | ------------------------------------------------ | -------------------------------------------------------------------- |
| 第一阶段   | 标准输入、会话、触点跟踪、类型、基础数学         | 无 DOM 编译，数组换序、抬指、取消和实例隔离                          |
| 第二阶段   | tap、singleTap、doubleTap、longPress、pan、swipe | 可控时钟验证点击互斥、移动阈值、长按取消和速度                       |
| 第三阶段   | pinch、rotate、twoFingerPan、transform           | 单双指切换、替换触点、重合、跨 ±180° 和多圈旋转                      |
| 第四阶段   | 微信原生、H5、Taro React/Vue、uni-app Vue 3      | 同一组轨迹在各端输出一致，真机验证滚动冲突与卸载                     |
| 第五阶段   | 组合规则、createManager、defineRecognizer        | 冲突结果确定，类型仅允许已注册事件                                   |
| 第六阶段   | Vue Composable、指令与 React Hook                | 多实例、重新渲染、卸载、SSR 导入                                     |
| 第七阶段   | 录制、回放、调试                                 | 真机轨迹转为 Vitest 用例，变速与即时回放识别结果一致                 |
| 第八阶段   | 进阶手势和独立物理模块                           | 拖动排序、单手缩放、越界回弹、惯性停止                               |
| 第九阶段   | 扩展平台、基准、文档                             | 记录设备、基础库和框架版本，公布兼容矩阵                             |
| 第十阶段   | 稳定 API 和发布                                  | 声明文件、包导出、示例构建和真机回归通过                             |
| 第十一阶段 | 基础交互增强                                     | 验证拖动主轴、方向锁定、松手速度、按识别器启停、动态配置和定时器清理 |
| 第十二阶段 | 交互示例与真机回归                               | 在 Playground 中验证图片预览、轮播、抽屉和滑动删除，收录真机轨迹     |
| 第十三阶段 | 视口与运动控制                                   | 验证缩放中心、边界约束、惯性吸附、回弹和再次触摸中断动画             |
| 第十四阶段 | 嵌套手势与滚动                                   | 验证跨管理器优先级、滚动冲突和边界移交                               |
| 第十五阶段 | 可视化调试                                       | 逐帧回放轨迹，对比配置与版本，生成回归测试                           |
| 第十六阶段 | 平台与输入扩展                                   | 根据真机测量评估 WXS，验证触控笔、触控板和更多平台                   |

第十二阶段已在 [Playground](../guide/playground.md) 提供图片预览、轮播、底部抽屉和滑动删除。自动化测试覆盖缩放边界、方向判断、松手切换、取消与卸载。微信真机轨迹按[兼容矩阵](compatibility.md)单独收录。

第十一阶段已支持[拖动意图和速度](../packages/recognizers.md)、[运行时启停和动态配置](../packages/manager.md)。`updateOptions()` 在配置变化时取消会话并清理定时器。从本阶段起，持续在微信 iOS 和 Android 真机验证原生滚动、取消和卸载，将轨迹纳入回归测试。在[兼容矩阵](compatibility.md)记录设备与版本，测量事件转发延迟、每秒 setData 次数和渲染帧率。第十阶段的发布验收独立推进。

第六阶段提供 [Vue 组合式函数与指令](../packages/vue.md)和 [React Hook](../packages/react.md)。两个入口共用[绑定逻辑](../packages/bindings.md)，组件卸载时自动清理会话。

第七阶段提供[录制、回放与调试](../packages/devtools.md)，支持将 JSON 轨迹用于 Vitest。

第八阶段提供[进阶触摸手势](../packages/recognizers.md)、[滚轮与悬停](../packages/dom.md)和[独立物理模块](../packages/physics.md)。

第九阶段提供[平台示例与兼容矩阵](compatibility.md)和[性能基准](benchmarks.md)。

第十阶段通过[发布检查](release.md)验证各包导出、类型声明、双语示例和构建产物。

## 平台适配

- P0 微信原生通过 bindtouchstart/move/end/cancel 转发。Taro React 使用 JSX 处理器，Taro Vue 和 uni-app 使用模板事件。共享 [createTouchHandlers](../packages/miniprogram.md)，实例按组件创建，卸载时销毁。H5 的 [bindGesture](../packages/dom.md) 优先使用 Pointer Events，支持捕获、取消和 touch-action，需要时回退到 Touch Events，避免重复输入。
- P1 支付宝与抖音小程序、Mpx、微信小游戏、Canvas 和 WebGL。小游戏通过全局监听绑定并返回解绑函数。Canvas 根据容器偏移、像素比和逆矩阵映射坐标。评估微信 WXS 渲染层方案，避免每帧 setData。
- P2 快手、百度小程序、uni-app x。单独验证 UTS 编译和运行时约束。

## 质量目标

基础核心 gzip ≤ 3 KiB，常用手势合集 gzip ≤ 12 KiB，指定设备单帧处理 P95 ≤ 1 ms，核心算法覆盖率 ≥ 95%。本地结果见[性能基准](benchmarks.md)。优化前固定设备、输入轨迹、构建参数和预热次数，记录基线后逐项对比。覆盖低帧率、高频输入、异常时间戳、隐藏与销毁、定时器清理和无 DOM 类型检查。

## 设计参考

[AlloyFinger](https://github.com/AlloyTeam/AlloyFinger) 和 [wx-touch-event](https://github.com/qbright/wx-touch-event) 提供基础事件参考。[微信小程序手势库](https://github.com/wechat-miniprogram/miniprogram-gesture) 提供双指平移、单双击互斥和 WXS 接入参考。[Hammer.js](https://hammerjs.github.io/) 与 [use-gesture](https://use-gesture.netlify.app/docs/options/) 分别提供识别器组合与状态参数参考。重点扩展连续换指、复合变换、跨端回放和类型推导。

第十三至十五阶段已提供[视口运动](../packages/physics.md)、[嵌套手势协调](../packages/manager.md)和[逐帧对比与测试生成](../guide/playground.md)。

第十六阶段已提供[触控笔与触控板输入](../packages/dom.md)、微信 WXS 对照页、快手和百度小程序项目及 uni-app x 触点转发示例。设备测量与宿主验证进度见[兼容矩阵](compatibility.md)。

嵌套手势支持同帧移交剩余位移，DOM 滚动协调使用 `consumeScroll`。轨迹调试支持逐项比较矩阵和速度。微信小程序提供 `transform.wxs`，uni-app x 增加独立原生识别页，H5 增加 WebGL 交互示例。运行方式见[兼容矩阵](compatibility.md)。

第十四阶段已支持小数滚动与可选的反向移交。第十五阶段可对比自定义插件、组合规则和启停状态，并自动执行生成的测试。第十六阶段提供可配置的原生 UTS 模块、WXS 焦点和边界控制，以及支持多对象和上下文恢复的 WebGL 示例。

## 试用记录

每个宿主安排 30 分钟。分别记录首次横滑、原生纵滚、取消回滚的耗时，以及是否需要阅读源码。失败样本附版本、宿主、配置、最短输入、预期与实际事件及脱敏回放。优先处理两个独立项目共有的阻碍。三个项目中至少两个完成接入并持续使用后，再按反馈扩展示例。

[npm 已发布 v0.0.1](https://www.npmjs.com/package/one-touch/v/0.0.1)。本次输入校验与绑定修复请使用工作区构建产物试用。微信 iOS 和 Android 真机验收待完成。

## 图片预览取消接续实验

在 Playground 中双指缩放后抬起一指，剩余手指可直接继续拖动。变换识别器保留倍率并重新确定中心。DOM 绑定遇到指针取消时仍终止整场会话。

独立示例 `examples/vanilla/previewRecovery.ts` 接收完整触点快照和可选的捕获 ID。双指中的一指被取消时，宿主确认仍捕获另一指后，示例保留当前视图并取消旧会话一次。后续每次移动都传入剩余触点 ID。首次有效移动以上次映射后的位置为原点，初始速度归零，仅启用 Pan 并重新判断阈值。拖动已开始时，抬手会计入 `changedPoints` 的最后一段位移。仅抬手不会启动拖动。接续期间关闭点击、长按、滑动和惯性。

页面隐藏、意外失去捕获或嵌套手势移交时调用 `cancel()`。替指、连续取消或三指取消至两指时终止接续。回放需保留原始快照和捕获信息，核心会话的取消帧已清空活动触点。运行 `pnpm run test:unit --run previewRecovery` 查看对照用例。

## 浏览器滚动回归

Chromium CDP 已验证普通按钮在页面纵滚时取消按压，随后无误点击或延迟长按。抽屉把手采用 `pan-x pinch-zoom`，纵拖展开抽屉，横向斜滑只滚动外层容器。

## P2 接入评估

| 问题                       | 复现结果                                                                                                                                       | 当前选择                                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 能否从拖动轴推导浏览器行为 | Chromium CDP 在两个横向拖动区域回放相同双指轨迹。轮播使用 `pan-y`，视口倍率不变。侧滑列表使用 `pan-y pinch-zoom`，倍率增加且删除按钮保持禁用。 | 由页面显式指定 `touch-action`，同时验证纵滚和缩放。                                                        |
| 是否发布 CommonJS 产物     | 在三个 Node.js 版本上，CommonJS 消费端均可加载当前 ESM 包。关闭同步加载后，动态导入仍可用。                                                    | 维护 ESM 入口，记录只能同步加载 CommonJS 的宿主版本和失败项目。详见[兼容矩阵](compatibility.md#commonjs)。 |
| 是否拆分聚合包             | 默认预设可直接从 `@one-touch/recognizers` 安装，依赖从 13 个包降至 5 个（含自身）。                                                            | 保留 `one-touch/devtools` 等子路径。按[安装体积](benchmarks.md#installation)选择依赖。                     |
| 是否新增宿主适配器         | 快手、百度的生成页面可用现有处理器隔离两个实例。uni-app x 的 WebView 示例已修复拖动位移被同帧输入覆盖的问题。                                  | 继续复用触摸处理器。记录宿主与开发工具版本、事件快照和生命周期差异。                                       |
| 是否新增识别器             | 在默认预设中加入 `createMultiFingerSwipe({ pointers: 3 })` 即可识别三指左右滑。                                                                | 使用 `onMultiFingerSwipe` 的 `movement.x` 判断累计横移。测试覆盖触点换序、取消、短距离移动和下一次单击。   |

运行 `pnpm run test:unit --run bridge.test.ts preset.test.ts`、`pnpm run test:packages` 和 `pnpm run test:e2e --project chromium-cdp` 可分别复查手势与页面、打包消费端和浏览器行为。三指滑动是评估示例。后续提交需求时请附最小项目或脱敏轨迹、预期事件和实际事件。优先评估两个独立项目遇到的相同问题。
