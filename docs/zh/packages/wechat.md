# @one-touch/wechat

在小程序的 npm 目录运行 `pnpm add @one-touch/wechat`，然后在微信开发者工具中执行「工具 → 构建 npm」。将以下配置写入页面 JSON。三个组件均使用默认插槽。

<<< ../../../examples/wechat/components.json

<<< ../../../examples/wechat/components.wxml{html}

<<< ../../../examples/wechat/components.ts

## 事件与属性

- `ot-gesture` 在逻辑层识别单击、双击、长按和滑动。单击等待双击窗口结束。事件的 `detail.center` 为触点中心，`swipe` 另含位移 `movement`、末帧方向 `direction` 和平均速度 `velocity`（px/ms）。
- `ot-draggable` 支持单指平移。省略 `axis` 时可自由移动，设为 `x` 或 `y` 时锁定移动轴。第二指按下时取消。
- `ot-transform` 支持单指平移、双指缩放和旋转。使用正数 `min-scale`、`max-scale` 限制倍率，初始倍率为 1。`rotatable` 默认为 `true`。同时指定 `origin-x` 和 `origin-y`（变换前元素中心的视口坐标，单位为 px）即可保持缩放焦点。第三指按下时取消。

## 渲染模式和移动事件

`ot-draggable` 和 `ot-transform` 使用相同的手势计算逻辑。默认 `render-mode="auto"` 在 WebView 中使用 WXS，在 Skyline 中优先使用 Worklet。指定 `wxs` 可直接更新节点样式，指定 `js` 则由逻辑层逐帧调用 `setData`。各模式均使用 `catchtouchmove`。切换渲染模式、手势或移动轴时，组件丢弃未提交的变换，并从上一次提交的位置继续。

`emit-move` 默认关闭。启用后首次移动立即通知，后续按事件时间戳间隔发送。`move-interval` 默认 16 ms，设为 0 时逐次发送。节流只影响移动通知。抬指和取消立即提交，取消时 `detail.cancelled` 为 `true` 并恢复本次手势起点。变换结果包含 `x`、`y`（px）、`scale`（倍率）和 `rotation`（度）。

| 组件         | gesture           | 移动事件  | 结束事件     | 行为                   |
| ------------ | ----------------- | --------- | ------------ | ---------------------- |
| ot-draggable | 固定              | drag      | dragend      | 单指拖动               |
| ot-transform | transform（默认） | transform | transformend | 平移、缩放和旋转       |
| ot-transform | pan               | pan       | panend       | 单指平移               |
| ot-transform | pinch             | pinch     | pinchend     | 双指仅改变倍率         |
| ot-transform | rotate            | rotate    | rotateend    | 双指仅改变角度         |
| ot-transform | swipe             | 无        | swipe        | 单指滑动，保持视图位置 |

`swipe` 要求位移至少 30 px、平均速度至少 0.3 px/ms，持续时间大于 0 且不超过 500 ms。达到阈值后返回 `center`、`movement`、`velocity` 和按总位移计算的 `direction`。取消或增加触点时不发送事件。独立缩放、旋转需出现两个触点，最后一指抬起才结束。

平移从 (0, 0) 开始，`axis="auto"` 按首次非零位移的主轴锁定方向，相同位移时选横轴，下一次手势重新判断。用 `min-x`、`max-x`、`min-y`、`max-y` 限制位移。页面隐藏时丢弃未提交的变换，重新挂载时恢复初始值。三个组件及 Behavior 都支持 `disabled`。禁用会中止当前手势并取消待发事件。

## 惯性、吸附和回弹

`ot-draggable` 和 `ot-transform` 的 `pan`、`transform` 模式支持以下平移属性。这些属性默认关闭。未启用倍率回弹和角度吸附时，缩放倍率和旋转角度在动画期间保持不变。

