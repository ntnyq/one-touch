---
outline: 2
pageClass: api-detail
---

# 图片与画布 {#overview}

## createImagePreviewPreset() {#create-image-preview-preset}

创建图片预览手势管理器。

- **导入** `one-touch/presets`、`@one-touch/presets`

- **类型**

  ```ts
  function createImagePreviewPreset<
    const P extends readonly PluginRegistration[] = readonly [],
  >(
    options: {
      bounds: () => {
        left: number
        top: number
        width: number
        height: number
      }
      maxScale: number
      render: (view: {
        readonly x: number
        readonly y: number
        readonly scale: number
      }) => void
    },
    ...settings: HookArguments<P, SurfaceHooks<P>>
  ): import('@one-touch/manager').GestureManager<
    readonly [
      GesturePlugin<
        'transform',
        'transform' | 'transformCancel' | 'transformEnd' | 'transformStart',
        {
          readonly minPointers: 1
          readonly maxPointers: 2
          readonly shouldPreserveMotion: true
        },
        {
          minPointers: 1 | 2
          maxPointers: 1 | 2
          shouldPreserveMotion: boolean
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

  - `options` 实时边界、缩放上限和渲染回调。
  - `settings` 时钟、坐标映射、诊断回调、附加插件及其配置 `settings.options`。

- **详细信息**

  围绕移动的触点中心平移或缩放适配后的图片，并限制位置与缩放范围。

- **示例**

  ```ts
  import { createImagePreviewPreset } from 'one-touch/presets'
  const preview = createImagePreviewPreset({
    bounds: () => ({ left: 0, top: 0, width: 320, height: 240 }),
    maxScale: 4,
    render: console.log,
  })
  preview.destroy()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [包文档](../packages/presets.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/imagePreview.ts)

## createImageCropPreset() {#create-image-crop-preset}

在图片坐标系中移动或调整裁剪框。

- **导入** `one-touch/presets`、`@one-touch/presets`

- **类型**

  ```ts
  function createImageCropPreset<
    const P extends readonly PluginRegistration[] = readonly [],
  >(
    options: CropOptions,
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

  - `options` 图片边界、初始选区、手柄策略和渲染函数，输入位置需映射到原图像素。
  - `settings` 时钟、坐标映射、诊断回调、附加插件及其配置 `settings.options`。

- **详细信息**

  保留上次松手时的选区，原始图片数据保持不变。

- **示例**

  ```ts
  import { createImageCropPreset } from 'one-touch/presets'
  const crop = createImageCropPreset({
    bounds: { x: 0, y: 0, width: 800, height: 600 },
    initial: { x: 100, y: 50, width: 400, height: 400 },
    aspectRatio: 1,
    render: console.log,
  })
  crop.destroy()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [Point](./math-geometry.md#point) · [包文档](../packages/presets.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/imageCrop.ts)

## createCanvasPreset() {#create-canvas-preset}

跨会话累计画布平移、旋转和缩放。

- **导入** `one-touch/presets`、`@one-touch/presets`

- **类型**

  ```ts
  function createCanvasPreset<
    const P extends readonly PluginRegistration[] = readonly [],
  >(
    render: (matrix: Matrix) => void,
    ...settings: HookArguments<P, SurfaceHooks<P>>
  ): import('@one-touch/manager').GestureManager<
    readonly [
      GesturePlugin<
        'transform',
        'transform' | 'transformCancel' | 'transformEnd' | 'transformStart',
        {
          readonly minPointers: 1
          readonly maxPointers: 2
          readonly shouldPreserveMotion: true
        },
        {
          minPointers: 1 | 2
          maxPointers: 1 | 2
          shouldPreserveMotion: boolean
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

  - `render` 在局部坐标系中应用六个矩阵系数的函数。
  - `settings` 时钟、坐标映射、诊断回调、附加插件及其配置 `settings.options`。

- **详细信息**

  从单位矩阵开始，将返回的变换用于画布渲染。

- **示例**

  ```ts
  import { createCanvasPreset } from 'one-touch/presets'
  const canvas = createCanvasPreset(matrix => console.log(...matrix))
  canvas.destroy()
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [Matrix](./math-matrix.md#matrix) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [包文档](../packages/presets.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/canvas.ts)
