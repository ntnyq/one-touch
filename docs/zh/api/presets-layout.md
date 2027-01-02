---
outline: 2
pageClass: api-detail
---

# 轮播与面板 {#overview}

## createCarouselPreset() {#create-carousel-preset}

创建横向轮播手势管理器。

- **导入** `one-touch/presets`、`@one-touch/presets`

- **类型**

  ```ts
  function createCarouselPreset<
    const P extends readonly PluginRegistration[] = readonly [],
  >(
    options: {
      count: number
      width: number
      index?: number
      render: (index: number, settled: boolean) => void
    },
    ...settings: HookArguments<P, PanHooks<P>>
  ): import('@one-touch/manager').GestureManager<
    readonly [
      GesturePlugin<
        'pan',
        'pan' | 'panCancel' | 'panEnd' | 'panStart',
        {
          readonly axisAngle: 45
          readonly activationDelay: 0
          readonly maxPointers: 1
          readonly resumeAfterMultiTouch: false
          readonly filterTaps: false
          readonly velocityWindow: 60
          readonly axis: 'auto'
          readonly axisThreshold: 0
          readonly shouldLockAxis: false
          readonly threshold: 8
        },
        {
          resumeAfterMultiTouch: boolean
          maxPointers: number
          velocityWindow: number
          isAxisLocked: boolean
          axisThreshold: number
          reached: (
            movement: Point,
            _offset: number,
            initial?: Point,
          ) => boolean
          accepts(movement: Point): boolean
          ready(duration: number, offset: number, tolerance: number): boolean
        },
        unknown,
        readonly [],
        readonly []
      >,
      ...P,
    ]
  >
  ```

- **参数**

  - `options` 页面数量、像素宽度、起始索引和显示回调。
  - `settings` 时钟、坐标映射、诊断回调、附加插件及其配置 `settings.options`。

- **详细信息**

  拖动切换相邻页面，稳定后使用整数索引表示当前页。

- **示例**

  ```ts
  import { createCarouselPreset } from 'one-touch/presets'
  const slides = createCarouselPreset({
    count: 3,
    width: 300,
    render: console.log,
  })
  slides.destroy()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [Point](./math-geometry.md#point) · [包文档](../packages/presets.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/carousel.ts)

## createDrawerPreset() {#create-drawer-preset}

创建从底部向上拖开的抽屉。

- **导入** `one-touch/presets`、`@one-touch/presets`

- **类型**

  ```ts
  function createDrawerPreset<
    const P extends readonly PluginRegistration[] = readonly [],
  >(
    options: {
      height: number
      open?: boolean
      render: (progress: number, settled: boolean) => void
    },
    ...settings: HookArguments<P, PanHooks<P>>
  ): import('@one-touch/manager').GestureManager<
    readonly [
      GesturePlugin<
        'pan',
        'pan' | 'panCancel' | 'panEnd' | 'panStart',
        {
          readonly axisAngle: 45
          readonly activationDelay: 0
          readonly maxPointers: 1
          readonly resumeAfterMultiTouch: false
          readonly filterTaps: false
          readonly velocityWindow: 60
          readonly axis: 'auto'
          readonly axisThreshold: 0
          readonly shouldLockAxis: false
          readonly threshold: 8
        },
        {
          resumeAfterMultiTouch: boolean
          maxPointers: number
          velocityWindow: number
          isAxisLocked: boolean
          axisThreshold: number
          reached: (
            movement: Point,
            _offset: number,
            initial?: Point,
          ) => boolean
          accepts(movement: Point): boolean
          ready(duration: number, offset: number, tolerance: number): boolean
        },
        unknown,
        readonly [],
        readonly []
      >,
      ...P,
    ]
  >
  ```

- **参数**

  - `options` 像素行程、初始开合状态和进度回调。
  - `settings` 时钟、坐标映射、诊断回调、附加插件及其配置 `settings.options`。

- **详细信息**

  使用零到一的进度表示从完全关闭到完全打开的状态。

- **示例**

  ```ts
  import { createDrawerPreset } from 'one-touch/presets'
  const drawer = createDrawerPreset({ height: 240, render: console.log })
  drawer.destroy()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [Point](./math-geometry.md#point) · [包文档](../packages/presets.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/drawer.ts)

## createSplitPanePreset() {#create-split-pane-preset}

拖动分隔条调整相邻面板。

- **导入** `one-touch/presets`、`@one-touch/presets`

- **类型**

  ```ts
  function createSplitPanePreset<
    const P extends readonly PluginRegistration[] = readonly [],
  >(
    options: {
      size: number | (() => number)
      axis?: typeof AXIS.x | typeof AXIS.y
      ratio?: number
      min?: number
      max?: number
      snapPoints?: readonly number[]
      snapDistance?: number
      render: (ratio: number, settled: boolean) => void
    },
    ...settings: HookArguments<P, PanHooks<P>>
  ): import('@one-touch/manager').GestureManager<
    readonly [
      GesturePlugin<
        'pan',
        'pan' | 'panCancel' | 'panEnd' | 'panStart',
        {
          readonly axisAngle: 45
          readonly activationDelay: 0
          readonly maxPointers: 1
          readonly resumeAfterMultiTouch: false
          readonly filterTaps: false
          readonly velocityWindow: 60
          readonly axis: 'auto'
          readonly axisThreshold: 0
          readonly shouldLockAxis: false
          readonly threshold: 8
        },
        {
          resumeAfterMultiTouch: boolean
          maxPointers: number
          velocityWindow: number
          isAxisLocked: boolean
          axisThreshold: number
          reached: (
            movement: Point,
            _offset: number,
            initial?: Point,
          ) => boolean
          accepts(movement: Point): boolean
          ready(duration: number, offset: number, tolerance: number): boolean
        },
        unknown,
        readonly [],
        readonly []
      >,
      ...P,
    ]
  >
  ```

- **参数**

  - `options` 轴向、扣除分隔条的可用长度、比例限制和渲染函数。
  - `settings` 时钟、坐标映射、诊断回调、附加插件及其配置 `settings.options`。

- **详细信息**

  以前一个面板占可用空间的比例表示布局，取消时恢复已提交的比例。

- **示例**

  ```ts
  import { createSplitPanePreset } from 'one-touch/presets'
  const panes = createSplitPanePreset({
    size: 640,
    min: 0.2,
    max: 0.8,
    snapPoints: [0.5],
    render: console.log,
  })
  panes.destroy()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [AXIS](./plugin-options.md#axis) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [包文档](../packages/presets.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/splitPane.ts)
