# 快速开始

在 [Playground](playground.md) 体验图片预览、轮播、底部抽屉和滑动删除。还可以用同一次滑动[对比三种运动模型](playground.md?scene=motion)，在[画板](playground.md?scene=ink)回放压感笔迹，或试用[跨列拖放](playground.md?scene=board)和[图片裁剪](playground.md?scene=crop)。

调整[分栏布局](playground.md?scene=split)，转动[仪表盘旋钮](playground.md?scene=dial)，在[路径处理实验室](playground.md?scene=processing)比较轨迹算法，或体验[物理碰撞与跟随](playground.md?scene=sandbox)。

体验[手势意图与速度分析器](playground.md?scene=intent)、[坐标转换实验室](playground.md?scene=coordinates)、[手势配置对比器](playground.md?scene=comparison)、[插件依赖与生命周期](playground.md?scene=lifecycle)。

试用[触控笔与压感实验室](playground.md?scene=stylus)、[无限画布与边缘自动滚动](playground.md?scene=infinite)、[空间查询与动态吸附](playground.md?scene=spatial)、[无障碍网格编辑器](playground.md?scene=grid)。

体验[单手缩放浏览器](playground.md?scene=zoom)、[多指快捷操作面板](playground.md?scene=shortcuts)、[触点切换与连续变换](playground.md?scene=continuity)、[浏览器输入策略实验室](playground.md?scene=browser)。

从[页面边缘滑动返回](playground.md?scene=edge)，在[手势测试工作台](playground.md?scene=bench)验证识别阈值，用[自由变换编辑器](playground.md?scene=transform)调整明信片，或对比[智能投放区域](playground.md?scene=dropzone)的命中规则。

在[手势组合](playground.md?scene=rules)中比较同一次滑动触发的事件，或绘制自己的[手势模板](playground.md?scene=path)。[星图圈选](playground.md?scene=stars)展示空间索引和套索选择，[双指地图](playground.md?scene=map)展示平移、缩放与旋转。

用[虚拟摇杆](playground.md?scene=joystick)控制飞行，长按拖动[播放队列](playground.md?scene=sort)排序，体验[嵌套滚动的惯性传递](playground.md?scene=nested)，或用鼠标和触控板操作[地图](playground.md?scene=map)。

滑动[站点滚轮](playground.md?scene=wheel)，用双滑块[筛选时段](playground.md?scene=range)，对比[跨端输入](playground.md?scene=adapters)，或让一次手势[同步控制 SVG 和 Canvas](playground.md?scene=renderers)。

在[高级手势实验室](playground.md?scene=advanced)模拟三指操作，拖动[动画时间线](playground.md?scene=timeline)查看编排效果，对比[路径约束](playground.md?scene=constraints)，用[性能分析器](playground.md?scene=profiler)测量识别耗时。

在[嵌套手势](playground.md?scene=nested)中连续拖动列表和面板，在[海报排版](playground.md?scene=poster)中对齐和缩放图层，或在[插件系统](playground.md?scene=plugin)中调节事件阈值、检查插件依赖。

在 [Vue](../packages/vue.md) 和 [React](../packages/react.md) 组件中通过 `useGesture` 管理会话。浏览器使用元素引用，小程序使用 `handlers`，组件卸载时自动清理。

H5 使用 [bindGesture](../packages/dom.md) 绑定元素。微信原生、Taro React、Taro Vue 和 uni-app Vue 3 使用 [createTouchHandlers](../packages/miniprogram.md) 转发组件事件。每个区域只绑定一次。

```sh
pnpm add one-touch
```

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

需要区分单击与双击时，请在判定窗口内保留实例。计时和输入要求见 [API 参考](api.md)。

图片预览和画布编辑可参考[连续变换](../packages/one-touch.md)与[双指手势](../packages/recognizers.md)示例。

需要区分拖动、滑动或长按时，参见[手势组合与自定义识别器](composition.md)。

## 选择内置识别器 {#only}

默认派发顺序为 `tap`、`longPress`、`pan`、`swipe`、`pinch`、`rotate`、`twoFingerPan`、`transform`、`multiTouch`。通过 `only` 选择其中一部分，传入 `[]` 跳过全部内置识别器。`plugins` 始终按声明顺序追加。重复名称、未知名称、非数组值和未选中识别器的阈值配置会抛错。`singleTap` 和 `doubleTap` 是 `tap` 的事件。要配置双击，请选择 `tap` 并传入顶层 `doubleTap`。

```ts
import { createGesture } from 'one-touch'

const gesture = createGesture({
  only: ['pan', 'tap'],
  pan: { threshold: 6 },
  doubleTap: { interval: 250 },
  onDoubleTap: frame => console.log(frame.center),
  onPan: frame => console.log(frame.movement),
})
gesture.destroy()
```

React 和 Vue 的 `useGesture` 也接受 `only`。替换为相同名称集合会保留活动会话和定时器。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。 `only` 减少运行时安装和派发的工作量。要让构建工具移除未使用的识别器，请参考下方 `createManager` 的显式导入示例。

## 点击与中断处理 {#cancellation}

`onTap` 在每次符合条件的抬指时触发，双击时会触发两次。若单击和双击执行不同操作，使用 `onSingleTap` 和 `onDoubleTap`。默认等待第二次点击的时间为 300 ms。

默认配置下，多指操作结束后不会自动恢复单指拖动，系统取消一个触点时会结束整个会话。图片预览中，正常抬起一根手指后要继续拖动，只需开启 `pan.resumeAfterMultiTouch`。若系统取消一根手指后也要继续拖动，再设置 `pointerCancel: 'contact'`。

```ts
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mountPreview(surface: HTMLElement) {
  const gesture = createGesture({
    pointerCancel: 'contact',
    pan: { resumeAfterMultiTouch: true },
    onSingleTap: () => surface.classList.toggle('show-controls'),
    onDoubleTap: () => surface.classList.toggle('zoomed'),
    onPan: ({ delta }) => surface.scrollBy(-delta.x, -delta.y),
  })
  const unbind = bindGesture(surface, gesture, {
    touchAction: 'none',
    preventClick: true,
  })
  return () => {
    gesture.cancel()
    unbind()
    gesture.destroy()
  }
}
```

剩余手指从当前位置重新计算位移，达到阈值后开始新的拖动。窗口失焦仍会取消整个会话。`preventClick` 默认关闭，开启后会拦截 `panEnd` 后的下一次指针点击，保留键盘激活。解绑和销毁会静默清理状态。若界面依赖 `onPanCancel` 回滚，请在解绑和销毁前调用 `cancel()`。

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

React 和 Vue 的 `useGesture` 使用默认预设。用 `usePluginGesture` 按需注册时，传入引用稳定的 `plugins` 元组。`PluginGestureOptions` 根据元组推导回调和组合规则名称。按默认阈值，仅注册 Tap 时移动 9 px 仍可触发点击。加入 Pan 后，中间移动事件可使点击失效。

## 编程助手技能 {#agent-skill}

在 one-touch 源码仓库根目录运行以下命令，安装 `one-touch` 技能。

```sh
pnpm dlx skills add ./skills/one-touch
```

如需在多个项目中使用，可在命令末尾加上 `-g`。在 Codex 中输入「`$one-touch` 根据当前项目选择绑定方式，为 React 组件添加横向拖动，保留页面纵向滚动，并在组件卸载时清理资源」。