| 属性               | 类型     | 行为                                                                                                         |
| ------------------ | -------- | ------------------------------------------------------------------------------------------------------------ |
| `inertia`          | Boolean  | 根据最近一次单指移动速度预测停止位置。速度按轴限制为 ±3 px/ms，超过 80 ms 的旧采样以及换指时的速度会被丢弃。 |
| `snap-x`、`snap-y` | Number[] | 按轴选择距离预计停点最近的有效坐标（px）。跳过越界值，等距时取数组中较早的值。锁定方向时只吸附活动轴。       |
| `rebound`          | Number   | 正数指定越界拖动的最大弹性距离（px）。松手后回到边界内，设为 0 时直接限制位置。                              |

```xml
<ot-draggable axis="x" min-x="{{0}}" max-x="{{160}}"
  inertia="{{true}}" snap-x="{{[0, 80, 160]}}" rebound="{{36}}"
  bind:dragend="report" bind:settle="report">
  <view>横向拖动后松手</view>
</ot-draggable>
```

先按指数衰减预测停点，再应用边界和吸附。目标发生修正时，默认使用 600 ms 的临界阻尼弹簧动画。`dragend`、`panend` 或 `transformend` 在抬指时报告释放位置。实际发生动画且正常结束时，`settle` 发送一次最终的 `{ x, y, scale, rotation }`。新触摸从最近显示的位置接管。取消手势、禁用、切换模式、隐藏或卸载时，旧动画不会再提交结果。移动事件节流不影响动画。

## 嵌套滚动与轨迹回放

`ot-draggable` 和 `gesture="pan"` 的 `ot-transform` 支持以下配置。默认 `axis-threshold` 为 0，`handoff` 关闭。

```xml
<ot-draggable id="child" axis="y" axis-threshold="{{8}}" handoff="{{true}}"
  min-y="{{-64}}" max-y="{{64}}" bind:handoff="onHandoff">
  <view>Drag</view>
</ot-draggable>
```

- 从按下位置累计位移，横纵位移绝对值的最大值达到阈值（px）时计入全部位移。等距优先横向。阈值内抬指不发送拖动事件。单独设置阈值时，用 `axis="auto"` 锁定主轴。
- 启用 `handoff` 后每次触摸只判定一次主轴。与固定轴垂直时，外层接收主轴位移（`reason: 'direction'`），子组件不触发拖动事件。其余情况由子组件先移动，到达边界后将当帧剩余位移交给外层（`reason: 'edge'`）。此时关闭越界弹性，反向移动由子组件立即接管。
- `handoff` 的 `detail` 包含 `axis`、`delta` 和 `reason`。`delta` 为手指本帧未被消耗的位移（px），向右或向下为正。仅非零时发送，包含抬指末帧，独立于移动事件节流。取消时子组件复位，外层已消费的滚动保留。
- 组件仍使用 `catchtouchmove`。父页面监听 `bind:handoff`，纵向移交时将 `scrollTop - delta` 限制在有效范围内，再更新 `scroll-view` 的 `scroll-top`。用 `bindscroll` 同步实际滚动位置。

通过 `this.selectComponent('#child').replayPan(frames)` 回放单次拖动。按时间顺序传入包含 `type`、`timeStamp`（ms）、`touches` 和 `changedTouches` 的帧。触点提供 `identifier`、`clientX` 和 `clientY`。返回每帧的时间、可选的 `view` 和 `handoff`。回放基于当前已提交位置，在逻辑层计算至抬指或取消，不更新视图、不派发事件、不播放松手动画。其他手势模式返回空数组。

运行 `pnpm run example:wechat`，打开「嵌套滚动与轨迹回放」。初始纵向轨迹上移 110 px，子组件最终位于 −62 px，两次移交分别为 −32 px 和 −16 px。

<<< ../../../examples/wechat/nested.wxml{html}

<<< ../../../examples/wechat/nested.ts

<<< ../../../examples/wechat/panTrace.ts

## 手势组合与激活条件

`ot-gesture` 和 `createGestureBehavior()` 接受 `gestures` 数组和 `composition`。可选名称为 `tap`、`doubleTap`、`longPress`、`swipe`、`pan`、`pinch`、`rotate`。单击和双击共用一个识别器，分别监听 `singletap` 和 `doubletap`。名称去重并忽略未知值。省略或没有有效名称时沿用原有点击、长按与滑动识别。更换组合会清理旧计时器。

