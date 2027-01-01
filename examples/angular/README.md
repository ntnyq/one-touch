# Angular 手势示例

在仓库根目录启动示例，打开终端输出的地址。Vite 直接加载工作区源码。

```sh
pnpm install
pnpm run example:angular
```

| 组件                   | 绑定方式              | 操作                                                                           |
| ---------------------- | --------------------- | ------------------------------------------------------------------------------ |
| [tap.ts](src/tap.ts)   | `OneTouchDirective`   | 通过 `[oneTouch]` 配置目标按钮，点击后由 `(oneTouchTap)` 更新计数。            |
| [pan.ts](src/pan.ts)   | `injectGesture`       | 左右拖动组件宿主元素调节进度，取消拖动时恢复起始值。方向键每次调整一个百分点。 |
| [hold.ts](src/hold.ts) | `injectPluginGesture` | 只注册 `createLongPress`，按住按钮 600 毫秒后计数，短按不计数。                |

切换示例会销毁原组件并自动解绑。点击“重置”恢复当前示例的初始值。源码区直接显示对应的 TypeScript 文件。

运行 `pnpm --filter @one-touch/angular-example run build` 生成静态文件，输出目录为 `examples/angular/dist`。此示例使用 Angular 即时编译，生产构建包含 Angular 编译器。
