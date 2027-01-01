import type { PluginRegistration } from '@one-touch/manager'
import { AXIS } from '@one-touch/plugin'
import { createTrack } from './utils.ts'
import type { HookArguments, PanHooks } from './utils.ts'

/**
 * Drag a bottom drawer upward to open it.
 * @param options - Travel in pixels, initial open state and progress callback.
 * @param settings - Optional clock, point mapper, diagnostics and ordered plugins.
 * @returns A drawer manager with progress from zero (closed) to one (open).
 * @example
 * ```typescript
 * import { createDrawerPreset } from 'one-touch/presets'
 * const drawer = createDrawerPreset({height:240,render:console.log})
 * drawer.destroy()
 * ```
 */
export function createDrawerPreset<
  const P extends readonly PluginRegistration[] = readonly [],
>(
  options: {
    /**
     * Positive vertical travel from closed to open in pointer units.
     */
    height: number
    /**
     * Start at the fully open position.
     * @default false
     */
    open?: boolean
    /**
     * Render progress from zero to one and whether the drag has settled.
     */
    render: (progress: number, settled: boolean) => void
  },
  ...settings: HookArguments<P, PanHooks<P>>
) {
  const { height, open = false, render } = options

  return createTrack(
    {
      axis: AXIS.y,
      count: 2,
      size: height,
      index: Number(open),
    },
    render,
    settings[0] ?? {},
  )
}
