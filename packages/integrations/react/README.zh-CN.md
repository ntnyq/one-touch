# @one-touch/react

[English](README.md) · 简体中文

在 React 18 或 19 项目中安装 `one-touch`，从 `one-touch/react` 导入。也可以单独安装并导入 `@one-touch/react`。

## 导出

以下成员可从 `@one-touch/react` 或 `one-touch/react` 导入。

- **函数** `useGesture`、`usePluginGesture`
- **类型** `UseGestureOptions`、`PluginGestureOptions`、`GestureBinding`

`useGesture` 接收 `UseGestureOptions`，返回包含 `ref`、`handlers` 和 `gesture` 的 `GestureBinding`。

## 浏览器元素

在函数组件顶层调用 `useGesture(options?)`，将返回的 `ref` 传给一个元素。下面的组件在拖动时更新水平位置。

```tsx
import { useGesture } from '@one-touch/react'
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
- 修改阈值或[组合规则](https://one-touch.ntnyq.dev/zh/guide/composition)会重建会话。自定义插件按对象引用比较。将插件定义放在组件外，或用 `useMemo` 在配置变化时重新创建。
- 替换元素会解绑旧元素并恢复样式。卸载会清除定时器、监听和插件状态。Strict Mode 再次挂载会建立新会话。服务端渲染期间不安装插件。
- `gesture` 提供 [会话方法](https://one-touch.ntnyq.dev/zh/packages/core)。页面隐藏时调用 `gesture.cancel()`。调用 `disable()` 暂停输入，调用 `enable()` 恢复输入。

## Taro React

通过 `useGesture<ITouchEvent>(options)` 保留原始事件类型。将 `handlers` 中的四个回调绑定到组件，见 [Taro React 示例](https://one-touch.ntnyq.dev/zh/packages/miniprogram#taro-react)。避免在同一区域重复绑定浏览器 `ref` 和触摸回调。

通过 `useState(createRecorder)` 在多次渲染间复用录制器，向 `useGesture` 传入 `onInput: recorder.onInput`。 详见[录制、回放与调试](https://one-touch.ntnyq.dev/zh/packages/devtools)。

## 重新渲染时的映射函数

使用 `useGesture({ mapPoint })` 时，通过 `useMemo` 缓存映射函数或将其定义在组件外。重新渲染时更换函数引用会重建会话，即使计算公式相同。

## 接入与升级

项目需安装 React 18 或 19 作为对等依赖。TypeScript 项目的 `@types/react` 与 React 主版本保持一致。可从 `one-touch/react` 或 `@one-touch/react` 导入 Hook。

[发布检查与兼容性](https://one-touch.ntnyq.dev/zh/develop/release)

## 配置稳定性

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

只更新回调时复用插件实例可保留活动触点。替换插件或改变顺序会重建管理器并清理定时器。重复名称会在安装时抛错。每次挂载独立维护状态。需要访问有类型推导的 `extensions` 时，直接使用 `createManager` 管理实例。
