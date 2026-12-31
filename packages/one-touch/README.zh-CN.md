<p align="center"><img src="./logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">OneTouch</h1>

<p align="center">
  <a href="https://github.com/ntnyq/one-touch/actions"><img src="https://github.com/ntnyq/one-touch/workflows/CI/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/one-touch"><img src="https://img.shields.io/npm/v/one-touch.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/one-touch"><img src="https://img.shields.io/npm/dy/one-touch.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/one-touch">API 与示例</a>
</p>

适用于 Web 和小程序的类型安全、可组合的多点触控手势库。支持点击、拖动、滑动、捏合缩放和旋转，可通过扩展识别器实现自定义手势，并提供 React Hooks 和 Vue 组合式函数。

H5 使用 [bindGesture](https://one-touch.ntnyq.dev/zh/packages/dom) 绑定元素。微信原生、Taro React、Taro Vue 和 uni-app Vue 3 使用 [createTouchHandlers](https://one-touch.ntnyq.dev/zh/packages/miniprogram) 转发组件事件。每个区域只绑定一次。

在 [Vue](https://one-touch.ntnyq.dev/zh/packages/vue) 和 [React](https://one-touch.ntnyq.dev/zh/packages/react) 组件中通过 `useGesture` 管理会话。浏览器使用元素引用，小程序使用 `handlers`，组件卸载时自动清理。

```sh
pnpm add one-touch
```

## 编程助手技能

在 one-touch 源码仓库根目录运行以下命令，安装 `one-touch` 技能。

```sh
pnpm dlx skills add ./skills/one-touch
```

如需在多个项目中使用，可在命令末尾加上 `-g`。在 Codex 中输入「`$one-touch` 根据当前项目选择绑定方式，为 React 组件添加横向拖动，保留页面纵向滚动，并在组件卸载时清理资源」。

## 根入口导出

- **函数** `normalizeTouch`、`createGesture`
- **常量** `INPUT_TYPE`
- **类型** `CoreGestureOptions`、`GestureFrame`、`GestureInput`、`GestureInstance`、`InputType`、`Point`、`TouchEventLike`、`TouchPoint`、`GestureOptions`、`MotionEvent`、`PinchEvent`、`RotateEvent`、`TwoFingerPanEvent`、`TransformEvent`

根入口的 `createGesture` 是 `one-touch/recognizers` 中 `createBasicGesture` 的别名，返回的 `GestureManager` 支持 `subscribe()` 订阅和 `extensions` 扩展。可从 `one-touch/manager` 导入 `GestureManager` 类型。详见[各入口的导出列表](https://one-touch.ntnyq.dev/zh/guide/api)，包括平台适配器、框架绑定和插件接口。

注册插件后，直接用插件名作为顶层配置键。例如 `createGesture({ plugins: [edge], edge: { width: 32 }, pan: { threshold: 12 } })` 同时配置自定义插件和内置拖动手势。

## 示例

每个交互区域使用一个独立会话。示例在抬指时输出位置 (20, 40) 和持续时间 80 ms。

```ts
import { createGesture, normalizeTouch } from 'one-touch'

const gesture = createGesture({
  onTap(frame) {
    console.log(frame.center, frame.duration)
  },
  onPan({ delta }) {
    console.log(delta.x, delta.y)
  },
})

const point = { identifier: 1, clientX: 20, clientY: 40 }
gesture.feed(
  normalizeTouch('start', {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  }),
)
gesture.feed(
  normalizeTouch('end', {
    timeStamp: 80,
    touches: [],
    changedTouches: [point],
  }),
)
gesture.destroy()
```

将同一区域的 touchstart、touchmove、touchend 和 touchcancel 分别映射为 start、move、end 和 cancel，再传给 normalizeTouch。事件之间复用会话，中断时调用 cancel()，组件卸载时调用 destroy()。

通过 `one-touch/core` 使用基础会话，通过 `one-touch/math` 计算几何数据，通过 `one-touch/recognizers` 创建内置手势实例。 [API](https://one-touch.ntnyq.dev/zh/guide/api)

通过 `one-touch/manager` 按需注册内置手势，使用 `one-touch/plugin` 定义[自定义插件](https://one-touch.ntnyq.dev/zh/develop/plugin-api)。

[MIT](LICENSE)

从 `one-touch/devtools` 导入 `createRecorder`、`replay` 和 `createDebugger`，将回放时钟传给根入口的 `createGesture`。 详见[录制、回放与调试](https://one-touch.ntnyq.dev/zh/packages/devtools)。

从 `one-touch/recognizers` 注册[进阶手势](https://one-touch.ntnyq.dev/zh/packages/recognizers)，从 `one-touch/dom` 绑定[滚轮与悬停](https://one-touch.ntnyq.dev/zh/packages/dom)。[物理模块](https://one-touch.ntnyq.dev/zh/packages/physics) 通过 `one-touch/physics` 独立导入。

## Canvas 与小游戏入口

给 `createGesture` 传入 `mapPoint` 后，手势使用场景坐标。从 `one-touch/math` 导入 `createCanvasMapper`。小游戏全局输入使用 `one-touch/miniprogram` 导出的 `bindMiniGame` 和类型 `MiniGameTarget`。

[平台兼容矩阵](https://one-touch.ntnyq.dev/zh/develop/compatibility)

## 接入与升级

根入口可独立于 React 和 Vue 使用。导入 `one-touch/react` 前安装 React 18 或 19，导入 `one-touch/vue` 前安装 Vue 3.3 及以上的 3.x 版本。

[发布检查与兼容性](https://one-touch.ntnyq.dev/zh/develop/release)

## 拖动意图与速度

`pan.axis` 可选 `'auto'`（默认）、`'x'` 或 `'y'`。累计位移达到 `axisThreshold` 时比较两轴位移的绝对值，相等时选横轴。默认值 0 表示在达到 `threshold`（默认 8）时判断。初始主轴不匹配时，拖动退出本次竞争。两个阈值均满足后才触发 `panStart`。

`transform.shouldPreserveMotion` 默认为 `true`，触点变化时保留累计运动。设置为 `false` 后，触点变化时重新开始变换。

拖动事件包含 `isIntentional: true`，`initialDirection` 记录首次判定的方向。自动模式下 `axis` 随累计位移更新。指定轴或设置 `shouldLockAxis: true` 时，主轴固定，`direction` 只取该轴上的帧间方向。`shouldLockAxis` 默认为 `false`。原始 `movement` 和 `delta` 保留两个分量。原生滚动仍由平台控制。

`MotionEvent.velocity` 和滑动判定沿用全程平均速度。`instantaneousVelocity` 为帧间速度，`speed` 为其大小，单位为坐标单位/ms。`direction` 表示帧间方向（`left`、`right`、`up`、`down` 或静止时的 `none`）。`releaseVelocity` 按帧间隔平滑，反向时重置对应分量。相邻两帧静止且间隔至少 60 ms 时归零。重复时间戳下瞬时速度为零，松手速度沿用上次估计。

`createManager` 和根入口 `createGesture` 返回的管理器支持 `disable('pan')` 和 `enable('pan')`。参数为已注册的插件名，例如 `tap` 同时控制三种点击事件。改变启用状态会取消整个当前会话，清理所有待执行任务，并从下次按下生效。重复设置相同的插件状态会保留会话。`pause()` 和 `resume()` 分别等同于无参数的 `disable()` 和 `enable()`，保留单独禁用的插件。

`gesture.updateOptions({ pan: { threshold: 12 } })` 按已注册的识别器名称更新配置。普通对象按字段浅合并，例如原有的 `pan.axis` 会保留。注册 `tap` 后可用 `doubleTap` 更新双击条件。插件列表、组合规则、回调、时钟和坐标映射在创建时指定。通过 `subscribe()` 增减订阅。

字段值变化时，管理器取消当前会话，清除待确认的单击、长按等任务，下次按下时使用新配置。空更新和相同值保留会话。订阅、暂停状态和单独禁用的插件保持不变。管理器重新执行所有插件的 `setup`，更新后请从 `gesture.extensions` 重新读取扩展。

```ts
import { createGesture } from 'one-touch'

const gesture = createGesture({
  pan: {
    axis: 'x',
    axisThreshold: 12,
  },
  onPanEnd(event) {
    console.log(event.initialDirection, event.releaseVelocity.x)
  },
})

gesture.disable('pan')
gesture.enable('pan')
gesture.updateOptions({ pan: { threshold: 12 } })
```

## 交互控制

使用 `gesture.once(name, listener)` 订阅一次事件。默认预设在触点数量跨越双指阈值时调用 `onMultiTouchStart` 或 `onMultiTouchEnd`。从 `one-touch/physics` 导入 `createViewport`，从 `one-touch/manager` 导入 `createNestedGesture`，从 `one-touch/recognizers` 导入 `createMultiTouch`，从 `one-touch/devtools` 导入 `inspectRecording`。

## 触控笔与触控板

在 `onInput` 中读取 `TouchPoint.pressure` 和可选的 `TouchPoint.pen`。触控笔的 `tiltX`、`tiltY`、`twist` 以度为单位，`tangentialPressure` 范围为 −1 到 1。DOM 适配器将缺失的笔轴读数设为 0。坐标映射、录制与回放保留这些字段。

从 `one-touch/dom` 导入 `bindTrackpad(target, listener, options?)`。回调接收 `TrackpadSample` 和原始 `WheelSample`。滚动时 `deltaX`、`deltaY` 以 CSS 像素为单位（行按 16、页按 800 换算），`scale` 为 1。触控板捏合或鼠标滚轮产生的 Ctrl + wheel 都按 `clientX`、`clientY` 为中心缩放，平移量为 0。将当前倍率乘以 `scale`。卸载时调用返回的解绑函数。

在 `createNestedGesture` 中，`accepts(frame, delta)` 可返回布尔值或本帧能消费的有符号位移。每个分量必须位于 0 和对应输入分量之间。若水平位置为 40 px，上限为 50 px，向右移动 30 px 时返回 `{ x: 10, y: 0 }`。子管理器收到边界移动和取消，父管理器从边界开始，同帧收到剩余 20 px。需要即时响应时将双方的 `pan.threshold` 设为 0。移交后保留已提交的位置，默认在下一次按下时重新选择优先级。调用 `cancel()` 会清除所有候选管理器的待执行任务。

从 `one-touch/dom` 或 `@one-touch/dom` 导入 `consumeScroll`。在滚动容器的候选项中使用 `accepts: (_, delta) => consumeScroll(element, delta, 'y')`。函数按手指主轴同步修改滚动位置，返回已消费的手指位移（CSS 像素）。省略轴时选择主轴，指定 `'x'` 或 `'y'` 时移交其他方向。滚动中忽略次轴抖动，到边界后将余量交给下一项。适用于滚动偏移非负、关闭平滑滚动的容器。手动协调时设 `touchAction: 'none'`，避免在回调中重复滚动。要让浏览器处理整个纵轴，按下前设 `pan-y` 并在路由的 `native` 回调中保留纵轴。

调用 `createNestedGesture(candidates, native, { reselectOnDirectionChange: true })` 后，反向移动或主轴变化时重新检查高优先级候选项。省略原生滚动判断时，第二个参数传 `undefined`。默认单向移交。若高优先级候选项都拒绝，父管理器继续处理。宿主接管后保持至松手。移交起始帧带 `isHandoff` 标记，避免误触点击和长按。重置会依次清理所有候选管理器，再抛出首个清理异常。

横纵位移相等时 `consumeScroll` 选择横轴。每个元素按轴累计小数像素，到达几何边界时才移交余量。将路由提供的原始位移对象直接传给各层容器。每次按下独立累计，父容器中途接管时也从当前滚动位置开始。静止帧保留余量，外部滚动后以新位置为准。独立调用时，每次按下先传一次零向量。

展开 Playground 的「识别器、组合规则与自定义插件」，启用 `travel`，指定轴和距离。单指沿指定轴首次达到阈值时触发一次。可逐项启停插件，按优先级选两个不同插件，对比 `race`、`exclusive`、`sequence` 和 `simultaneous`。JSON 保存规则和配置。生成的 Vitest 文件内嵌插件，并断言参数、顺序和时间。要调试自己的识别逻辑，可修改 `examples/vanilla/inspectPreset.ts` 后重新构建。导入的 JSON 仅选择已注册的代码。回放保留 `isHandoff`。

移交时，路由在边界生成起始帧。自定义边缘识别器应在首帧检查 `isHandoff === true`，调用 `fail()` 退出竞争。内置边缘滑动要求手指实际按在边缘。若 `native`、`accepts` 或同步回调抛错，路由会清理所有候选管理器及待执行定时任务，再抛出原始异常。下一次按下可重新开始。取消和禁用时，当前管理器接收取消帧，其余候选管理器各重置一次。销毁路由时静默重置各候选管理器。

抬指时，`points` 保留仍按下的触点，`changedPoints` 传入已抬起触点的最终坐标。复合变换先按原触点 ID 计算最后一段位移，再以剩余触点为基准。渲染时在 `onTransform` 和 `onTransformEnd` 中都应用累计矩阵。已激活的双指缩放、旋转和平移也会在结束事件中计入最后一段变化。换指时重新建立基准。

## 按需注册侧滑列表的识别器

`createGesture` 默认安装内置识别器。按需打包时用 `createManager` 显式注册工厂，运行时 `disable()` 仍会保留代码。若抬手前有 9 px 的移动帧，默认 Pan 达到 8 px 阈值，即使只订阅 Tap 也会抑制点击。仅注册 Tap 时容差为 10 px。若位移仅在抬手时上报，两种配置都会触发 Tap。

侧滑超过 88 px 操作区的一半时，松手后展开。取消时恢复上次位置，删除操作由用户点击按钮确认。

```ts
import { bindGesture } from 'one-touch/dom'
import { createManager } from 'one-touch/manager'
import { createTouchHandlers } from 'one-touch/miniprogram'
import { createPan } from 'one-touch/recognizers'

export function createRow(render: (x: number) => void) {
  let saved = 0
  const offset = (x: number) => Math.max(-88, Math.min(0, saved + x))
  return createManager({
    plugins: [createPan({ axis: 'x', shouldLockAxis: true })],
    onPan: ({ movement }) => render(offset(movement.x)),
    onPanEnd({ movement }) {
      saved = offset(movement.x) < -44 ? -88 : 0
      render(saved)
    },
    onPanCancel: () => render(saved),
  })
}

export function mountRow(surface: HTMLElement) {
  const row = createRow(x => {
    surface.style.transform = `translateX(${x}px)`
  })
  const unbind = bindGesture(surface, row, { touchAction: 'pan-y pinch-zoom' })
  return () => {
    unbind()
    row.destroy()
  }
}

export function setupWeChatRow(render: (x: number) => void) {
  const row = createRow(render)
  return {
    handlers: createTouchHandlers(row),
    hide: row.cancel,
    unload: row.destroy,
  }
}
```

每行创建独立实例。微信端用 `setData` 渲染，将按下、移动、抬起、取消分别转发给对应处理器，页面隐藏和卸载时分别调用 `hide` 和 `unload`。用 `bindtouchmove` 放行冒泡，或用 `catchtouchmove` 拦截，并在宿主滚动容器中验证。

普通按钮沿用 CSS。横滚容器中的垂直抽屉可用 `pan-x pinch-zoom`。仅在自定义缩放区设置 `none`，并提供缩放按钮。只需输入帧时可使用 `import { createSession } from 'one-touch/core'`。

## 输入校验与恢复

`points` 和 `changedPoints` 的 x、y 必须是有限数，最后抬起的触点也适用。直接调用 `feed` 时，非有限坐标或时间戳会在调用 `mapPoint` 前抛出 `RangeError`。映射结果也必须是有限坐标。两个列表可包含同一 ID，活动列表内的 ID 须唯一。基础会话在校验失败时保留上一有效帧，`onInput` 抛错时已接收当前帧。可沿用现有触点继续输入，或调用 `reset()` 清空会话。

宿主抬起或取消时，若坐标或时间戳为非有限数，或活动 ID 重复，`normalizeTouch` 返回触点列表为空的取消帧。任何阶段缺失列表或触点，或列表长度不是非负安全整数时，都会触发取消。会话沿用上一中心，管理器清理待确认的识别任务，`rawEvent` 保留宿主事件。插件或回调抛错时，管理器清理会话并重新抛出原异常。

基础会话在映射抬起或取消事件的坐标时抛错，`bindGesture` 会静默清空旧触点并重新抛出原异常。若会话已接收部分抬指帧，随后 `onInput` 抛错，剩余触点仍保持活动状态。

## 滚轮与鼠标输入

`bindWheel` 和 `bindTrackpad` 的第三个参数为 `WheelOptions`，默认使用被动监听。已有回调若需阻止滚动，升级时传入 `{ passive: false }`，并且仅在 `event.cancelable === true` 时调用 `event.preventDefault?.()`。

鼠标拖动期间，元素或窗口失焦、打开上下文菜单，或移动事件的 `buttons` 明确显示主键已松开时，绑定器取消会话并释放捕获。缺少 `buttons` 时跳过按键判断，触控笔和触摸输入也跳过该判断。

## 工厂函数选择

只处理输入帧时，从 `one-touch/core` 导入 `createSession` 和 `CoreGestureOptions`。核心入口保留 `createGesture` 和 `GestureOptions` 兼容别名。根入口的 `createGesture` 安装默认预设。需要选择识别器时，从 `one-touch/manager` 导入 `createManager`。

React 和 Vue 的 `useGesture` 使用默认预设。用 `usePluginGesture` 按需注册时，传入引用稳定的 `plugins` 元组。`PluginGestureOptions` 根据元组推导回调和组合规则名称。按默认阈值，仅注册 Tap 时移动 9 px 仍可触发点击。加入 Pan 后，中间移动事件可使点击失效。
