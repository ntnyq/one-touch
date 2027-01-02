# React Hook

在 React 18 或 19 项目中安装 `one-touch`，从 `one-touch/react` 导入。也可以单独安装并导入 `@one-touch/react`。

## 导出

以下成员可从 `@one-touch/react` 或 `one-touch/react` 导入。

- **函数** [`useGesture`](../api/react.md#use-gesture)、[`usePluginGesture`](../api/react.md#use-plugin-gesture)
- **类型** [`UseGestureOptions`](../api/bindings.md#use-gesture-options)、[`PluginGestureOptions`](../api/bindings.md#plugin-gesture-options)、[`GestureBinding`](../api/bindings.md#gesture-binding)

`useGesture` 接收 `UseGestureOptions`，返回包含 `ref`、`handlers` 和 `gesture` 的 `GestureBinding`。

## 浏览器元素

在函数组件顶层调用 `useGesture(options?)`，将返回的 `ref` 传给一个元素。下面的组件在拖动时更新水平位置。

```tsx
import { useGesture } from 'one-touch/react'
import { useRef, useState } from 'react'

export function Surface() {
  const committed = useRef(0)
  const [x, setX] = useState(0)
  const { ref } = useGesture({
    touchAction: 'pan-y',
    pan: { threshold: 6 },
    onPan: ({ movement }) => setX(committed.current + movement.x),
    onPanEnd({ movement }) {
      committed.current += movement.x
      setX(committed.current)
    },
    onPanCancel: () => setX(committed.current),
  })
  return <div ref={ref}>X = {x}</div>
}
```

## 重新渲染与卸载

- `ref`、`handlers` 和 `gesture` 保持引用稳定。回调在提交后更新，重新渲染期间的拖动和待确认单击会继续使用最新回调。
- 修改阈值或[组合规则](../guide/composition.md)会重建会话。自定义插件按对象引用比较。将插件定义放在组件外，或用 `useMemo` 在配置变化时重新创建。
- 替换元素会解绑旧元素并恢复样式。卸载会清除定时器、监听和插件状态。Strict Mode 再次挂载会建立新会话。服务端渲染期间不安装插件。
- `gesture` 提供 [会话方法](core.md)。页面隐藏时调用 `gesture.cancel()`。临时暂停输入用 `disable()` 和 `enable()`。

## Taro React

通过 `useGesture<ITouchEvent>(options)` 保留原始事件类型。将 `handlers` 中的四个回调绑定到组件，见 [Taro React 示例](miniprogram.md#taro-react)。避免在同一区域重复绑定浏览器 `ref` 和触摸回调。

通过 `useState(createRecorder)` 在多次渲染间复用录制器，向 `useGesture` 传入 `onInput: recorder.onInput`。 详见[录制、回放与调试](devtools.md)。

## 重新渲染时的映射函数

使用 `useGesture({ mapPoint })` 时，通过 `useMemo` 缓存映射函数或将其定义在组件外。重新渲染时更换函数引用会重建会话，即使计算公式相同。

## 接入与升级

项目需安装 React 18 或 19。TypeScript 项目的 `@types/react` 与 React 主版本保持一致。可从 `one-touch/react` 或 `@one-touch/react` 导入 Hook。

[发布检查与兼容性](../develop/release.md)

## 配置稳定性

绑定使用 `Object.is` 比较普通插件配置对象的第一层字段。显式注册 `tap` 时，绑定还会分别比较 `options.tap.doubleTap` 下的 `interval` 和 `distance`。更新其他嵌套对象或数组时请传入新引用。

更换回调、调整选项字段顺序或用新数组按原顺序传入相同插件实例时，保留触点和计时器。替换 `mapPoint`、插件实例或阈值时，绑定会静默重建管理器。插件和规则的顺序参与比较。切换浏览器目标会静默重置旧绑定。需要回滚界面时，在解绑前调用 `gesture.cancel()`。

组件状态更新时，保持坐标系和附加识别器稳定。

```tsx
import type { Point } from 'one-touch'
import { useGesture } from 'one-touch/react'
import { createEdgeSwipe } from 'one-touch/recognizers'
import { useCallback, useMemo } from 'react'

export function useRow(left: number) {
  const mapPoint = useCallback(
    ({ x, y }: Point) => ({ x: x - left, y }),
    [left],
  )
  const plugins = useMemo(() => [createEdgeSwipe()] as const, [])
  return useGesture({ mapPoint, plugins })
}
```

## 按需注册识别器

React 和 Vue 的 `useGesture` 使用默认预设。用 `usePluginGesture` 按需注册时，传入引用稳定的 `plugins` 元组。`PluginGestureOptions` 根据元组推导回调和组合规则名称。按默认阈值，仅注册 Tap 时移动 9 px 仍可触发点击。加入 Pan 后，中间移动事件可使点击失效。

```ts
import { usePluginGesture } from 'one-touch/react'
import { createTap } from 'one-touch/recognizers'

const plugins = [createTap()] as const

export function useTapSurface() {
  return usePluginGesture({
    plugins,
    onTap: event => console.log(event.center),
  })
}
```

只更新回调时复用插件实例可保留活动触点。替换插件或改变顺序会重建管理器并清理定时器。重复名称会在安装时抛错。每次挂载独立维护状态。

## 浏览器输入策略

`pointerTypes` 按按下时的设备类型过滤，例如 `['touch', 'pen']`。省略时接受所有设备，空数组禁用触点输入。Touch Events 回退按 `touch` 处理。`preventClick: true` 需要注册了 `pan` 的管理器，在 `panEnd` 后捕获并拦截下一次指针点击。新按下会清除拦截标记，键盘点击保留。`preventContextMenu: true` 阻止目标上的默认菜单。两项默认关闭。传入 `signal` 后，调用 `AbortController.abort()` 会解绑；已中止的信号跳过绑定。

浏览器选项直接传给绑定。更改策略会重新绑定元素，等值的设备列表保留当前会话。

## 输入过滤与移出取消

`buttons` 是允许的鼠标按键位掩码，范围为 0 到 31。主键为 1（默认），次键为 2，中键为 4，后退和前进键分别为 8 和 16。设为 3 可接受主键或次键，0 禁用鼠标。使用次键拖动时，设置 `preventContextMenu: true` 避免浏览器菜单中断拖动。移动时允许的按键全部松开会取消会话。

`ignore` 接受 CSS 选择器（例如 `'button, input'`）或接收原始事件的判断函数。仅在按下时检查。目标匹配选择器或判断函数返回 `true` 时，忽略该触点及其后续的移动、抬起和取消。`cancelOnLeave` 默认关闭。开启后，移动或抬起时任一参与触点超出目标的 `getBoundingClientRect()` 会取消整个会话，包括待触发的长按。边界上的点仍有效，检查使用坐标映射前的浏览器坐标。

## 插件注册顺序

显式插件绑定从 `options[name]` 读取插件配置。浏览器策略保留在顶层。例如，`buttons: 1` 筛选指针输入，`options.buttons` 配置名为 `buttons` 的插件。传入等价配置或更换回调时保留当前手势。

默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。 替换为相同名称集合会保留活动会话和定时器。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

`useGesture` 将 `plugins` 排在选中的内置插件之后校验。按名称引用内置插件，例如 `requires: ['tap']`。`usePluginGesture` 仅校验显式传入的插件元组。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

通过 `binding.gesture` 访问手势实例。`subscribe(name, listener)` 和 `once(name, listener)` 根据已注册的插件推导事件名和载荷，均返回取消订阅函数。`extensions` 按插件名推导扩展，例如预设中的 `binding.gesture.extensions.tap?.hasPendingTap()`。需要显式标注时，预设使用 `GestureBinding<TRaw, typeof plugins>`，仅注册指定插件时使用 `GestureBinding<TRaw, typeof plugins, false>`。

在 `binding.gesture` 上调用 `getPlugins()`、`getDependencyGraph()` 和 `getPluginOptions(name)` 查询当前管理器。挂载前和卸载后返回 `undefined`，重建失败后仍可查询原管理器。 [查询示例](../develop/plugin-api.md#binding-inspection)

挂载前可以订阅。配置变更重建管理器时保留订阅，`once` 在首次调用前移除监听器。卸载时清除订阅。挂载前、插件缺席或卸载后，对应扩展为 `undefined`。重建成功后请重新读取扩展。若新插件安装失败，绑定会抛出原始异常。组件仍挂载时，原实例的触点、回调、订阅和定时器保持有效。

调用 `gesture.disable(name)` 或 `gesture.enable(name)` 控制单个插件。`gesture.disable()` 会取消当前会话并清理待执行任务。`gesture.enable()` 从下一次按下开始接收输入。管理器重建后保留各插件的启用状态。挂载后调用 `gesture.updateOptions(patch)` 按插件名更新配置，例如预设支持 `gesture.updateOptions({ pan: { threshold: 8 } })`。配置变化会取消当前手势并重新安装插件，保留订阅。补丁仅作用于当前管理器，未挂载时忽略。需要跨重建保留的配置请写入框架选项。