- `race` 由最先发出事件的识别器获得本次手势。
- `exclusive` 按数组顺序确定优先级，前面的识别器失败后才派发后续识别器的待发事件。
- `simultaneous` 允许同时识别，例如双指缩放和旋转。

平移事件为 `panstart`、`pan`、`panend` 和 `pancancel`。缩放和旋转通过 `pinch` 和 `rotate` 提供 `scale` 和 `rotation`（度）。组件仅通知识别结果。要自动移动视图，请使用 `ot-draggable` 或 `gesture="pan"` 的 `ot-transform`，它们支持以下可选条件。

| 属性                           | 规则                                                                                |
| ------------------------------ | ----------------------------------------------------------------------------------- |
| `direction`                    | 初始方向为 `left`、`right`、`up` 或 `down`。激活后允许反向拖动。                    |
| `max-angle`                    | 与指定方向或轴的最大偏角，0 至 90 度，含端点。                                      |
| `min-distance`、`min-velocity` | 从起点计算直线距离（px）和平均速度（px/ms）。                                       |
| `activation-delay`             | 达到指定时长（ms）后，在下一次满足条件的输入帧激活。                                |
| `min-pointers`、`max-pointers` | 达到最少触点数时开始计时，跟踪当时第一个触点的标识。默认最少 1 指，最多与最少相同。 |

启用条件后监听 `activate`、`fail`、`cancel`。失败和取消通过 `detail.reason` 说明原因。距离、速度或时长未满足时继续等待，角度或方向冲突时立即失败。启用 `handoff` 后拒绝的方向仍可移交。超出触点上限会取消已激活的拖动并复位。主指离开或触点低于下限时正常结束。`replayPan` 的逐帧结果增加可选的 `decision`。

## 滚动协调器

在页面 `usingComponents` 中注册 `"ot-scroll-coordinator": "@one-touch/wechat/scroll-coordinator"`。组件内置一个 `scroll-view`，根据内容和视口尺寸计算列表范围。异步内容布局完成后可调用 `this.selectComponent('#list').refresh()`。

```xml
<ot-gesture gestures="{{['swipe', 'pan']}}" composition="exclusive"
  bind:swipe="report" bind:pan="report">
  <view>Swipe or pan</view>
</ot-gesture>
<ot-scroll-coordinator id="list" strategy="bidirectional" size="{{300}}"
  extents="{{[80, 40]}}" inertia="{{true}}" snap="{{true}}" bind:change="onChange">
  <view wx:for="{{rows}}" wx:key="*this">{{item}}</view>
</ot-scroll-coordinator>
```

`axis` 默认 `y`，可设为 `x`。`size` 默认 240 px，`axis-threshold` 默认 6 px。`extents` 按从外到内的顺序指定每层可移动的距离（px），组件按总位移平移视口。示例中向上移动 150 px，抽屉展开 80 px，折叠区移动 40 px，列表滚动 30 px。用 `change.detail.layers`、`offset` 和 `position` 读取各层位移、外层总位移和列表滚动位置。

| `strategy`            | 位移分配                                         |
| --------------------- | ------------------------------------------------ |
| `child-first`（默认） | 列表优先，再从内到外。                           |
| `parent-first`        | 从最外层到列表。                                 |
| `bidirectional`       | 向上或向左从外到内，反向时列表先回到起点。       |
| `direction`           | 锁定主轴，同轴按列表优先处理，垂直方向交给外层。 |

剩余位移通过 `handoff` 发送。多个独立容器由页面调用上一级组件的 `consume(event.detail)` 串联，返回值为尚未消费的位移。每段剩余位移只转发一次。可选的 `inertia` 使用同一条衰减曲线连续跨越各层，`snap` 在松手或惯性结束后将外层吸附到较近端点。两者默认关闭。新触摸、隐藏、卸载和重新测量会中断动画。

运行 `pnpm run example:wechat`，打开「手势组合与底部抽屉」，可切换组合策略、左滑删除、按住 400 ms 后拖动，以及上下拖动列表。

