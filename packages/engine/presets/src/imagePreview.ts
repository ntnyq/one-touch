import type { PluginRegistration } from '@one-touch/manager'
import { createViewport } from '@one-touch/physics'
import { createSurface, getPivot } from './utils.ts'
import type { HookArguments, SurfaceHooks } from './utils.ts'

/**
 * Pan and pinch a fitted image about the moving contact center.
 * @param options - Live input-space rectangle, scale ceiling and render callback.
 * @param settings - Optional clock, point mapper, diagnostics and ordered plugins.
 * @returns A manager with bounded translation and zoom.
 * @example
 * ```typescript
 * import { createImagePreviewPreset } from 'one-touch/presets'
 * const preview = createImagePreviewPreset({bounds:()=>({left:0,top:0,width:320,height:240}),maxScale:4,render:console.log})
 * preview.destroy()
 * ```
 */
export function createImagePreviewPreset<
  const P extends readonly PluginRegistration[] = readonly [],
>(
  options: {
    /**
     * Measure the preview rectangle in the same coordinates as the gesture center.
     */
    bounds: () => { left: number; top: number; width: number; height: number }
    /**
     * Upper magnification limit relative to the fitted image.
     */
    maxScale: number
    /**
     * Draw the current translation and scale after each transform update.
     */
    render: (view: {
      /**
       * Horizontal offset from the viewport center in pixels.
       */
      readonly x: number
      /**
       * Vertical offset from the viewport center in pixels.
       */
      readonly y: number
      /**
       * Magnification relative to the fitted image.
       */
      readonly scale: number
    }) => void
  },
  ...settings: HookArguments<P, SurfaceHooks<P>>
) {
  const { bounds, maxScale, render } = options
  let rect: ReturnType<typeof bounds>
  const viewport = createViewport(() => rect, maxScale)

  return createSurface(
    viewport.getState(),
    (state, event) => {
      rect = bounds()

      if (viewport.getState() !== state) {
        viewport.restore(state)
      }

      const center = getPivot(event)
      const { left, top, width, height } = rect

      return viewport.zoom(state.scale * event.deltaScale, {
        pivot: {
          x: center.x - left - width / 2,
          y: center.y - top - height / 2,
        },
        delta: event.delta,
      })
    },
    render,
    settings[0] ?? {},
  )
}
