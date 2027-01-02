---
outline: 2
pageClass: api-detail
---

# Carousel & panels {#overview}

## createCarouselPreset() {#create-carousel-preset}

Drag horizontally between adjacent slides.

- **Import** `one-touch/presets`, `@one-touch/presets`

- **Type**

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

- **Parameters**

  - `options` — Slide count, width in pixels, starting index and display callback.
  - `settings` — Optional clock, point mapper, diagnostics, ordered plugins and their overrides in `settings.options`.

- **Returns**

  A carousel manager. Settled positions are integer indices.

- **Example**

  ```ts
  import { createCarouselPreset } from 'one-touch/presets'
  const slides = createCarouselPreset({
    count: 3,
    width: 300,
    render: console.log,
  })
  slides.destroy()
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [Point](./math-geometry.md#point) · [Package guide](../packages/presets.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/carousel.ts)

## createDrawerPreset() {#create-drawer-preset}

Drag a bottom drawer upward to open it.

- **Import** `one-touch/presets`, `@one-touch/presets`

- **Type**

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

- **Parameters**

  - `options` — Travel in pixels, initial open state and progress callback.
  - `settings` — Optional clock, point mapper, diagnostics, ordered plugins and their overrides in `settings.options`.

- **Returns**

  A drawer manager with progress from zero (closed) to one (open).

- **Example**

  ```ts
  import { createDrawerPreset } from 'one-touch/presets'
  const drawer = createDrawerPreset({ height: 240, render: console.log })
  drawer.destroy()
  ```

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [Point](./math-geometry.md#point) · [Package guide](../packages/presets.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/drawer.ts)

## createSplitPanePreset() {#create-split-pane-preset}

Resize two adjacent panes using the leading pane's share of the available span.

- **Import** `one-touch/presets`, `@one-touch/presets`

- **Type**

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

- **Parameters**

  - `options` — Axis, usable length excluding the divider, ratio limits and renderer.
  - `settings` — Optional clock, point mapper, diagnostics, ordered plugins and their overrides in `settings.options`.

- **Returns**

  A pan manager that restores the committed ratio on cancellation.

- **Example**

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

- **See also**

  [PluginRegistration](./registrations.md#plugin-registration) · [AXIS](./plugin-options.md#axis) · [GestureManager](./manager.md#gesture-manager) · [GesturePlugin](./plugin.md#gesture-plugin) · [Package guide](../packages/presets.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/engine/presets/src/splitPane.ts)