<<< ../../../examples/wechat/coordination.json

<<< ../../../examples/wechat/coordination.wxml{html}

<<< ../../../examples/wechat/coordination.ts

## 组件控制与多指回放

在页面 `onReady` 后通过 `selectComponent` 获取 `draggable` 或 `transform` 实例。以下示例中的 `recording` 是微信触摸帧数组或 OneTouch DevTools 的录制对象。

```js
const photo = this.selectComponent('#photo')
photo.setTransform({ x: 20 })
photo.animateTo({ scale: 2, rotation: 90 }, { duration: 400 })
const samples = photo.replay(recording, {
  includeAnimation: true,
  includeDecisions: true,
  frameInterval: 16,
})
const { events, decisions } =
  this.selectComponent('#competition').replay(recording)
```

- `getState()` 返回 `gesture`、`renderer`、`enabled`、`active`、`animating` 和 `transform`。`getTransform()` 返回独立的位置快照。WXS 默认在触点变化或识别决策时同步，松手动画按经过时间估算。需要在移动中读取位置或调用 `stop()` 时，设置 `sync-state="{{true}}"`，每次移动会增加一次跨层调用。
- `setTransform(patch)` 立即提交指定字段。平移单位为 px，旋转单位为度，缩放比例须大于零。`draggable` 只修改平移。修改位置或缩放边界会中断当前操作，并将已提交值限制到新范围。
- `animateTo(patch, { duration })` 默认持续 300 ms，传入 0 立即完成。正常完成触发一次 `settle`。Skyline 支持 Worklet 时使用共享时钟，其他情况由 JS 定时更新。新触摸从中断位置继续。
- `stop()` 保留当前采样位置，`cancel()` 回到最近提交的位置，`reset()` 恢复边界内的初始变换。`disable()` 暂停触摸输入，`enable()` 恢复输入，父级 `disabled` 仍然生效。

`replay(source, options)` 从已提交位置同步计算，不修改组件、触发页面事件或启动真实动画。原生帧格式同 `replayPan`。DevTools 格式为 `{ version: 1, frames }`，每帧含 `type`（`start`、`move`、`end`、`cancel`）、非递减的毫秒时间戳 `timeStamp`、`points` 和 `changedPoints`。触点使用 `{ id, x, y }`。换指时保留各指标识，抬指时在变化列表中提供最后坐标。

运动组件默认使用当前手势，可用 `gesture` 指定回放手势。返回数组按时间记录输入、变换和移交。`includeDecisions` 增加主轴、激活决策、已消费位移和剩余位移。`includeAnimation` 增加惯性、吸附、回弹的 `animation` 和 `settle` 帧。`frameInterval` 默认 16 ms，最小 1 ms。下一次触摸会截断尚未结束的动画。`gesture` 组件及 Behavior 的 `replay(source)` 使用独立逻辑时钟，返回 `events` 和 `decisions`，可检查互斥结果和延迟确认的点击。

手势组件回放会保留 `isHandoff`，移交帧不会触发点击或长按。录制结束时若仍有触点，时钟停在最后一帧。全部抬起后才会继续执行延迟确认。

### 图片预览

<<< ../../../examples/wechat/preview.json

<<< ../../../examples/wechat/preview.wxml{html}

<<< ../../../examples/wechat/preview.ts

### 轨迹与竞争决策

<<< ../../../examples/wechat/trace.json

<<< ../../../examples/wechat/trace.wxml{html}

<<< ../../../examples/wechat/trace.ts

## Skyline Worklet

在 `project.config.json` 的 `setting` 中设置 `compileWorklet: true`。使用 Skyline 页面时，在 `app.json` 中设置 `"lazyCodeLoading": "requiredComponents"`。示例的「Skyline 动画」页面使用 `renderer: "skyline"` 和 `componentFramework: "glass-easel"`，与「原生手势组件」页面共用模板和脚本。拖动橙色区域，分别切换惯性、吸附和回弹，比较释放位置和最终停点。

