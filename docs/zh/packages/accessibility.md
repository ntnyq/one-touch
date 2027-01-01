# @one-touch/accessibility

键盘操作、焦点管理、状态播报与减少动态效果。

## 导出

- **函数** [`createKeyboardDrag`](../api/accessibility.md#create-keyboard-drag)、[`createKeyboardResize`](../api/accessibility.md#create-keyboard-resize)、[`createKeyboardSort`](../api/accessibility.md#create-keyboard-sort)、[`createKeyboardNavigation`](../api/accessibility.md#create-keyboard-navigation)、[`createFocusManager`](../api/accessibility.md#create-focus-manager)、[`createAnnouncer`](../api/accessibility.md#create-announcer)、[`createReducedMotion`](../api/accessibility.md#create-reduced-motion)
- **类型** [`KeyboardChange`](../api/accessibility.md#keyboard-change)

## 用法

也可从 `one-touch/accessibility` 导入相同 API。

### 键盘编辑

每个控件使用独立实例。`createKeyboardDrag(step, options?)` 和 `createKeyboardResize(step, options)` 复用 `@one-touch/interactions` 的移动与尺寸约束。步长使用正的本地坐标单位，调整尺寸时指定操作边。小于网格间距的位移会累积，超出边界或尺寸限制的位移会被丢弃。`createKeyboardSort(count, columns)` 按行优先顺序返回源索引和最终插入索引。纵向列表使用一列。

调用 `handle(key, input, repeat?)`，传入矩形或排序索引。空格或回车记录初始值，方向键预览，再次按空格或回车提交。Escape 或 `cancel()` 恢复初始值。处理成功时返回 `KeyboardChange`，包含 `initial`、`value` 和 `phase`（`start`、`preview`、`commit`、`cancel`）。忽略 undefined 结果。预览时更新显示，提交时保存数据。

### 焦点与反馈

- `createKeyboardNavigation(count, columns, disabled?)(index, key)` 沿行或列移动，跳过禁用索引，到达边界时保持原位。Home 和 End 定位到首尾可用项。其他按键返回 undefined。
- `createFocusManager(count, columns, focus, disabled?)` 管理单个 Tab 停靠点。渲染时读取 `tabIndex(i)`，原生焦点变化时调用 `sync(i)`，导航键交给 `handle(key)`。宿主通过回调将焦点移到新目标。没有可用项时 `index` 为 −1。布局或禁用列表变化时重新创建实例。
- `createAnnouncer(publish)` 将本地化文本发送到宿主的实时播报区域，跳过连续重复消息。传入空字符串可清空内容。`createReducedMotion(readPreference)` 每次调用时读取宿主偏好，返回零或原始毫秒数。时长为零时直接应用最终状态。

浏览器中可用 `one-touch/dom` 的 `bindKeyboard` 绑定有名称且可聚焦的控件。保留 Tab 导航与原生激活行为。失焦时取消，卸载时移除监听器。

```ts
import { createKeyboardSort, createAnnouncer } from '@one-touch/accessibility'

const sort = createKeyboardSort(4, 1)
const announce = createAnnouncer(console.log)
sort.handle(' ', 0)
sort.handle('ArrowDown', 0)
const result = sort.handle('Enter', 0)
if (result?.phase === 'commit') announce(String(result.value + 1)) // 2
```

### 浏览器绑定

在有名称的可聚焦拖动手柄上调用以下函数。将已挂载的 `role="status"` 元素传给 `status`。失焦时恢复原位置，卸载时调用返回的清理函数。

```ts
import {
  createAnnouncer,
  createKeyboardDrag,
  createReducedMotion,
} from 'one-touch/accessibility'
import { bindKeyboard } from 'one-touch/dom'
import type { Rect } from 'one-touch/math'

export function bindHandle(
  handle: HTMLElement,
  status: HTMLElement,
  initial: Rect,
) {
  const drag = createKeyboardDrag(5)
  const announce = createAnnouncer(message => {
    status.textContent = message
  })
  const query = window.matchMedia('(prefers-reduced-motion: reduce)')
  const duration = createReducedMotion(() => query.matches)
  let saved = initial

  function render(rect: Rect) {
    handle.style.transition = `transform ${duration(100)}ms`
    handle.style.transform = `translate(${rect.x}px, ${rect.y}px)`
    announce(`X ${rect.x}, Y ${rect.y}`)
  }

  const detach = bindKeyboard(handle, (key, repeat) => {
    const change = drag.handle(key, saved, repeat)
    if (!change) return false
    if (change.phase === 'commit') saved = change.value
    render(change.value)
    return true
  })

  function cancel() {
    if (drag.cancel()) render(saved)
  }

  handle.addEventListener('blur', cancel)
  return () => {
    detach()
    handle.removeEventListener('blur', cancel)
    cancel()
  }
}
```
