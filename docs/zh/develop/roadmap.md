# one-touch 开发规划

目标是在原生小程序、移动 Web 和跨端框架中复用同一套手势逻辑。首批场景包括图片预览、画布编辑和普通组件。当前接口见 [API 参考](../guide/api.md)。第十阶段已加入自动化发布检查，真机验收和 npm 发布待完成。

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

基础核心 gzip ≤ 3 KiB，常用手势合集 gzip ≤ 8 KiB，指定设备单帧处理 P95 ≤ 1 ms，核心算法覆盖率 ≥ 95%。本地结果见[性能基准](benchmarks.md)。优化前固定设备、输入轨迹、构建参数和预热次数，记录基线后逐项对比。覆盖低帧率、高频输入、异常时间戳、隐藏与销毁、定时器清理和无 DOM 类型检查。

## 设计参考

[AlloyFinger](https://github.com/AlloyTeam/AlloyFinger) 和 [wx-touch-event](https://github.com/qbright/wx-touch-event) 提供基础事件参考。[微信小程序手势库](https://github.com/wechat-miniprogram/miniprogram-gesture) 提供双指平移、单双击互斥和 WXS 接入参考。[Hammer.js](https://hammerjs.github.io/) 与 [use-gesture](https://use-gesture.netlify.app/docs/options/) 分别提供识别器组合与状态参数参考。重点扩展连续换指、复合变换、跨端回放和类型推导。

第十三至十五阶段已提供[视口运动](../packages/physics.md)、[嵌套手势协调](../packages/manager.md)和[逐帧对比与测试生成](../guide/playground.md)。

第十六阶段已提供[触控笔与触控板输入](../packages/dom.md)、微信 WXS 对照页、快手和百度小程序项目及 uni-app x 触点转发示例。设备测量与宿主验证进度见[兼容矩阵](compatibility.md)。

嵌套手势支持同帧移交剩余位移，DOM 滚动协调使用 `consumeScroll`。轨迹调试支持逐项比较矩阵和速度。微信小程序提供 `transform.wxs`，uni-app x 增加独立原生识别页，H5 增加 WebGL 交互示例。运行方式见[兼容矩阵](compatibility.md)。

第十四阶段已支持小数滚动与可选的反向移交。第十五阶段可对比自定义插件、组合规则和启停状态，并自动执行生成的测试。第十六阶段提供可配置的原生 UTS 模块、WXS 焦点和边界控制，以及支持多对象和上下文恢复的 WebGL 示例。
