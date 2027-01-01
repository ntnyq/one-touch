import type { PluginRegistration } from '@one-touch/manager'
import { AXIS } from '@one-touch/plugin'
import { createTrack } from './utils.ts'
import type { HookArguments, PanHooks } from './utils.ts'

/**
 * Drag horizontally between adjacent slides.
 * @param options - Slide count, width in pixels, starting index and display callback.
 * @param settings - Optional clock, point mapper, diagnostics and ordered plugins.
 * @returns A carousel manager. Settled positions are integer indices.
 * @example
 * ```typescript
 * import { createCarouselPreset } from 'one-touch/presets'
 * const slides = createCarouselPreset({count:3,width:300,render:console.log})
 * slides.destroy()
 * ```
 */
export function createCarouselPreset<
  const P extends readonly PluginRegistration[] = readonly [],
>(
  options: {
    /**
     * Positive integer number of pages.
     */
    count: number
    /**
     * Positive distance between adjacent pages in pointer units.
     */
    width: number
    /**
     * Zero-based initial page within the track.
     * @default 0
     */
    index?: number
    /**
     * Render a fractional page index during a drag and an integer when settled.
     */
    render: (index: number, settled: boolean) => void
  },
  ...settings: HookArguments<P, PanHooks<P>>
) {
  const { count, width, index = 0, render } = options

  return createTrack(
    {
      axis: AXIS.x,
      count,
      size: width,
      index,
    },
    render,
    settings[0] ?? {},
  )
}