`render-mode="worklet"` 在 Skyline 中使用共享变量和 `applyAnimatedStyle` 绑定样式。逻辑层处理输入，UI 线程按共享时钟采样释放动画。缺少所需接口或在 WebView 强制选择 Worklet 时回退到 JS。WXS 使用渲染层帧回调，缺少帧回调时直接完成定位。JS 使用定时器按实际经过时间采样。本地测试检查 WXML 和 WXS 编译、Worklet 指令保留、模拟时钟和样式解绑。设备帧率及延迟待真机测量。

## 已有组件

`createGestureBehavior()` 返回传给微信 `Behavior` 的配置。每个实例独立管理计时器，页面隐藏时取消识别，卸载时销毁。

通过 `gestures` 数组选择识别器。默认启用 `tap`（含双击）、`longPress` 和 `swipe`，可选 `pan`、`pinch` 和 `rotate`。至少选择两项后，`composition` 支持 `race`、`exclusive` 和 `simultaneous`。配置变化会重建会话。

```ts
import { createGestureBehavior } from '@one-touch/wechat'

const options = createGestureBehavior()
```

```js
Component({ behaviors: [Behavior(options)] })
```

```xml
<view bindtouchstart="otTouchStart" bindtouchmove="otTouchMove"
  bindtouchend="otTouchEnd" bindtouchcancel="otTouchCancel" catchlongpress="otStopLongPress">
  <slot />
</view>
```

运行 `pnpm run example:wechat`，导入 `examples/wechat/dist/miniprogram`，在首页进入「原生手势组件」。页面的 `report` 方法展示事件，`toggle` 用于测试卸载和重新挂载。

## 图片视口与坐标

给 `ot-transform` 设置明确的宽高，插槽内的图片填满组件内容区。`content-width`、`content-height` 指定原图像素尺寸，省略的维度取视口尺寸。`fit="contain"` 显示整张图，`cover` 填满视口，`none` 保留原始尺寸。倍率 1 对应适配后的尺寸。启用 `auto-bounds` 后，旋转矩形的轴对齐包围盒决定平移范围，短边居中，取代固定平移边界。页面尺寸改变后自动测量，局部布局或页面滚动改变中心位置后调用 `refreshBounds()`。

`double-tap-scale` 为正时，双击在基础倍率和目标倍率之间切换。双击与双指缩放优先保持焦点，边界限制优先于焦点位置。`scale-rebound` 指定倍率越界的弹性范围，默认 0。`snap-angles` 按 360° 周期匹配，松手时吸附到 `snap-tolerance` 度以内最近的角度。默认无吸附点。

用 `isTransformInstance(value)` 检查组件实例。`zoomTo(scale, focus?)` 设置倍率，`zoomBy(factor, focus?)` 乘以相对倍率。焦点默认取视口中心，指定时使用触点的 client 坐标。`rotateTo(degrees)` 设置绝对角度，`fitToView()` 恢复初始视图。`screenToContent(point)` 将 client 像素转换为相对原图左上角的像素，`contentToScreen(point)` 执行逆转换。

## 轮播与滚动移交

在页面 JSON 注册 `ot-gesture-group` 为 `@one-touch/wechat/gesture-group`，每个交互区域单独使用一组。组内的 `ot-draggable` 和 `ot-transform` 通过唯一的 `gesture-id` 参与竞争。候选按 `priority` 降序、同级按 ID 升序处理。`wait-for` 等待指定成员失败，`simultaneous-with` 允许同时识别，`blocks` 优先禁止同时识别。以上关系属性均传 ID 数组。重复 ID 和循环等待会抛出异常。禁用或卸载的成员退出竞争。组内触摸统一走逻辑层，WebView 使用 JS，Skyline 可使用 Worklet 播放释放动画。调用组实例的 `replay(frames)` 查看每帧的 `accepted`、`failed` 和 `views`。

