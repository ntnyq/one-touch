# one-touch 开发规划

目标是在原生小程序、移动 Web 和跨端框架中复用同一套手势逻辑。首批场景包括图片预览、画布编辑和普通组件。当前接口见 [API 参考](../guide/api.md)。第十阶段已加入自动化发布检查，真机验收待完成。

v0.0.2 已发布，包含第 17 阶段的多指点击、长按、拖动和插件绑定。本地回归测试覆盖这些功能以及换指、取消、定时器清理和发布包导入。

[插件开发计划](../plans/plugins.md)单独编号，记录已完成的第 12 至 19 阶段。

[公开 API 重构计划](../plans/api.md)记录了已完成的十一个阶段。

第五阶段的[插件接口](plugin-api.md)与[扩展协议](plugin-protocol.md)分别维护，组合示例见[手势组合](../guide/composition.md)。

## 近期工作计划 {#near-term}

2027-01-02 按 `9fb9abb` 和本地工作区核对。先修复输入异常，再按实际启用的识别器设计浏览器策略。版本号表示建议顺序，已实现 `only` 和 `touchAction: 'compute'`。

| 目标   | 优先级 | 工作                                             | 状态                     | 验收条件                                                                                                                                                                     |
| ------ | ------ | ------------------------------------------------ | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| v0.0.4 | P0     | 触控笔离开后触点残留                             | 本地回归通过，待真机验证 | 按键从按下变为松开却只收到 `pointermove`，或拖动后仅收到 `pointerout`，且 `buttons: 0`、`relatedTarget: null` 时，清理失效触点。相同 ID 可再次按下，新 ID 不会误触多指手势。 |
| v0.0.4 | P0     | 捕获丢失、跨 iframe 和窗口失焦                   | 浏览器通过，待真机验证   | 真机记录事件顺序。区分正常跨元素移动与异常中断，按取消策略清理触点，避免重复取消和遗留监听器。                                                                               |
| v0.0.4 | P1     | React Native 局部取消                            | 本地回归通过             | 与 DOM、小程序回放同一轨迹，核对剩余触点、重新激活拖动的阈值和结束事件。                                                                                                     |
| v0.0.4 | P1     | 原生点击与拖动                                   | 浏览器回归通过           | 在现有子元素和 Shadow DOM 测试上补测轻点、拖动后误点击及键盘激活，检查 `preventClick` 只拦截目标点击一次。                                                                   |
| v0.0.4 | P1     | React 重渲染                                     | 本地回归通过             | 拖动中更新回调应保留会话。分别测试稳定和替换的 `mapPoint` 引用，核对[重建规则](../packages/react.md)。                                                                       |
| v0.0.4 | P1     | [快速开始](../guide/quick-start.md#cancellation) | 已更新                   | 示范正常抬指和系统取消的不同配置、`singleTap` 与 `doubleTap` 互斥，以及需要回滚时先 `cancel()` 再 `destroy()`。                                                              |
| v0.0.5 | P1     | 预设裁剪                                         | 已实现并测试             | `createDefaultPlugins`、`createGesture` 和框架绑定支持 `only`。省略时保留九个识别器及原顺序。验证重复项、无效名称、双击依赖和自定义插件。                                    |
| v0.0.5 | P1     | 类型与开销                                       | 已实现并测试             | 按所选识别器推导配置、事件、回调和扩展。检查类型错误用例和声明快照，分别测量运行时开销与打包体积。                                                                           |
| v0.0.6 | P1     | 浏览器策略推导                                   | 已实现并测试             | 插件声明原生行为，按启用状态和配置计算策略，显式值优先。保留现有样式恢复机制。                                                                                               |
| v0.0.6 | P1     | 滚动和缩放                                       | CDP 通过，待真机验证     | 覆盖轮播、侧滑、策略更新、嵌套滚动、图片预览、地图和页面缩放。                                                                                                               |
| v0.0.7 | P1     | [体积基准](benchmarks.md#bundles)                | 已实现并测试             | 同一构建配置下比较 gzip 和 Brotli，覆盖默认预设、DOM、显式注册和框架绑定。                                                                                                   |
| v0.0.7 | P1     | [聚合包依赖](benchmarks.md#dependencies)         | 已评估                   | 可选对等依赖减少 9 个安装包，缺少对应包时 8 个子路径无法导入。保留现有依赖。                                                                                                 |
| 持续   | P2     | [平台验证](compatibility.md#press-surface)       | 自动验证通过，待真机复测 | 已覆盖 WebView 页面、React Native 模拟中断和小程序生成脚本。待测微信系统菜单与触控笔输入，以及各宿主的滚动与切后台。                                                         |
| 持续   | P2     | [示例和长按事件](compatibility.md#hold-phases)   | 已实现并评估             | Web 与小程序共用识别逻辑。图片预览验证连续缩放、单指接续和容器缩放。长按结束与取消使用现有 longPressPan 事件。                                                               |

**v0.0.3 已发布。** [按触点取消和连续拖动](../guide/api.md#contact-cancellation)可独立配置。默认整场取消，多指后恢复拖动默认关闭。恢复时从剩余触点重新计算位移、速度和方向，重新检查激活条件，避免误触点击、长按和滑动。

**暂缓。** 保留当前取消、拖动恢复和静默销毁的默认行为。UMD、独立 CDN 构建、捕获阶段监听选项、选择器委托和新增框架绑定待有具体需求后再评估。

### 五个阶段的回归检查 {#regression-checks}

1. **输入中断**。触控笔异常离开后，用原 ID 再次按下。没有宿主窗口时直接向目标发送 `pointerout`。按触点取消时，检查另一触点仍然有效。连续触发失焦、页面隐藏和捕获丢失时，一次会话只取消一次。
2. **预设裁剪**。重排 `only` 或在省略与显式列出全部名称之间切换，保留按下状态。增删识别器后，检查事件订阅、Angular 指令输出、Solid 信号和 Svelte 操作的更新。
3. **原生行为**。更新配置失败时保留原策略。若新配置已生效，清理旧插件时抛错仍须同步新策略。清理和订阅回调都失败时，调用方收到第一个异常。
4. **体积与依赖**。用 `pnpm run size <基线检出目录>` 核对 14 个入口。基线不支持 `only` 时，`OnlyTap` 仅列当前值。用 `pnpm run test:packages --disableConsoleIntercept` 复核 npm 和 pnpm 安装结果。
5. **平台与示例**。在 WebView 页面长按触发前隐藏文档，恢复后等待超过阈值，确认旧按压没有触发长按，再次按下能正常识别。按[平台验收步骤](compatibility.md#press-surface)单独记录真机结果。

## 后续版本计划

版本号用于安排开发顺序。已合入的功能以当前分支为准，发布前按[兼容矩阵](compatibility.md)记录实际验证范围。新增识别器按需注册，保持默认预设和现有输入行为稳定。

| 阶段 | 目标版本 | 工作与验收                                                                                                                                                             |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 18   | v0.1.0   | 优先实现滑动方向、角度和多指按下时间差，再处理 DOM 输入过滤与拖动误点击。验证微信 iOS 和 Android 的滚动、取消、卸载和 WXS 延迟。                                       |
| 19   | v0.2.0   | 实现边缘拖动、按松手速度识别的轻扫、多指连续点击、拖动后停留与压感按压。验证短位移、反向移动、中断和手势竞争。                                                         |
| 20   | v0.3.0   | 复用小游戏绑定接入抖音小游戏，增加小程序 WebView、PixiJS 坐标映射、Three.js 相机与物体交互示例。验证解绑与坐标变换。                                                   |
| 21   | v0.4.0   | 优先验证 React Native，再评估 SolidJS 和 Svelte 绑定。检查组件更新、卸载与重新挂载。                                                                                   |
| 22   | v0.5.0   | 在逐帧回放基础上显示实时触点、速度、方向、识别状态、竞争结果与失败原因。提供图片预览、轮播、画布、抽屉和拖动排序预设，收集真机轨迹，统计识别耗时、分派次数和输入延迟。 |
| 23   | v1.0.0   | 明确公共 API 与兼容性承诺，完成发布包、示例和真机回归。                                                                                                                |

### 当前工作区进度

第 18 阶段已实现 `swipe.direction`、`axis`、`maxAngle`、`minDuration`、多指按下与抬起时间差，以及 DOM 的 `pointerTypes`、`preventClick`、`preventContextMenu` 和 `signal`。第 19 阶段的五个[进阶识别器](../packages/recognizers.md)已实现。第 18 阶段仍需在微信 iOS 与 Android 上检查滚动、取消、卸载和 WXS 延迟。

第 20 阶段已完成[微信 WebView 打包](compatibility.md#wechat-webview)和 PixiJS、Three.js 的 Chromium、Firefox、WebKit 回归。抖音小游戏通过打包和模拟输入回放，覆盖恢复时像素比变化。支付宝与抖音小程序已验证打包产物和页面生命周期。待在微信业务域名下加载页面，并在抖音开发者工具和真机中检查小游戏。

本轮补充以下参数，默认值和用法见 [API 参考](../guide/api.md)。

- 拖动支持分轴 `threshold`、`axisAngle`、`activationDelay`、`maxPointers`、`filterTaps` 和 `velocityWindow`。滑动支持 `velocityMode`，点击支持 `minDuration`。
- `createTransformMapper` 提供 `scaleSensitivity`、`rotationSensitivity`、`snapAngles`、`snapTolerance` 和 `origin`。
- DOM 绑定增加 `buttons`、`ignore` 和 `cancelOnLeave`，React 和 Vue 共用这些参数。

已实现按需注册的 `createLongPressZoom` 和 `createMultiFingerTransform`。第 21 阶段的 [React Native](../packages/react-native.md) 已通过模拟触摸输入和 React 生命周期测试，iOS 与 Android 真机滚动冲突和中断待验证。

已接入 [SolidJS](../packages/solid.md) 与 [Svelte](../packages/svelte.md)。[交互示例](../guide/playground.md) 支持实时触点、速度、方向、识别结果、竞争与逐帧失败诊断。

第 22 阶段已提供[五类交互预设](../packages/one-touch.md)和 [H5、微信轨迹采集及识别性能统计](../packages/devtools.md)。待收录 iOS 和 Android 真机轨迹并核对耗时。

第 23 阶段已明确 [1.x 兼容性承诺](release.md)。运行 `pnpm run release:local` 核对快照、压缩包导出、两种 TypeScript 模块解析方式和示例。真机验收仍待完成。

P2 已实现按需注册的 [`createCircle` 与 `createPathGesture`](../packages/recognizers.md#单指轨迹识别)。画圆采用几何判定，允许任意起点。自定义单笔路径采用有序模板匹配，保留方向。默认阈值待真机轨迹复核。

P2 已提供[鸿蒙 ArkUI、Phaser 和 Cocos Creator 适配示例](compatibility.md#engine-input)。ArkUI 使用页面桥接，两个游戏引擎共用触点跟踪逻辑。Phaser 已完成 Chromium、Firefox 和 WebKit 拖动与失焦取消回放。ArkUI 原生编译、Cocos 编辑器运行和真机验证待完成。

### 后续候选

- 持续验证微信小游戏 Canvas、支付宝、抖音、Mpx、快手、百度和 uni-app x 原生 UTS。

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
| 第五阶段   | 组合规则、createManager、definePlugin            | 冲突结果确定，类型仅允许已注册事件                                   |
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

基础核心 gzip ≤ 3 KiB，常用手势合集 gzip ≤ 16 KiB，指定设备单帧处理 P95 ≤ 1 ms，核心算法覆盖率 ≥ 95%。本地结果见[性能基准](benchmarks.md)。优化前固定设备、输入轨迹、构建参数和预热次数，记录基线后逐项对比。覆盖低帧率、高频输入、异常时间戳、隐藏与销毁、定时器清理和无 DOM 类型检查。

## 设计参考

[AlloyFinger](https://github.com/AlloyTeam/AlloyFinger) 和 [wx-touch-event](https://github.com/qbright/wx-touch-event) 提供基础事件参考。[微信小程序手势库](https://github.com/wechat-miniprogram/miniprogram-gesture) 提供双指平移、单双击互斥和 WXS 接入参考。[Hammer.js](https://hammerjs.github.io/) 与 [use-gesture](https://use-gesture.netlify.app/docs/options/) 分别提供识别器组合与状态参数参考。重点扩展连续换指、复合变换、跨端回放和类型推导。

第十三至十五阶段已提供[视口运动](../packages/physics.md)、[嵌套手势协调](../packages/manager.md)和[逐帧对比与测试生成](../guide/playground.md)。

第十六阶段已提供[触控笔与触控板输入](../packages/dom.md)、微信 WXS 对照页、快手和百度小程序项目及 uni-app x 触点转发示例。设备测量与宿主验证进度见[兼容矩阵](compatibility.md)。

嵌套手势支持同帧移交剩余位移，DOM 滚动协调使用 `consumeScroll`。轨迹调试支持逐项比较矩阵和速度。微信小程序提供 `transform.wxs`，uni-app x 增加独立原生识别页，H5 增加 WebGL 交互示例。运行方式见[兼容矩阵](compatibility.md)。

第十四阶段已支持小数滚动与可选的反向移交。第十五阶段可对比自定义插件、组合规则和启停状态，并自动执行生成的测试。第十六阶段提供可配置的原生 UTS 模块、WXS 焦点和边界控制，以及支持多对象和上下文恢复的 WebGL 示例。

## 试用记录

每个宿主安排 30 分钟。分别记录首次横滑、原生纵滚、取消回滚的耗时，以及是否需要阅读源码。失败样本附版本、宿主、配置、最短输入、预期与实际事件及脱敏回放。优先处理两个独立项目共有的阻碍。三个项目中至少两个完成接入并持续使用后，再按反馈扩展示例。

从 npm 安装 [one-touch v0.0.2](https://www.npmjs.com/package/one-touch/v/0.0.2) 即可试用插件绑定。该版本已修复输入校验和绑定相关问题。微信 iOS 和 Android 真机自动回放均已通过，归档对应构建 `ae8f71f`。

## 图片预览取消接续实验

在 Playground 中双指缩放后抬起一指，剩余手指可直接继续拖动。变换识别器保留倍率并重新确定中心。默认情况下，指针取消会结束整个会话。使用 Pan 时，正常抬指后接续只需开启 `pan.resumeAfterMultiTouch`，系统取消单个触点后接续还需设置 `pointerCancel: 'contact'`。

独立示例 `examples/vanilla/previewRecovery.ts` 接收完整触点快照和可选的捕获 ID。双指中的一指被取消时，宿主确认仍捕获另一指后，示例保留当前视图并取消旧会话一次。后续每次移动都传入剩余触点 ID。首次有效移动以上次映射后的位置为原点，初始速度归零，仅启用 Pan 并重新判断阈值。拖动已开始时，抬手会计入 `changedPoints` 的最后一段位移。仅抬手不会启动拖动。接续期间关闭点击、长按、滑动和惯性。

页面隐藏、意外失去捕获或嵌套手势移交时调用 `cancel()`。替指、连续取消或三指取消至两指时终止接续。回放需保留原始快照和捕获信息，整场取消帧已清空活动触点。运行 `pnpm run test:unit --run previewRecovery` 查看对照用例。

## 浏览器滚动回归

Chromium CDP 已验证普通按钮在页面纵滚时取消按压，随后无误点击或延迟长按。抽屉把手采用 `pan-x pinch-zoom`，纵拖展开抽屉，横向斜滑只滚动外层容器。

## P2 接入评估

| 问题                       | 复现结果                                                                                                                                       | 当前选择                                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 能否从拖动轴推导浏览器行为 | Chromium CDP 在两个横向拖动区域回放相同双指轨迹。轮播使用 `pan-y`，视口倍率不变。侧滑列表使用 `pan-y pinch-zoom`，倍率增加且删除按钮保持禁用。 | 由页面显式指定 `touch-action`，同时验证纵滚和缩放。                                                        |
| 是否发布 CommonJS 产物     | 在三个 Node.js 版本上，CommonJS 消费端均可加载当前 ESM 包。关闭同步加载后，动态导入仍可用。                                                    | 维护 ESM 入口，记录只能同步加载 CommonJS 的宿主版本和失败项目。详见[兼容矩阵](compatibility.md#commonjs)。 |
| 是否拆分聚合包             | 默认预设可直接从 `@one-touch/recognizers` 安装，依赖从 27 个包降至 5 个（含自身）。                                                            | 保留 `one-touch/devtools` 等子路径。按[安装体积](benchmarks.md#installation)选择依赖。                     |
| 是否新增宿主适配器         | 快手、百度的生成页面可用现有处理器隔离两个实例。uni-app x 的 WebView 示例已修复拖动位移被同帧输入覆盖的问题。                                  | 继续复用触摸处理器。记录宿主与开发工具版本、事件快照和生命周期差异。                                       |
| 是否新增识别器             | 在默认预设中加入 `createMultiFingerSwipe({ pointers: 3 })` 即可识别三指左右滑。                                                                | 使用 `onMultiFingerSwipe` 的 `movement.x` 判断累计横移。测试覆盖触点换序、取消、短距离移动和下一次单击。   |

运行 `pnpm run test:unit --run bridge.test.ts preset.test.ts`、`pnpm run test:packages` 和 `pnpm run test:e2e --project chromium-cdp` 可分别复查手势与页面、打包消费端和浏览器行为。三指滑动是评估示例。后续提交需求时请附最小项目或脱敏轨迹、预期事件和实际事件。优先评估两个独立项目遇到的相同问题。

## 微信原生组件增强

[微信组件](../packages/wechat.md)单独按以下优先级推进。P0 提供原生组件、Behavior 和 WXS 变换。P1 增加独立手势、方向锁定、边界和通知节流。P2 增加惯性、吸附、回弹和 Skyline Worklet。P3 增加嵌套滚动协调、主轴判定和单指轨迹回放。P4.1 提供方向与激活条件、手势组合和互斥。P4.2 提供多级滚动协调、双向移交、惯性与吸附。P4.3 提供组件状态读取、变换控制和动画中断。P4.4 增加多指及松手动画回放、竞争决策记录和轨迹调试页。P5.1 增加图片自适应边界、焦点缩放、旋转吸附、坐标转换和实例类型。P5.2 增加手势组、依赖回放、跨容器惯性移交与运动参数。P5.3 增加图片预览、轮播、底部抽屉和侧滑操作组件。P5.4 增加 WXS 同步策略、JS 预览合并、单组件和手势组场景回放及性能统计。当前验证范围为本地编译和自动化测试，iOS 与 Android 真机性能待测。
