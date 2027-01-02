---
outline: 2
pageClass: api-detail
---

# Images & canvas {#overview}

## createImagePreviewPreset() {#create-image-preview-preset}

Pan and pinch a fitted image about the moving contact center.

- **Import** `one-touch/presets`, `@one-touch/presets`

- **Type**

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

- **Parameters**

  - `options` — Live input-space rectangle, scale ceiling and render callback.
  - `settings` — Optional clock, point mapper, diagnostics, ordered plugins and their overrides in `settings.options`.

- **Returns**

  A manager with bounded translation and zoom.

- **Example**

  ```ts
  import { createImagePreviewPreset } from 'one-touch/presets'
  const preview = createImagePreviewPreset({
    bounds: () => ({ left: 0, top: 0, width: 320, height: 240 }),
    maxScale: 4,
    render: console.log,
  })
  preview.destroy()
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [Package guide](../packages/presets.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/imagePreview.ts)

## createImageCropPreset() {#create-image-crop-preset}

Move or resize a crop in image coordinates without mutating image data.

- **Import** `one-touch/presets`, `@one-touch/presets`

- **Type**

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

- **Parameters**

  - `options` — Image bounds, initial crop, handle policy and renderer.
  - `settings` — Map client positions to source pixels before recognition. Pass overrides for additional plugins in the second argument’s `options` map. The first argument configures the preset itself.

- **Returns**

  A manager preserving the last released selection across drags.

- **Example**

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

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [Point](./math-geometry.md#point) · [Package guide](../packages/presets.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/imageCrop.ts)

## createCanvasPreset() {#create-canvas-preset}

Compose translation, rotation and scale across canvas sessions.

- **Import** `one-touch/presets`, `@one-touch/presets`

- **Type**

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

- **Parameters**

  - `render` — Apply the six canvas coefficients in local input coordinates.
  - `settings` — Optional clock, point mapper, diagnostics, ordered plugins and their overrides in `settings.options`.

- **Returns**

  A manager starting from the identity matrix.

- **Example**

  ```ts
  import { createCanvasPreset } from 'one-touch/presets'
  const canvas = createCanvasPreset(matrix => console.log(...matrix))
  canvas.destroy()
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [Matrix](./math-matrix.md#matrix) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [Package guide](../packages/presets.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/canvas.ts)