图片启用 `handoff` 后，到达边界的剩余位移由等待该图片的同轴拖动组件接收。组内已分配的位移无需再次转发。独立的 `ot-scroll-coordinator` 通过页面监听 `handoff`，将 `event.detail` 传给接收方的 `consume` 一次。`handoff-mode` 默认 `distance`，`none` 关闭事件，`momentum` 增加 `velocity`（px/ms）、`phase`（drag 或 inertia）和 `timeStamp`（ms）。两端启用 `inertia`，接收方消费完整的惯性位移后继续衰减。新触摸开始时调用另一容器的 `interrupt()`。

`inertia-options` 支持 `maxVelocity`（默认 3 px/ms）、`velocityWindow`（默认 80 ms）和 `deceleration`（每毫秒速度保留比例，取值在 0 与 1 之间，默认 exp(-0.005)）。拖动和变换组件的 `snap-mode` 支持默认的 `nearest`（按惯性投影就近吸附）、`direction`（沿松手方向）、`velocity`（按速度投影，可跨档）和 `mandatory`（按松手位置就近吸附）。`spring-options` 支持刚度 `stiffness`、阻尼 `damping`、质量 `mass` 和时长 `duration`（ms），默认值依次为 400、40、1、600。命令动画可调用 `photo.animateTo({ scale: 2 }, { type: 'spring', stiffness: 180, damping: 24, duration: 450 })`。

## 相册、抽屉与侧滑操作

在页面 JSON 的 `usingComponents` 中按需注册以下路径。组件均支持 `disabled`。运行 `pnpm run example:wechat` 后，在首页打开「相册与底部抽屉」。

