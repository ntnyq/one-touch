# 公开 API 重构计划

本轮公开 API 重构分为十一个阶段。阶段编号独立于[项目版本规划](../develop/roadmap.md)和[插件开发计划](./plugins.md)。十一个阶段均已完成，当前签名见 [API 参考](../api/index.md)。

| 阶段            | 改动                                   | 迁移成本                             |
| --------------- | -------------------------------------- | ------------------------------------ |
| [1](#stage-1)   | 将嵌套路由和缩放的可选参数改为具名配置 | 低。替换调用处的位置参数。           |
| [2](#stage-2)   | 隔离插件测试配置并区分重载             | 低。保留文档列出的调用方式。         |
| [3](#stage-3)   | 分离插件、管理器和框架绑定配置         | 高。同步迁移各包、适配器和示例。     |
| [4](#stage-4)   | 由 tap 插件管理双击配置                | 中。统一初始化、更新、测试和查询。   |
| [5](#stage-5)   | Vue 预设绑定使用具名目标               | 低。将第二个参数移入配置对象。       |
| [6](#stage-6)   | Vue 显式插件绑定使用具名目标           | 低。将第二个参数移入配置对象。       |
| [7](#stage-7)   | 统一 Core 会话工厂和配置类型           | 中。迁移两个 Core 入口的导入和调用。 |
| [8](#stage-8)   | 统一插件声明入口                       | 中。迁移识别器声明及第三方模板。     |
| [9](#stage-9)   | 统一管理器启停方法                     | 低。替换全局启停调用。               |
| [10](#stage-10) | 统一测试驱动的按下和释放方法           | 中。迁移测试和示例。                 |
| [11](#stage-11) | 分离测试快捷调用中的插件配置与组合规则 | 中。将组合规则迁至对象形式。         |

第二阶段先补充回归测试，第三阶段再调整配置传递路径。第四阶段复用第三阶段的配置类型。直接迁移被替换的签名，不保留弃用重载。保持公开导入路径、插件协议 v1、注册顺序和同步钩子不变。

## 第一阶段　嵌套路由和缩放采用具名可选参数 {#stage-1}

若只想让[嵌套路由](../api/manager.md#create-nested-gesture)在方向变化时重新选择目标，旧签名需要传入占位参数。[视口缩放](../api/viewport.md)原有的两个位置参数类型相同，交换顺序会改变计算结果。

| 原调用                                                                       | 当前调用                                                          |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `createNestedGesture(chain, undefined, { reselectOnDirectionChange: true })` | `createNestedGesture(chain, { reselectOnDirectionChange: true })` |
| `createNestedGesture(chain, native)`                                         | `createNestedGesture(chain, { native })`                          |
| `createNestedGesture(chain, native, policy)`                                 | `createNestedGesture(chain, { ...policy, native })`               |
| `view.zoom(2, undefined, delta)`                                             | `view.zoom(2, { delta })`                                         |
| `view.zoom(2, pivot)`                                                        | `view.zoom(2, { pivot })`                                         |
| `view.zoom(2, pivot, delta)`                                                 | `view.zoom(2, { pivot, delta })`                                  |

### 实施步骤

1. 在 `manager/src/nested.ts` 中保留首个候选列表参数，将原生滚动判断函数和 `reselectOnDirectionChange` 合入第二个参数。保留输入帧和位移的上下文类型推导，默认关闭重新选择。
2. 在 `physics/src/viewport.ts` 中保留首个绝对缩放倍数参数。缩放中心默认为视口中心，移动量默认为零。保持先平移后缩放的计算顺序和边界约束。
3. 迁移路由测试、图片预览预设、原生示例和文档。缺少焦点时省略 `pivot`，保留已提供的 `delta`。

### 验收标准

- 保留 `createNestedGesture(chain)` 和 `view.zoom(2)`。分别测试单项和组合配置。类型测试拒绝旧的位置回调、直接传入的坐标点和三个位置参数。
- 验证方向反转、释放前原生滚动持续接管和部分位移交接。使用两个不同的非零坐标、超出边界的缩放倍数及缺少焦点的输入对比计算结果。

## 第二阶段　隔离插件测试配置 {#stage-2}

[插件测试工具](../api/test-utils.md)在创建管理器前筛选插件配置。下例中的额外回调会被忽略，关闭自动订阅后不会启动长按定时器。

```ts
const options = { longPress: { delay: 300 }, onLongPress: spy }
const tester = createPluginTester({
  plugins: [createLongPress()],
  options,
  recordEvents: [],
})
```

### 实施步骤

1. 保留单插件和插件元组快捷调用，第二个参数只接收插件配置。对象形式保留必填的 `plugins` 和可选的 `options`、`rules`、`recordEvents`。继续拒绝第三个位置参数。
2. 优先识别数组。结合 `protocol`、`name`、`setup` 判断描述符，配置对象的 `plugins` 必须为数组。单独出现 `setup` 时不能直接判定为描述符。安装前拒绝歧义输入及无效结构，保留协议版本不匹配的诊断。
3. 将各重载统一转换为内部配置。仅转发对象自身持有的已注册插件配置，仅从对象形式读取组合规则。忽略混入的回调、坐标映射等无关字段。测试驱动负责时钟和追踪。第三阶段将筛选后的配置表直接传给管理器。

### 验收标准

- 上例启动手势后没有待执行的长按定时器，推进 300 毫秒后回调未执行，事件记录为空。使用带额外字段的变量覆盖两种快捷调用和对象调用。
- 测试省略订阅列表、空列表、重复事件和未知事件。安装前完成校验。显式订阅和依赖插件仍可请求事件，独立验证清理行为、追踪记录和事件历史。
- 使用打包后的消费端验证元组推导、事件名、组合规则成员和扩展类型。类型测试拒绝第三个参数，运行时测试覆盖歧义输入。

## 第三阶段　分离插件配置和宿主配置 {#stage-3}

[管理器配置](../api/manager.md)和[框架绑定](../api/bindings.md)通过 `options` 隔离插件配置。DOM 策略 `buttons: 1` 与插件配置 `options.buttons` 互相独立。

```ts
createManager({
  plugins: [createPan(), meter],
  options: { pan: { threshold: 8 }, meter: { enabled: true } },
  onPan: handlePan,
})

usePluginGesture({
  plugins: [buttonsPlugin],
  options: { buttons: { enabled: true } },
  buttons: 1,
})
```

### 迁移示例

| 原调用                                             | 当前调用                                                        |
| -------------------------------------------------- | --------------------------------------------------------------- |
| `createManager({ plugins, pan })`                  | `createManager({ plugins, options: { pan } })`                  |
| `usePluginGesture({ plugins, meter, buttons: 1 })` | `usePluginGesture({ plugins, options: { meter }, buttons: 1 })` |
| `createGesture({ plugins, pan, meter })`           | `createGesture({ plugins, pan, options: { meter } })`           |

`updateOptions(patch)` 和插件测试工具的调用方式保持不变。插件名可与回调名相同，注册诊断已移除 `plugin-callback-conflict`。

### 配置归属

| 入口                                                            | 当前约定                                                                                                    |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `createManager` 和显式指定插件的绑定                            | 所有插件覆盖值移至 `options[name]`。注册列表、组合规则、时钟、追踪、回调和平台策略保留在顶层。              |
| `one-touch` 的 `createGesture`、`createBasicGesture` 和预设绑定 | 保留顶层的 `pan` 等内置快捷配置。追加插件通过 `options` 配置，排除已有快捷配置的内置键，避免重复赋值。      |
| `manager.updateOptions(patch)` 和绑定代理                       | 直接接收配置表，可更新已安装的内置插件。补丁外层无需再包裹 `options`。                                      |
| `createPluginTester`                                            | 保留第二阶段的调用方式。快捷调用转换为同一份管理器配置表。按[第十一阶段](#stage-11)的约定单独传入组合规则。 |

### 实施步骤

1. 根据校验后的注册元组、模块扩展和描述符选项类型生成统一配置表。仅从 `plugins` 推导注册集合，保留字面量名称和回调载荷类型。类型检查拒绝未知字面量键。安装或替换前通过注册列表校验动态名称。
2. 安装、更新和查询均从配置表读取覆盖值。区分默认值、工厂参数、显式覆盖值和解析结果。保留 `false`、零值、非普通对象和未变化的引用。第四阶段已移除临时双击配置别名。
3. 移除仅因顶层配置混用而引入的限制。保留事件归属、回调冲突检查和 `onInput` 核心观察器。覆盖 `trace`、`buttons`、`rules`、`options` 等插件名。禁止从原型链读取覆盖值。
4. 更新共享绑定和 React、Vue、Angular、Solid、Svelte、React Native 适配器。按注册名比较插件配置，单独保存浏览器策略快照，独立更新回调。同步迁移预设、测试驱动、第三方模板、示例和消费端测试。

### 验收标准

- 单独设置浏览器策略时，同名插件保持原配置。分别修改两处配置时，各自只影响对应功能。覆盖初始覆盖值、更新、查询和移除响应式覆盖值。
- 类型测试接受内置快捷配置和嵌套的自定义插件配置。拒绝显式管理器的旧顶层插件字段、重复的内置配置和未安装插件的配置。运行时覆盖动态注册列表。
- 等价配置和仅回调变化时保留进行中的手势。重建失败时保留原管理器、订阅、定时器和查询结果。验证目标替换和卸载清理。

## 第四阶段　统一由 tap 插件管理双击配置 {#stage-4}

点击工厂、管理器、框架绑定与测试工具共用 `GestureOptionsMap['tap']`。内置预设保留顶层 `doubleTap` 快捷配置。事件和回调名称保持不变。

| 原调用                                               | 当前调用                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| `createManager({ plugins, options: { doubleTap } })` | `createManager({ plugins, options: { tap: { doubleTap } } })` |
| `manager.updateOptions({ doubleTap })`               | `manager.updateOptions({ tap: { doubleTap } })`               |
| `createPluginTester(tap, { doubleTap })`             | `createPluginTester(tap, { tap: { doubleTap } })`             |

```ts
const tap = createTap({ doubleTap: { interval: 200 } })
const manager = createManager({
  plugins: [tap],
  options: { tap: { maxDuration: 250, doubleTap: { distance: 12 } } },
})
manager.updateOptions({ tap: { doubleTap: { distance: 16 } } })
manager.getPluginOptions('tap').resolved.doubleTap
createPluginTester({
  plugins: [tap],
  options: { tap: { doubleTap: { distance: 16 } } },
})
```

### 实施步骤

1. 工厂、插件注册表、管理器、测试工具和查询接口共享 tap 配置类型。将覆盖值、更新补丁和测试快捷调用中的独立 `doubleTap` 键移至 `tap.doubleTap`。保留 `doubleTap` 事件和 `onDoubleTap` 回调。
2. 内置预设保留顶层 `doubleTap`，创建 tap 配置时统一转换一次。每个预设字段只保留一种写法。复用点击阈值的其他识别器无需接收双击匹配条件。
3. 在 tap 专属逻辑中分别合并间隔和距离。依次应用默认值、工厂参数、初始覆盖值和后续补丁。保留省略字段的原值，维持其他插件的浅合并语义。移除过渡期别名和管理器按 tap 名称执行的特殊分支。

### 验收标准

- 上例查询结果中，工厂间隔为 200，显式覆盖距离为 16，解析结果同时包含两者。覆盖反向更新、重复提交相同补丁和无效阈值。更新失败时保留待确认的单击及原查询结果。
- 对比工厂、管理器、测试工具和预设在时间与距离边界上的行为。拒绝旧覆盖路径和未安装 tap 时的更新。验证名为 `doubleTap` 的自定义插件可独立配置。

## 第五阶段　Vue 预设绑定使用具名目标 {#stage-5}

[Vue 的 useGesture](../api/vue.md#use-gesture) 通过可选字段 `target` 绑定元素。配置对象和目标均支持普通值、ref 或 getter。保留无参调用、回调引用和组件事件处理函数。

| 原调用                                      | 当前调用                                                     |
| ------------------------------------------- | ------------------------------------------------------------ |
| `useGesture({}, surface)`                   | `useGesture({ target: surface })`                            |
| `useGesture({ onTap }, surface)`            | `useGesture({ target: surface, onTap })`                     |
| `useGesture(() => settings.value, surface)` | `useGesture(() => ({ ...settings.value, target: surface }))` |

在渲染后跟踪元素替换。目标变为 `null` 或 `undefined` 时解除绑定。组件卸载或作用域停止时释放资源。服务端渲染期间跳过目标解析。通过打包消费端类型测试确认已移除位置参数签名。

## 第六阶段　Vue 显式插件绑定使用具名目标 {#stage-6}

[Vue 的 usePluginGesture](../api/vue.md#use-plugin-gesture) 只接收一个配置参数。`plugins` 必填，`target` 可选。移除第二个位置参数及其类型签名。保留 `createPluginTester` 的单插件和插件元组快捷重载。

| 原调用                                            | 当前调用                                                           |
| ------------------------------------------------- | ------------------------------------------------------------------ |
| `usePluginGesture({ plugins }, surface)`          | `usePluginGesture({ plugins, target: surface })`                   |
| `usePluginGesture(() => settings.value, surface)` | `usePluginGesture(() => ({ ...settings.value, target: surface }))` |

在 Vue 的 `PluginGestureOptions` 中复用第五阶段的目标类型。配置和目标均支持普通值、ref 或 getter。顶层 `target` 绑定元素，`options.target` 配置名为 `target` 的插件。省略目标时仍可使用回调引用或组件事件处理函数。

验证渲染后替换元素、目标为空时解绑、作用域清理和服务端渲染。只替换元素时保留插件实例。通过打包消费端类型测试验证回调推导并拒绝旧签名。

## 第七阶段　统一 Core 会话工厂和配置类型 {#stage-7}

从 `@one-touch/core` 和 `one-touch/core` 导入 [createSession](../api/core.md#create-session) 和 [CoreGestureOptions](../api/core.md#core-gesture-options)。两个入口均已移除 `createGesture` 和 `GestureOptions`。根入口 `one-touch` 保留同名的预设工厂和配置类型。

```ts
import { createSession, type CoreGestureOptions } from 'one-touch/core'

const options: CoreGestureOptions = {
  onInput: frame => console.log(frame.center),
}
const session = createSession(options)
session.destroy()
```

内部会话、嵌套路由、适配器测试、示例和基准测试统一调用 `createSession`。`GestureInstance` 从新工厂推导。验证两个入口的运行时导出和打包声明均已移除旧名称，输入帧、取消和销毁行为保持一致，根入口仍安装默认识别器。

## 第八阶段　统一插件声明入口 {#stage-8}

已将 `defineRecognizer(definition)` 迁移为 [definePlugin(definition)](../api/plugin.md#define-plugin)，从 `@one-touch/plugin` 和 `one-touch/plugin` 移除重复导出。保留事件字典和事件数组两种重载。验证局部事件载荷推导、空事件观察器、依赖检查和插件协议版本。

## 第九阶段　统一管理器启停方法 {#stage-9}

[手势管理器](../api/manager.md#gesture-manager) 已移除 `manager.pause()` 和 `manager.resume()`，改用 `manager.disable()` 和 `manager.enable()`。全局禁用会取消当前会话并清理待执行任务。重新启用后从下一次按下开始处理输入，保留单独禁用的插件。使用 `manager.disable(name)` 和 `manager.enable(name)` 控制指定插件。动画播放器保留 `pause()` 和 `resume()`。

## 第十阶段　统一测试驱动的按下和释放方法 {#stage-10}

[createPluginTester](../api/test-utils.md#create-plugin-tester) 已将 `tester.start(point)` 和 `tester.end(id)` 统一为 `tester.press(point)` 和 `tester.release(id)`。公开类型和运行时对象均已移除旧方法。输入帧仍使用 `start` 和 `end` 阶段名称。

## 第十一阶段　分离测试快捷调用中的插件配置与组合规则 {#stage-11}

[createPluginTester](../api/test-utils.md#create-plugin-tester) 已保留单插件、插件元组和完整对象三种调用。快捷调用的第二个参数只接收插件配置。将 `createPluginTester(plugins, { tap, rules })` 迁移为 `createPluginTester({ plugins, options: { tap }, rules })`。

两种快捷调用均按插件名读取 `rules`。完整对象中的 `options.rules` 配置同名插件，与顶层组合规则 `rules` 互不影响。测试覆盖旧写法的类型检查、无效规则成员和事件订阅选择。

## 各阶段验证要求

同步更新源码示例、单元测试、打包消费端类型测试、中英文 API 参考、包指南、README 和 one-touch 技能。核对所属包与聚合入口的运行时和声明快照，记录移除的签名及替代调用后再标记阶段完成。

分别执行 `pnpm run format:check`、`pnpm run lint`、`pnpm run typecheck`、`pnpm run docs:build`、`pnpm run build`、`pnpm run test` 和 `pnpm run test:contracts`。若调整导航或锚点，另执行 `pnpm run test:e2e e2e/apiReference.spec.ts` 检查渲染后的 API 链接。
