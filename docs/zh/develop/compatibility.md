# 平台兼容矩阵

本轮在 Apple M5 Pro、macOS 27.2.1、arm64 上验证。浏览器通过 Playwright 无头运行，组件测试使用 Node.js 26.15.1 与 Vitest 5.1.2。表中区分实际运行的版本与类型声明版本。

CI 分别在 React 18 和 19 下检查类型、Hook、服务端渲染和集成示例。工作区默认使用 `react19` 版本目录，两组任务中的 Taro React 示例均使用 `react18` 版本目录。

| 平台                                                              | 环境或依赖版本                                                        | 验证范围                                                                                                           |
| ----------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [H5](../packages/dom.md)                                          | Chromium 161.0.8219.4、Firefox 162.0.1、WebKit 27.2                   | 点击、拖动、pagehide 后恢复或解绑。Chromium CDP 另测原生滚动、取消与视口缩放                                       |
| [桌面浏览器](../packages/dom.md)                                  | Playwright                                                            | 鼠标拖动、指针捕获、模拟触控笔输入和滚轮缩放                                                                       |
| [React](../packages/react.md)                                     | React 19.3.1, happy-dom 20.14.6                                       | 严格模式、回调更新、坐标映射与卸载                                                                                 |
| [React Native](../packages/react-native.md)                       | React 18 或 19、模拟触摸事件                                          | 已验证触摸处理与 React 生命周期，待验证 iOS 和 Android 真机滚动冲突与中断                                          |
| [React Native Reanimated](../packages/react-native-reanimated.md) | React Native Gesture Handler + Reanimated                             | 已验证 Worklets 隔离执行和 Hermes 打包，待[真机性能测试](../packages/react-native-reanimated.md#ui-线程性能测试)。 |
| [Vue](../packages/vue.md)                                         | Vue 3.5.48, happy-dom 20.14.6                                         | 组件更新、坐标映射、卸载与重新挂载                                                                                 |
| [Angular](../packages/angular.md)                                 | @angular/core 20.3.36, 21.2.28, 22.3.4, happy-dom                     | 按压期间更新信号，销毁时移除监听器                                                                                 |
| [SolidJS](../packages/solid.md)                                   | solid-js ^1.9.0, happy-dom                                            | 按压期间更新信号，销毁时移除监听器                                                                                 |
| [Svelte](../packages/svelte.md)                                   | Svelte ^5.0.0, happy-dom                                              | 按压期间更新动作参数、销毁与重新挂载                                                                               |
| [微信小程序](../packages/miniprogram.md#微信原生)                 | 开发者工具 2.02.2612020、基础库 3.18.3、miniprogram-api-typings 4.1.3 | 模拟器编译、点击、长按、滚动、重启，注入换指与隐藏事件                                                             |
| [微信原生组件](../packages/wechat.md)                             | Behavior, WXS                                                         | 组件生命周期、打包后的模板与 wcc 编译 WXS                                                                          |
| [微信小游戏](#微信小游戏)                                         | 开发者工具 2.02.2612020、基础库 3.18.3、minigame-api-typings 3.8.24   | 模拟器 Canvas 2D 点击、拖动、长按，自动测试验证解绑                                                                |
| [Taro React](../packages/miniprogram.md#taro-react)               | Taro 4.3.3、Vite 4.5.14、React 18.3.1                                 | weapp 编译、JSX 类型检查、微信模拟器点击、长按与重启                                                               |
| [Taro Vue](../packages/miniprogram.md#taro-vue)                   | Taro 4.3.3、Vite 4.5.14、Vue 3.5.48                                   | weapp 编译、微信模拟器点击、长按与重启                                                                             |
| [uni-app Vue 3](../packages/miniprogram.md#uni-app-vue-3)         | uni-app 5.39、Vite 5.2.8、Vue 3.4.21                                  | mp-weixin 编译、微信模拟器点击、长按与重启                                                                         |
| [uni-app x](../packages/miniprogram.md#uts)                       | UTS 3.0.0-alpha-5040220261229001                                      | 触点模块已转译为 Kotlin 和 Swift，已测试 WebView 输入，待原生运行                                                  |
| [支付宝小程序](#支付宝-axml)                                      | AXML                                                                  | 已验证项目打包、模板事件、模拟换指、部分抬指、隐藏和重挂载，待宿主验证                                             |
| [抖音小程序](#抖音-ttml)                                          | TTML                                                                  | 已验证项目打包、模板事件、模拟换指、部分抬指、隐藏和重挂载，待宿主验证                                             |
| [Mpx](#mpx)                                                       | 微信模板语法                                                          | 已验证模板事件与模拟换指、部分抬指、隐藏和重挂载，待宿主验证                                                       |
| [抖音小游戏](#抖音小游戏与渲染器示例)                             | 模拟 tt 触摸接口                                                      | 已验证像素比映射、隐藏时解绑和恢复时重新绑定，待开发者工具与真机验证                                               |
| [快手小程序](#快手、百度与-uni-app-x)                             | KSML                                                                  | 已验证打包、模板绑定、换指、隐藏和卸载，待宿主运行                                                                 |
| [百度智能小程序](#快手、百度与-uni-app-x)                         | SWAN                                                                  | 已验证打包、模板绑定、换指、隐藏和卸载，待宿主运行                                                                 |
| [Canvas、WebGL](#canvas-和-webgl)                                 | 微信小游戏 Canvas 2D、二维仿射矩阵                                    | 模拟器绘制、偏移、像素比、旋转、错切和逆变换，WebGL 三角形渲染与重置测试                                           |
| [鸿蒙 ArkUI](#engine-input)                                       | ArkTS 事件转换、ESM 桥接                                              | 模拟输入通过，待 DevEco Studio 编译和真机验证                                                                      |
| [Phaser](#engine-input)                                           | Phaser 3.90.0、Chromium、Firefox、WebKit                              | Canvas 场景鼠标拖动、CDP 双指缩放、取消与场景停止通过                                                              |
| [Cocos Creator](#engine-input)                                    | @cocos/creator-types 3.8.8                                            | 类型检查和模拟 UI 节点通过，待编辑器和真机验证                                                                     |
| [PixiJS](#抖音小游戏与渲染器示例)                                 | PixiJS 6.5.10 / Chromium, Firefox, WebKit                             | CSS 与父容器缩放、取消回滚和解绑通过                                                                               |
| [Three.js](#抖音小游戏与渲染器示例)                               | Three.js 0.188.0 / Chromium, Firefox, WebKit                          | 旋转、相机缩放、取消后画面恢复和解绑通过                                                                           |

在仓库根目录执行 `pnpm run example:h5`，打开 Vite 输出的地址，路径为 `/examples/h5/`。点击区域内任意位置，输出相对区域左上角的坐标。对照[性能基准](benchmarks.md)查看处理时间和覆盖率。

## 微信小程序 WebView {#wechat-webview}

运行 `pnpm run example:wechat`。将 `examples/wechat/dist/webview/` 下的两个文件部署到已配置的 HTTPS 业务域名。将环境变量 `WECHAT_WEBVIEW_URL` 设为完整页面地址后重新构建，打开小程序首页的 WebView 手势示例。未配置地址时显示部署说明。加载失败时显示域名检查提示。

H5 页面直接绑定 DOM 输入。Chromium、Firefox 和 WebKit 已验证生成页面的点击、从页面缓存恢复和退出解绑。运行 `pnpm run test:packages` 检查打包入口、页面注册和错误处理。模板编译测试优先使用 `WECHAT_WCC`，未设置或为空时自动查找 macOS 和 Windows 上的微信开发者工具编译器。微信模拟器（基础库 3.18.1）已验证空地址提示，业务域名加载待验证。

同一模拟器已验证 Skyline 页面启动、长按和拖动吸附。横向拖动 75 px 后，组件触发 `settle` 并停在 `x = 80`、`y = 0`。

## 共享手势与平台验收 {#press-surface}

运行 `pnpm run example:h5`，打开页面下方的 Press and scroll。小程序使用[支付宝与抖音模板](#支付宝-axml)。两端共用以下识别逻辑，每个区域创建独立实例，宿主分别处理事件绑定和清理。

<<< ../../../examples/shared/pressSurface.ts

### Web 绑定

<<< ../../../examples/h5/press.ts

文档隐藏时，DOM 绑定会取消待触发的长按。恢复可见后，下一次按压可重新触发长按。在 `pagehide` 中，进入页面缓存时调用返回对象的 `cancel()`，退出时调用 `destroy()`。上方的多指变换区独占拖动，下方按压区允许纵向滚动和浏览器缩放。菜单限制只应用于按压区。

### 自动验证与真机复测

| 环境              | 本地验证                                                                                                                            | iOS 和 Android 真机待测                                                                                                |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 微信 WebView 页面 | Chromium、Firefox、WebKit 在构建产物上验证合成笔输入、长按、横拖、可取消的 `contextmenu`、页面隐藏与解绑。Chromium CDP 另测纵向滚动 | 从业务域名加载页面。用触控笔在上方区域按下，核对压力、倾角和旋转角。下方区域长按后检查系统菜单，再在区域外检查默认菜单 |
| React Native      | iOS 和 Android Hermes 构建通过。模拟触摸验证激活前取消、抬手、后台取消、重复取消和下一次点击                                        | 用 Expo 开发客户端打开 `pnpm run example:native`，在滚动列表中的 Tap, hold or scroll vertically 区域长按、上滑和切后台 |
| 支付宝、抖音      | 在 Node.js 中运行生成的页面脚本，校验模板事件名、独立实例、长按、取消、隐藏和重新挂载                                               | 分别扫码预览，在手势区横拖、上滑、按住切后台，再返回页面点击                                                           |

另在 Pixel 10 模拟器（Android 17、API 37、系统 WebView 145.0.7632.218）中，用独立 Activity 从本地资源加载发布包生成的 HTML 和脚本。ADB 注入触控笔按下和抬起，页面收到 `pen`，压力依次为 1 和 0。按住 850 ms 只显示一次 `Long press`，按压区内外的 `contextmenu.defaultPrevented` 分别为 `true` 和 `false`。横拖时页面保持原位，纵向上滑触发 `pointercancel`，`scrollY` 从 209.5 增至 383.2 CSS px，随后点击正常。

点击显示 `Tap`。静止按住 500 ms，Web 和小程序显示 `Long press`，松手后保留结果。React Native 显示 `Holding`，松手变为 `Released`，激活后中断变为 `Cancelled`。在 500 ms 前上滑，页面应滚动，松手后等待 600 ms，检查有无误点击或延迟长按。返回页面后再次点击应正常响应。每次记录设备型号、系统、宿主和基础库版本、构建标识、操作、预期与实际结果。缺少触控笔时将该项记为未测。

运行 `pnpm run test` 验证发布包、生成的 WebView 页面和浏览器交互。仅验证模拟宿主与图片预览逻辑时运行以下命令。

```sh
pnpm run test:unit --run examples/platforms/bridge.test.ts packages/integrations/react-native/tests/native.test.ts examples/vanilla/playground.test.ts
```

### 长按结束与取消 {#hold-phases}

打开菜单等一次性操作使用 `onLongPress`。按住预览、松手提交、中断回滚使用 [createLongPressPan()](../api/recognizers-press.md#create-long-press-pan)，可以只监听开始、结束和取消。激活前抬手或中断不派发这三个事件。激活后允许移动，额外触点会取消。页面隐藏时显式调用 `gesture.cancel()`，`reset()` 和 `destroy()` 静默清理。现有事件已覆盖这两类交互，本轮保留默认长按的一次性语义。

<<< ../../../examples/react-native/TouchSurface.tsx

### 图片预览 {#preview-bounds}

在[图片预览](../guide/playground.md?scene=preview)中偏离中心捏合至 2 倍，移动双指中心，抬起一指后继续拖动，再落下另一指放大至 4 倍。换指时画面应连续。拖到边缘后缩小窗口，应保持倍率且图片覆盖预览区。边界按内层手势区计算，水平和垂直位移的绝对值上限分别为宽度和高度乘以 `(scale - 1) / 2`。

## 微信开发者工具复现步骤

在仓库根目录配置小程序和小游戏各自的测试号，执行下列命令。开发者工具自动化接口要求有效的 AppID。构建脚本将配置写在本地忽略的 `dist` 目录中，未提供环境变量时保留已有配置。

```sh
WECHAT_APP_ID='<小程序测试号>' WECHAT_GAME_ID='<小游戏测试号>' pnpm run example:wechat
```

分别导入 `examples/wechat/dist/miniprogram` 和 `examples/wechat/dist/game` 并编译。验证时保持目标模拟器在前台。本轮选择 iPhone 12/13 (Pro)，模拟微信 8.0.5，像素比 3。小程序窗口为 390 × 753，小游戏窗口为 390 × 844，单位为逻辑像素。

| 操作                                                     | 模拟器结果                                                      |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| 小程序点击一次，再按住 700 ms 后松开                     | 点击和长按计数各为 1                                            |
| 双指间距从 10 增至 20，抬起一指，换指后间距从 40 增至 60 | 注入页面处理器后，缩放依次为 2、2、2、3，换指时矩阵保持不变     |
| 触摸开始后调用页面 `onHide()`，等待 700 ms               | 会话清空，长按计数保持不变                                      |
| 连续两次 `reLaunch`，每次点击一次                        | 每个新页面的点击计数均为 1                                      |
| 小游戏点击 (80, 180)，另起一次拖动至 (150, 230)          | 画布显示 `tap 240, 540` 和 `pan 210, 150`，长按显示 `longPress` |

`pnpm run test:unit` 比较组件、Pointer 和 Touch 在部分抬指、换指与取消时的轨迹。运行 `pnpm run test:packages`，使用压缩包构建两个微信项目，通过模拟宿主重复挂载三次，检查定时器、监听器和待绘制帧的清理。该步骤无需测试号。

模拟器使用 `pageScrollTo` 验证页面可以滚动。手指拖动与列表滚动的冲突、系统切后台和真机帧率仍需在设备上验证。

## Taro 与 uni-app 的微信小程序验收

在仓库根目录执行以下命令。使用已登录微信开发者工具的账号可访问的小程序测试号。AppID 只写入本地构建目录。

```sh
WECHAT_APP_ID='<小程序测试号>' pnpm run example:hosts
pnpm run test:simulator
```

| 项目       | 宿主编译命令              | 微信开发者工具导入目录                  |
| ---------- | ------------------------- | --------------------------------------- |
| Taro React | `taro build --type weapp` | `examples/taro-react/dist`              |
| Taro Vue   | `taro build --type weapp` | `examples/taro-vue/dist`                |
| uni-app    | `uni build -p mp-weixin`  | `examples/uni-app/dist/build/mp-weixin` |

uni-app 的 DCloud 依赖统一使用 `3.0.0-5030920261208003`。两个 Taro 项目通过 Vite 编译。Taro 的页面引用 `base.wxml`，uni-app 将四项触摸事件直接写入 `Surface.wxml`。运行 `pnpm run test:packages` 时，CI 检查三份产物的页面注册、脚本、配置和模板绑定，无需登录微信。

本地模拟器测试需要已授权的 `wechatide` CLI。默认客户端名为 `one-touch`，可通过 `WECHAT_IDE_CLIENT` 指定实际调用方。脚本依次打开三个项目，在 `/Surface` 中读取 `#surface` 的文本，截图保存在 `.artifacts/hosts/`。本轮使用微信开发者工具 2.02.2612020、基础库 3.18.3、像素比 3，三个页面的结果一致。

1. 启动后显示 `Tap 0 · Hold 0` 和 `Ready`。
2. 点击 (110, 130) 后显示 `Tap 1 · Hold 0` 和 `tap`。
3. 在同一位置按住至少 1 秒并松开，显示 `Tap 1 · Hold 1` 和 `longPress`。
4. 调用 `reLaunch` 后点击一次，显示 `Tap 1 · Hold 0` 和 `tap`。

这些结果覆盖微信小程序目标。其他编译目标、真机滚动冲突和系统切后台需分别验证。

## 支付宝、抖音与 Mpx

支付宝和抖音的页面脚本导入下方的 `page`，调用 `Page(page)`。Mpx 示例使用微信模板语法。每个页面实例独立保存会话。事件需包含毫秒时间戳、活动触点及变化触点，详见[事件字段](../packages/miniprogram.md)。

运行 `pnpm run example:platforms` 后，将 `examples/platforms/dist/alipay` 和 `examples/platforms/dist/douyin` 分别导入支付宝和抖音开发者工具。在浅绿色区域横拖，检查页面显示的累计位移。

### 支付宝 AXML

<<< ../../../examples/platforms/index.axml{html}

### 抖音 TTML

<<< ../../../examples/platforms/index.ttml{html}

### Mpx

<<< ../../../examples/platforms/index.mpx{vue}

### 共享页面逻辑

<<< ../../../examples/platforms/page.ts

## 微信小游戏

每个场景调用一次 `bindMiniGame`。隐藏时取消，退出时调用 `unload()`。示例假定绘图缓冲区按设备像素比缩放。

<<< ../../../examples/platforms/game.ts

<<< ../../../examples/platforms/wechatGame.ts

## Canvas 和 WebGL

`createCanvasMapper` 使用容器左上角的视口坐标和实际的缓冲区缩放比例。下例将视口点 (15, 30) 转换为场景点 (3, 6)。绘图矩阵已包含像素比时，逆变换会将缓冲区坐标还原为场景坐标。

```ts
import { createGesture } from 'one-touch'
import { createCanvasMapper } from 'one-touch/math'

const mapPoint = createCanvasMapper({
  left: 10,
  top: 20,
  pixelRatio: 2,
  matrix: [2, 0, 0, 2, 4, 8],
})
const gesture = createGesture({ mapPoint })
```

WebGL 若使用左下角为原点的缓冲区坐标，可设置 `matrix: [1, 0, 0, -1, 0, height]`，其中 `height` 是缓冲区高度。三维透视拾取需要应用提供投影和深度信息。每次会话使用固定映射，结束后再更新布局参数。

## 微信 iOS 与 Android 真机回归

两端各选择一台设备，分别记录结果。执行 `WECHAT_APP_ID='<小程序测试号>' pnpm run example:wechat`，在微信开发者工具导入 `examples/wechat/dist/miniprogram`。使用有权限的微信账号扫码预览，首页进入「真机回归与性能采样」或直接打开 `/device`。先在 A 区点击一次，再静止按住 2.5 秒，点击与长按应各增加一次。

| 环境              | 滚动冲突                             | 系统切后台           | 组件卸载与重挂载                         | 性能                 |
| ----------------- | ------------------------------------ | -------------------- | ---------------------------------------- | -------------------- |
| 微信 iOS 真机     | 两区横拖回放通过，纵向手势另测       | 实际切换通过         | 三轮重挂、两轮返回通过                   | 每版六轮回放         |
| 微信 Android 真机 | 横拖回放通过，两区系统上滑各三次通过 | 实际切换通过         | 三轮重挂、两轮返回通过                   | 每版六轮回放         |
| 微信模拟器 3.18.3 | 已检查两区事件绑定                   | 模拟宿主调用隐藏回调 | 按住期间移除，重挂载后点击一次计数增加 1 | 已检查位移和回调计数 |

每组操作前将列表滑回顶部，静止后选择「清空采样」。页面顶部显示累计计数，组件的「查看数据」显示本轮快照。「复制记录」将当前采样、机型、系统、微信版本、基础库和像素比写到剪贴板。卸载前保存需要保留的记录。

| 场景       | 操作                                                                                                                  | 通过条件                                                                                                                                      |
| ---------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 纵向滚动   | 在 A 区快速上滑约 80 px，回到顶部并清空采样，再从 B 区上滑同样距离。各执行三次                                        | A 使用 `bindtouchmove`，`maxScroll > 0`。B 使用 `catchtouchmove`，`maxScroll = 0`。均无误点击、长按                                           |
| 横向拖动   | B 区向右拖动约 100 px，再向左拖回                                                                                     | 位移随方向变化，列表停在顶部，每次触摸只有一次开始和一次结束或取消                                                                            |
| 系统切后台 | 按住 A 区，在 2 秒内用另一指返回系统桌面，停留 3 秒后回到微信。iOS 用底部手势或主屏幕按钮，Android 用主页手势或主页键 | 记录页面隐藏、`hide` 与 `cancel` 次数。隐藏后没有延迟点击或长按，再点击一次只增加 1。若切换前已触发长按，重测。若系统重建页面，单独记录冷启动 |
| 组件卸载   | 点击「下次触摸卸载」，按住 A 区 3 秒，松开后选择「重新挂载」并点击一次。重复三轮                                      | 每轮移除增加 1，长按不变，点击增加 1。离开页面再进入两次，确认无重复回调                                                                      |
| 双指换指   | 返回首页，在手势区双指缩放，保持一指按下，替换另一指继续缩放                                                          | 换指时矩阵连续，后续缩放以新触点距离为基准                                                                                                    |

### 同机性能对比

1. 基线版本与候选版本使用同一测试页、编译设置、设备、微信版本、基础库、渲染模式和刷新率。记录提交号、温度状态及省电模式。关闭远程调试和日志，预热一轮。
2. 列表回到顶部后点击「连续采集三轮」。在 B 区单指左右拖动，每秒往返一次，行程约 100 px。看到 10 秒提示后松手，等进度增加再开始下一轮。每轮自动清空上轮计数，页面顶部计数继续累计。
3. 对每台设备分别执行 `pnpm run bench:wechat baseline.jsonl candidate.jsonl`。脚本检查环境、时长、回调完成数和输入连续性，输出各指标三轮中位数及候选值减基线值。比较前核对移动事件数量和手势轨迹。
4. `feedMs` 是 `Date.now()` 测得的移动处理累计毫秒数，包含同步提交开销，短调用可为 0。`updatesPerSecond` 只统计拖动期间位移更新的 `setData` 调用。`callbackP95Ms` 是提交至回调的第 95 百分位延迟。另用设备性能工具记录帧率、掉帧和内存，在两版使用相同采集方式。

保存原始记录、录屏和性能报告，按[发布检查](release.md)复核异常。小游戏使用独立的 Canvas 与监听器，另测切后台、重入和帧率。

### 三轮采样与导出

页面显示已完成的轮数。单轮须持续 9 至 11 秒，松手后最多等 3 秒收齐位移更新回调。发生切后台、取消、列表滚动、误点击或更新超时时，按提示重试当前轮，已完成的轮次保留。采样期间禁用卸载按钮。

完成三轮后可重复导出同一组记录。两种方式均按采集顺序输出三行 JSON，每行一轮。

- 「复制 JSONL」一次复制三行，适合粘贴到文件或通过标准输入导入。
- 「导出文件」生成 `one-touch-平台-时间戳.jsonl`，打开微信文件转发界面。自行选择接收方并确认，取消或客户端不支持时可改用复制。转发操作结束后清理临时文件。
- 记录仅保存在当前组件内。确认「退出」、卸载组件或重新打开页面会清空本组，请先导出。「复制记录」仍用于单次调试。

### 导入真机记录

分别构建基线版本与候选版本。两版都使用当前采样页和构建脚本，基线保留待对比的库源码。每次运行 `pnpm run example:wechat` 后扫码。每个平台、每个版本各导出一份文件。切回候选版本执行以下命令，用实际文件路径替换示例路径。

```sh
pnpm run device:collect baseline ios-baseline.jsonl
pnpm run device:collect candidate ios-candidate.jsonl
pnpm run device:collect baseline android-baseline.jsonl
pnpm run device:collect candidate android-candidate.jsonl
```

导入命令从首行读取平台并核对全部三行。也可显式指定平台，例如 `pnpm run device:collect ios baseline ios-baseline.jsonl`。文件名用 `-` 时读取标准输入。macOS 上确认剪贴板只有三行采样记录后，可直接执行 `pbpaste | pnpm run device:collect candidate -`。每次成功导入都会刷新报告。模拟器采样用于调试，发布检查只接受 iOS 和 Android 记录。

| 字段                                                                 | 校验方式                                                                                           |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `platform`、`model`、`system`、`version`、`SDKVersion`、`pixelRatio` | 每台设备的六轮环境一致，分别使用 `ios` 和 `android`                                                |
| `build`                                                              | 构建脚本根据各包 TypeScript 源码、打包配置和微信示例生成标识。两端基线一致，候选标识与当前源码一致 |
| `startedAt`、`elapsedMs`                                             | 触摸开始的 Unix 毫秒时间戳，每组三轮按时间排列且无重叠，六轮开始时间各异，单轮 9 至 11 秒          |
| `surface`、`distanceX`、`scrollTop`、`maxScroll`                     | 在 B 区连续横拖，区域为 `locked`，累计横向距离大于零，列表始终位于顶部                             |
| `start`、`end`、`move`、`updates`、`completed`                       | 单次起止，有移动和更新，全部回调完成，无隐藏、取消、误点击或长按                                   |

采样和导入均在本地完成。导入命令保留已有文件。更换样本前将对应平台的整个目录移至本地归档，再导入两组数据。旧格式记录可用 `bench:wechat` 查看，缺少采集信息时重新采样。复核步骤见[真机发布检查](release.md#真机报告与发布条件)。

## WXS 对照

运行 `pnpm run example:wechat`，在首页打开「WXS 拖动对照」。上方逐次调用 `setData`，下方由 WXS 临时更新位置，通过 `callMethod` 转发输入，在结束或取消时提交一次。两个区域分别持有手势实例。模拟器已验证编译和拖动。相同的 60 次移动在自动化测试中分别触发 61 次与 1 次 `setData`，最终位移均为 60 px。取消应恢复拖动前位置。在 iOS 和 Android 上分别记录设备、基础库、移动次数、耗时和掉帧，再决定是否采用 WXS。

## 快手、百度与 uni-app x

运行 `pnpm run example:platforms`。将 `examples/platforms/dist/` 中的 `kuaishou`、`baidu` 分别导入对应开发者工具，拖动时检查页面显示的位移。两端复用 `page.ts` 和 `createTouchHandlers`。使用 HBuilderX 打开 `uni-app-x`，配置应用标识后运行到设备。首页直接在 UTS 中识别手势。点击 WebView demo 进入原有示例，上方原生区域采集触点，下方本地 WebView 显示识别结果。UTS 仅传递阶段、时间戳和两组触点的编号与视口坐标。隐藏时取消，卸载时销毁。检查多指换指和重新进入页面。

单独验证 `pages/input.uts` 和 `pages/native.uts` 的代码生成。完整应用仍需 HBuilderX 编译和原生运行。

```sh
npm install --prefix .artifacts/uts @dcloudio/uts@3.0.0-alpha-5040220261229001
node examples/checkUts.ts
```

## 原生 UTS 与 WebGL

`pages/native.uts` 的 `NativeGesture` 每页创建一次，直接接收 `feed(phase, event)`。单指支持点击（250 ms 内）、长按（500 ms）、拖动（8 px）和滑动（500 ms 内至少 30 px，平均速度至少 0.3 px/ms）。双指输出累计位移、缩放和旋转，换指重设参考点，第三指取消。隐藏时调用 `cancel()`，卸载时调用 `destroy()`。测试覆盖模拟轨迹与定时器，原生应用运行待验证。

运行 `pnpm run example:h5`，在 `/examples/h5/webgl.html` 拖动三角形，双指缩放和旋转，点击 Reset 复位。示例按像素比设置缓冲区，将触点映射到场景后把累计矩阵传入顶点着色器。浏览器测试读取中心像素，缺少 WebGL 时检查提示。

从已安装的 `@one-touch/miniprogram` 包根目录复制 `transform.wxs` 到页面目录。通过 `<wxs module="motion" src="./transform.wxs" />` 引入，将开始、移动、结束和取消事件都绑定到 `motion.transform`。使用 `data-x`、`data-y`、`data-scale` 和 `data-rotation` 初始化各节点。单指平移，双指按中心位移平移并绕元素中心缩放和旋转。结束时调用页面的 `commitTransform`（可用 `data-commit` 改名），提交 `id, x, y, scale, rotation, cancelled`，单位为像素、倍率和度。取消或第三指按下恢复初始位置。隐藏时通过 `wx:if` 移除节点，重建时传入已提交值。完整绑定见 `examples/wechat/render.wxml`。

每个 WXS 节点设置独立的 `data-id`。将数值型 `data-origin-x`、`data-origin-y` 设为变换前元素中心的视口坐标（像素），可保持双指缩放焦点。用 `data-min-x`、`data-max-x`、`data-min-y`、`data-max-y` 约束平移，用正数 `data-min-scale`、`data-max-scale` 约束缩放。外部重设时同步更新样式和数据属性，并递增 `data-revision`。下一次事件会丢弃旧会话。正常抬指时计入 `changedTouches` 的最终坐标。

uni-app x 从 `@one-touch/miniprogram` 包根目录复制 `native.uts`，在本地导入 `NativeGesture` 和 `NativeOptions`。构造函数第二个参数可传入 `new NativeOptions()`。默认值为 `tapDuration` 250 ms、`holdDelay` 500 ms、`panThreshold` 8 px、`swipeDistance` 30 px、`swipeDuration` 500 ms、`swipeVelocity` 0.3 px/ms。各项使用非负有限数值。向 `feed(phase, event)` 传入两组触点，隐藏时调用 `cancel()`，卸载时调用 `destroy()`。

构建示例时模块复制到 `pages/native.uts`。原生 UTS 返回单个结束事件和累计位移、旋转与缩放。需要双击、插件组合、速度向量和矩阵时使用 WebView 预设。WebGL 页面按首次接触位置选中最上层三角形，空白处继续操作当前对象。取消只恢复当前对象，复位恢复两个对象。上下文恢复后重新创建着色器和缓冲区，并按保留的变换重绘。

## 抬指坐标与变换结果

TypeScript、原生 UTS 和 WXS 在移除触点前计算最终坐标。双指横坐标从 0、10 直接变为 0、30 后抬起时，中心右移 10 px，缩放为 3 倍。前后任一帧的双指间距小于 0.000001 个输入单位时，该步只累计平移。对比原始数值时关闭 WXS 边界和焦点修正。WXS 提交受约束的视图，UTS 返回累计运动量，TypeScript 还提供矩阵。单指场景对比 UTS 结束事件的位移与 TypeScript 的累计位移。

## v0.0.1 发布后的工作区验证范围

Chromium CDP 触控输入验证页面纵滚、浏览器视口缩放和横滑操作。Chromium、Firefox、WebKit 合成事件验证取消回滚。组件测试覆盖 React 严格模式和 Vue 重挂载。Taro 与 uni-app 的构建、模拟器运行和真机结果分别记录。[npm 已发布 v0.0.1](https://www.npmjs.com/package/one-touch/v/0.0.1)。本次输入校验与绑定修复请使用工作区构建产物试用。微信 iOS 和 Android 真机自动回放均已通过，归档对应构建 `ae8f71f`。

## CommonJS 消费端 {#commonjs}

当前工作区的发布包提供 ESM。Node.js 22.24.0、24.24.0 和 26.15.1 下的 CommonJS 脚本均能通过 `require()` 加载根入口、`one-touch/miniprogram` 和 `one-touch/devtools`。使用 `--no-experimental-require-module` 禁用同步加载 ESM 后，根入口返回 `ERR_REQUIRE_ESM`。支持动态导入的宿主可在异步初始化函数中使用 `const { createGesture } = await import('one-touch')`。

运行 `pnpm run test:packages --disableConsoleIntercept` 复查当前 Node.js 的离线安装与加载。小程序构建和模拟器结果单独记录。支付宝、抖音、快手与百度的页面回放在 Node.js 虚拟机中执行生成的 JavaScript，检查模板事件名、双实例隔离、隐藏、取消、重入和卸载。uni-app x 的 WebView 回放检查拖动帧显示累计位移，取消后恢复显示阶段与中心点。快手、百度开发者工具和 uni-app x 原生运行待验证。

## 鸿蒙 ArkUI、Phaser 与 Cocos Creator {#engine-input}

三个适配示例均使用现有会话接口，每个交互区域独立维护触点。运行 `pnpm run build` 和 `node examples/buildPlatforms.ts` 生成 `examples/platforms/dist/`。运行 `pnpm run test:unit --run examples/platforms` 回归事件转换、取消和解绑。

### 鸿蒙 ArkUI

将产物 `arkui/` 中的 `Index.ets`、`input.ets`、`gesture.js` 和 `gesture.d.ts` 一起放入 ArkUI 工程的页面目录，在页面配置中登记入口。[onTouch](https://gitee.com/openharmony/docs/blob/master/zh-cn/application-dev/reference/apis-arkui/arkui-ts/ts-universal-events-touch.md) 使用组件内的 vp 坐标。页面将 `TouchType` 映射到输入阶段，只复制触点 ID 和坐标。桥接模块将纳秒时间戳换算为毫秒，抬指时从活跃列表排除已松开的 ID，并保留松手坐标。隐藏页面取消会话，组件移除时销毁实例。自动化测试执行去除类型标注后的转换函数及打包的 JavaScript。ArkTS 页面编译另行验证。

### Phaser

在 [Scene 的输入插件](https://docs.phaser.io/api-documentation/3.88.2/namespace/input-events) 上订阅指针事件。使用画布游戏坐标 `x/y`，指针 ID 区分触点。配置 `input.activePointers` 以支持多指。画布外抬起按结束处理，`wasCanceled`、暂停、休眠或窗口失焦取消当前会话。场景关闭或销毁时自动解绑。手动提前移除时先调用 `binding.dispose()`，再调用 `gesture.destroy()`。

将 Phaser 3.90.0 包的 `dist/phaser.js` 复制到生成的 `phaser.html` 同级目录，通过本地 HTTP 服务打开页面。拖动圆形、双指缩放并触发触摸取消，核对位移、倍率和取消回滚。示例从 `engines.js` 导入 `createGesture` 和 `bindPhaserScene`。

自动回归使用 `examples/h5/public/engines.local/phaser.js`。放入同版本文件后运行 `pnpm run test:e2e -g Phaser`。三个浏览器均检查拖动和失焦取消，Chromium CDP 另检查双指缩放和触摸取消。

### Cocos Creator

将 `examples/platforms/engines.ts` 放入能解析 `one-touch` 的 TypeScript 工程，或使用生成的 `engines.js`。绑定具有 `UITransform` 的 [UI 节点](https://docs.cocos.com/creator/3.8/manual/zh/engine/event/event-node.html)。使用当前 `event.touch` 的 ID 和 `getUILocation()`，避免把其他节点的触点加入会话。下例适用于原点在左下角的全屏 UI，将 Y 轴转换为向下。视口存在偏移时，通过 `mapPoint` 校正原点。

```ts
import { Node, view } from 'cc'
import { bindCocosNode, createGesture } from './engines'

export function mountInput(node: Node) {
  const gesture = createGesture({
    onPan: event => console.log(event.movement),
  })
  const binding = bindCocosNode(
    node,
    Node.EventType,
    gesture,
    () => view.getVisibleSize().height,
  )
  return () => {
    binding.dispose()
    gesture.destroy()
  }
}
```

在组件的 `onEnable` 中保存 `mountInput(this.node)` 的返回值，`onDisable` 中调用它。重新启用时创建新绑定。

## 抖音小游戏与渲染器示例

运行 `pnpm run example:platforms`，将 `examples/platforms/dist/douyin-game` 作为小游戏目录导入抖音开发者工具。入口使用 [tt.onTouchStart](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/api/javascript-api/foundation/system/click-event/tt-on-touch-start) 等全局监听。点击、长按或拖动后查看画布上的反馈。隐藏时移除触摸监听，恢复时复用原画布，重新读取窗口尺寸和像素比并注册监听。模拟宿主已验证像素比映射与重复显示，开发者工具和真机待验证。

`examples/vanilla/renderers.ts` 提供两个绑定函数。PixiJS 使用 `mountPixiDrag(app.view, app.screen, sprite, render)` 将浏览器坐标换算到父容器，取消时恢复位置。Three.js 使用 `mountThreeControls(renderer.domElement, mesh, camera, render)` 旋转物体并通过双指缩放调整相机。应用负责渲染，卸载时调用返回的解绑函数。取消时恢复本次操作开始前的旋转或相机投影。

将 PixiJS 6.5.10 的浏览器构建保存为 `examples/h5/public/engines.local/pixi.js`，将 Three.js 0.188.0 的 `build/three.module.js` 和 `build/three.core.js` 放入同一目录。运行 `pnpm run example:h5`，打开 `/examples/h5/renderers.html`。运行 `pnpm run test:e2e renderers.spec.ts` 复查两种输入。缺少引擎文件时跳过对应测试。

## React Native

已实现按需注册的 `createLongPressZoom` 和 `createMultiFingerTransform`。[React Native](../packages/react-native.md) 已通过模拟触摸输入和 React 生命周期测试，iOS 与 Android 真机滚动冲突和中断待验证。