| 组件路径                          | 属性和事件                                                                                                                                                                                                                                               |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@one-touch/wechat/image-preview` | 给组件设置明确高度。传入图片地址数组 `images` 和从 0 开始的 `current`。双击在原始倍率和 `double-tap-scale`（默认 3）之间切换，双指缩放上限为 `max-scale`（默认 5）。原始倍率下横滑至少 48 px 切图，开启 `swipe-to-close` 后下滑至少 48 px 触发 `close`。 |
| `@one-touch/wechat/carousel`      | 设置高度、`images` 和 `current`。使用原生 swiper，`circular` 开启循环。两个图片组件都通过 `change` 返回 `detail.current`。非循环模式下，从首尾向外横滑至少 48 px 触发 `handoff`，返回 `current` 和有符号位移 `delta`（px）。                             |
| `@one-touch/wechat/bottom-sheet`  | 固定在页面底部。按升序排列 `snap-points` 中不重复的有限正数（可见高度，px），空列表使用 `[120, 360]`。`initial-index` 默认 0。换档结束触发 `change`，返回 `index` 和 `height`。开启 `close-on-swipe` 后增加高度为 0 的关闭位置，到达后触发 `close`。     |
| `@one-touch/wechat/swipe-cell`    | 默认插槽放行内容，`right` 插槽放操作按钮。`right-width` 默认 96 px。到达端点触发 `open` 或 `close`。`auto-close` 默认开启，展开后点击本行收起，也可调用实例的 `close()`。                                                                                |

页面负责在 `change` 时同步图片索引、在 `close` 时隐藏预览或卸载抽屉，以及在操作按钮的点击回调中删除对应数据。

## 场景回放和性能统计

`ot-transform`、`ot-draggable` 和 `ot-gesture-group` 支持 `replayScenario(steps, { frameInterval, overrides })`。从组件已提交的位置开始，复制配置后应用 `overrides`。回放同步执行，不修改页面、派发事件或启动计时器。返回的每个样本包含 `timeStamp`、`type` 和 `views`。单组件使用 `views.self`，手势组按 `gesture-id` 索引，触摸帧另含 `accepted` 和 `failed`。

- `ScenarioStep` 的 `touch` 步骤接收 `frames: ReplaySource`，帧时间相对该步骤开始时刻。`wait` 的 `duration` 按毫秒推进动画，`frameInterval` 默认 16 ms，最小 1 ms。回放停在最后一步，最多返回 100000 个样本。
- `command` 支持 `reset`、`stop`、`cancel`、`zoomTo`（`scale`、可选 `focus`）、`setTransform` 和 `animateTo`（`view`、可选动画 `options`）。组内命令用 `target` 指定成员。`resize` 接收正数 `width`、`height` 和可选的 `left`、`top`（px）。`hide` 丢弃未提交的变换并中断动画，`show` 恢复输入。
- 两个运动组件的 `sync-mode` 优先于 `sync-state`。WXS 在按下时同步以中断旧动画。`end` 仅在结束或取消时再次同步，`decision` 增加触点变化和识别决策，`interval` 还会同步首次移动及之后间隔至少 `sync-interval`（默认 50 ms）的移动，`frame` 每帧同步。省略时沿用 `sync-state`。移动通知仍由 `emit-move` 和 `move-interval` 控制。JS 跳过相同的预览值，前一次写入完成前仅保留最新预览。

在运动组件上调用 `startProfile()`，执行操作后调用 `stopProfile()`。重新开始会清空统计，卸载时丢弃采样。未开始时停止返回 `null`。报告记录 `duration`（ms）、`setData`、WXS 的 `bridgeCalls` 和对应的每秒速率。独立 JS 输入识别耗时 `inputMs`、输入至预览写入回调的时间 `inputToViewMs`、写入回调耗时 `setDataMs` 和 JS 动画定时器间隔 `frameMs` 分别保留前 4096 个样本，报告数量及 P50、P95、P99。无样本的分位数为 `null`。`missedFrameRatio` 按 16 ms 的定时器间隔估算。屏幕呈现延迟和实际丢帧率留待真机测量。

### 本地回归数据

以 P5.2 为基线，单指按下后每毫秒移动 1 px，共移动 60 次，第 61 ms 在 61 px 抬指。关闭移动通知，每 16 ms 处理一次模拟视图回调。JS 的 `setData` 从 62 次降至 5 次。WXS 从逐帧同步改为 50 ms 间隔同步后，跨层调用从 63 次降至 5 次。两次测试的最终位置均为 61 px。回归用例见 `packages/platforms/wechat/tests/scenario.test.ts`。

同一构建配置下，`dist/miniprogram` 全部文件的原始大小从 251895 字节增加到 313807 字节，逐文件 gzip 后合计从 70004 字节增加到 89025 字节。

### 示例源码

<<< ../../../examples/wechat/presets.json

<<< ../../../examples/wechat/presets.wxml{html}

<<< ../../../examples/wechat/presets.ts

<<< ../../../examples/wechat/scenario.wxml{html}

<<< ../../../examples/wechat/scenario.ts

## 导出

- **函数** [`createGestureBehavior`](../api/wechat.md#create-gesture-behavior)、[`isTransformInstance`](../api/wechat.md#is-transform-instance)
- **类型** [`DraggableInstance`](../api/wechat.md#draggable-instance)、[`GestureDecision`](../api/wechat-motion.md#gesture-decision)、[`GestureInstance`](../api/wechat.md#gesture-instance)、[`HandoffDetail`](../api/wechat-motion.md#handoff-detail)、[`InertiaOptions`](../api/wechat-motion.md#inertia-options)、[`ReplayOptions`](../api/wechat-replay.md#replay-options)、[`ReplaySample`](../api/wechat-replay.md#replay-sample)、[`ReplaySource`](../api/wechat-replay.md#replay-source)、[`ScenarioStep`](../api/wechat-replay.md#scenario-step)、[`ScrollCoordinatorInstance`](../api/wechat.md#scroll-coordinator-instance)、[`SpringOptions`](../api/wechat-motion.md#spring-options)、[`TransformInstance`](../api/wechat.md#transform-instance)、[`TransformOptions`](../api/wechat-motion.md#transform-options)、[`TransformState`](../api/wechat-motion.md#transform-state)

## 本地编译测试

在仓库根目录运行以下命令，检查发布包中的组件模板和 WXS 语法。测试优先使用非空的 `WECHAT_WCC`。变量未设置或为空时，测试会在 macOS 和 Windows 的微信开发者工具常用安装目录中查找 `wcc`。自动检测未找到可执行文件时，仅跳过此项检查。

```sh
pnpm run test:packages wechat.release.ts
WECHAT_WCC=/path/to/wcc pnpm run test:packages wechat.release.ts
```
