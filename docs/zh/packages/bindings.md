# @one-touch/bindings

框架适配器共用此包。使用 [Vue](vue.md) 或 [React](react.md) 时由对应入口管理生命周期。开发其他框架适配器时，可直接安装 `@one-touch/bindings`。

若 `binding.ref(element)` 注册浏览器监听器失败，可再次调用该方法重试。解除绑定抛错时，`dispose()` 仍会销毁管理器并重新抛出第一个异常。

设置 `touchAction: 'compute'` 后，DOM 绑定按已启用的识别器推导滚动和缩放策略。横向拖动可用 `only: ['pan']` 和 `pan: { axis: 'x' }` 保留纵向滚动和页面双指缩放。省略 `touchAction` 保留现有 CSS，显式 CSS 值优先。

## 导出

- **函数** [`createBinding`](../api/bindings.md#create-binding)、[`createPluginBinding`](../api/bindings.md#create-plugin-binding)
- **类型** [`GestureBinding`](../api/bindings.md#gesture-binding)、[`UseGestureOptions`](../api/bindings.md#use-gesture-options)、[`PluginGestureOptions`](../api/bindings.md#plugin-gesture-options)

控制器提供 `binding: GestureBinding`、`update(options)` 和 `dispose()`。`update` 接收 `UseGestureOptions`。

## 示例

```ts
import { createBinding } from '@one-touch/bindings'

export function mount(element: HTMLElement) {
  const controller = createBinding()
  controller.update({ onTap: event => console.log(event.center) })
  controller.binding.ref(element)
  return controller.dispose
}
```

- 第一次调用 `update(options)` 时安装识别器，后续调用同步配置。仅替换回调会保留触点和定时器。
- `binding.ref(element)` 绑定浏览器元素，传入 `null` 解除绑定。小程序使用 `binding.handlers` 转发组件事件。
- `dispose()` 释放当前实例，后续 `update` 可以重新挂载。调用 `binding.gesture.destroy()` 永久停止绑定。卸载后到达的事件会被忽略。

绑定层转发 `clock`、`trace` 和 `lifecycleNow`。请保持计时函数引用稳定，避免重建管理器。替换调试回调保留会话，更换时钟实例或开关调试会重建管理器。 详见[录制、回放与调试](devtools.md)。

## 更换映射函数

`createBinding().update({ mapPoint })` 按函数引用比较映射配置。只更新回调时复用同一函数。替换映射函数会清理活动触点和待执行的定时器，公开处理器保持稳定。

## 接入与升级

自定义适配器需直接安装 `@one-touch/bindings`。组件重新渲染时复用控制器，卸载时调用 `dispose()`。

[发布检查与兼容性](../develop/release.md)

## 配置稳定性

绑定使用 `Object.is` 比较普通插件配置对象的第一层字段。显式注册 `tap` 时，绑定还会分别比较 `options.tap.doubleTap` 下的 `interval` 和 `distance`。更新其他嵌套对象或数组时请传入新引用。

更换回调、调整选项字段顺序或用新数组按原顺序传入相同插件实例时，保留触点和计时器。替换 `mapPoint`、插件实例或阈值时，绑定会静默重建管理器。插件和规则的顺序参与比较。切换浏览器目标会静默重置旧绑定。需要回滚界面时，在解绑前调用 `gesture.cancel()`。

## 管理器重建失败 {#failed-updates}

`createBinding` 和 `createPluginBinding` 都会在 `controller.update(options)` 准备新管理器时保留上次安装成功的实例。若注册校验、`resolveOptions`、`setup`、恢复启用状态或为新管理器绑定浏览器元素时发生异常，控制器会释放本次安装分配的资源并抛出原始异常。原绑定元素、回调、扩展和订阅继续生效。

例如，长按延迟为 300 毫秒，在按下 200 毫秒时重建失败。只要触点仍满足长按条件，原监听器就会在按下后的第 300 毫秒触发一次，计时起点保持不变。

可以使用相同配置再次调用 `update` 重试。首次安装失败后，控制器保持未挂载状态。重建成功后，原会话结束，新管理器恢复有效订阅和待触发的 `once` 监听器。若此时原管理器的清理回调抛错，调用方会收到清理异常，新管理器继续工作。组件卸载时仍会释放当前管理器。

## 按需注册识别器

自定义适配器可使用 `createPluginBinding<typeof plugins>()`，配置类型为 `PluginGestureOptions<typeof plugins>`。每次更新都需传入元组。

```ts
import { createPluginBinding } from '@one-touch/bindings'
import { createTap } from '@one-touch/recognizers'

const plugins = [createTap()] as const
const controller = createPluginBinding<typeof plugins>()
controller.update({ plugins, onTap: event => console.log(event.center) })
controller.binding.ref(document.body)
controller.dispose()
```

只更新回调时复用插件实例可保留活动触点。替换插件或改变顺序会重建管理器并清理定时器。重复名称会在安装时抛错。每次挂载独立维护状态。

## 浏览器输入策略

`pointerTypes` 按按下时的设备类型过滤，例如 `['touch', 'pen']`。省略时接受所有设备，空数组禁用触点输入。Touch Events 回退按 `touch` 处理。`preventClick: true` 需要注册了 `pan` 的管理器，在 `panEnd` 后捕获并拦截下一次指针点击。新按下会清除拦截标记，键盘点击保留。`preventContextMenu: true` 阻止目标上的默认菜单。两项默认关闭。传入 `signal` 后，调用 `AbortController.abort()` 会解绑；已中止的信号跳过绑定。

浏览器选项直接传给绑定。更改策略会重新绑定元素，等值的设备列表保留当前会话。

## 输入过滤与移出取消

`buttons` 是允许的鼠标按键位掩码，范围为 0 到 31。主键为 1（默认），次键为 2，中键为 4，后退和前进键分别为 8 和 16。设为 3 可接受主键或次键，0 禁用鼠标。使用次键拖动时，设置 `preventContextMenu: true` 避免浏览器菜单中断拖动。移动时允许的按键全部松开会取消会话。

替换 `ignore` 判断函数时，当前触点继续跟踪，新函数从下一次按下生效。仅更新浏览器策略时，若校验或监听器注册失败，原绑定、回调和活动手势保持有效。

`ignore` 接受 CSS 选择器（例如 `'button, input'`）或接收原始事件的判断函数。仅在按下时检查。目标匹配选择器或判断函数返回 `true` 时，忽略该触点及其后续的移动、抬起和取消。`cancelOnLeave` 默认关闭。开启后，移动或抬起时任一参与触点超出目标的 `getBoundingClientRect()` 会取消整个会话，包括待触发的长按。边界上的点仍有效，检查使用坐标映射前的浏览器坐标。

## 插件注册顺序

显式插件绑定从 `options[name]` 读取插件配置。浏览器策略保留在顶层。例如，`buttons: 1` 筛选指针输入，`options.buttons` 配置名为 `buttons` 的插件。传入等价配置或更换回调时保留当前手势。

显式绑定使用 `options.tap.doubleTap`，预设绑定使用顶层 `doubleTap`。更新时统一传入 `gesture.updateOptions({ tap: { doubleTap: { interval: 200 } } })`。

默认预设通过顶层字段配置内置手势。`options` 只配置追加的插件，例如 `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`。

通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。只要识别器集合相同，活动会话和定时器就会保留，包括在省略 `only` 与显式列出全部九个名称之间切换。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

`createBinding` 将 `plugins` 排在选中的内置插件之后校验。按名称引用内置插件，例如 `requires: ['tap']`。`createPluginBinding` 仅校验显式传入的插件元组。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

通过 `controller.binding.gesture` 访问手势实例。`subscribe(name, listener)` 和 `once(name, listener)` 根据已注册的插件推导事件名和载荷，均返回取消订阅函数。`extensions` 按插件名推导扩展，例如预设中的 `controller.binding.gesture.extensions.tap?.hasPendingTap()`。需要显式标注时，预设使用 `GestureBinding<TRaw, typeof plugins>`，仅注册指定插件时使用 `GestureBinding<TRaw, typeof plugins, false>`。

在 `controller.binding.gesture` 上调用 `getPlugins()`、`getDependencyGraph()` 和 `getPluginOptions(name)` 查询当前管理器。挂载前和卸载后返回 `undefined`，重建失败后仍可查询原管理器。 [查询示例](../develop/plugin-api.md#binding-inspection)

挂载前可以订阅。配置变更重建管理器时保留订阅，`once` 在首次调用前移除监听器。卸载时清除订阅。挂载前、插件缺席或卸载后，对应扩展为 `undefined`。重建成功后请重新读取扩展。若新插件安装失败，绑定会抛出原始异常。组件仍挂载时，原实例的触点、回调、订阅和定时器保持有效。

调用 `gesture.disable(name)` 或 `gesture.enable(name)` 控制单个插件。`gesture.disable()` 会取消当前会话并清理待执行任务。`gesture.enable()` 从下一次按下开始接收输入。管理器重建后保留各插件的启用状态。挂载后调用 `gesture.updateOptions(patch)` 按插件名更新配置，例如预设支持 `gesture.updateOptions({ pan: { threshold: 8 } })`。配置变化会取消当前手势并重新安装插件，保留订阅。补丁仅作用于当前管理器，未挂载时忽略。需要跨重建保留的配置请写入框架选项。
