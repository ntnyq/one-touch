import type { PluginRegistration } from '@one-touch/manager'
import { clamp, snap } from '@one-touch/physics'
import { AXIS } from '@one-touch/plugin'
import type { MotionEvent } from '@one-touch/plugin'
import { createPan } from '@one-touch/recognizers'
import { EDIT_DEFAULTS } from './constants.ts'
import { createPresetManager } from './utils.ts'
import type { HookArguments, PanHooks } from './utils.ts'

/**
 * Resize two adjacent panes using the leading pane's share of the available span.
 * @param options - Axis, usable length excluding the divider, ratio limits and renderer.
 * @param settings - Optional clock, point mapper, diagnostics and ordered plugins.
 * @returns A pan manager that restores the committed ratio on cancellation.
 * @example
 * ```typescript
 * import { createSplitPanePreset } from 'one-touch/presets'
 * const panes = createSplitPanePreset({size:640,min:0.2,max:0.8,snapPoints:[0.5],render:console.log})
 * panes.destroy()
 * ```
 */
export function createSplitPanePreset<
  const P extends readonly PluginRegistration[] = readonly [],
>(
  options: {
    /**
     * Available span in input units. A getter is read at each pan start.
     */
    size: number | (() => number)
    /**
     * Direction of divider movement.
     * @default 'x'
     */
    axis?: typeof AXIS.x | typeof AXIS.y
    /**
     * Initial leading share.
     * @default 0.5
     */
    ratio?: number
    /**
     * Minimum leading share.
     * @default 0
     */
    min?: number
    /**
     * Maximum leading share.
     * @default 1
     */
    max?: number
    /**
     * Optional snap ratios within the allowed range.
     */
    snapPoints?: readonly number[]
    /**
     * Maximum distance to a snap point as a fraction of size.
     * @default 0.03
     */
    snapDistance?: number
    /**
     * Render previews and settled ratios on release or cancellation.
     */
    render: (ratio: number, settled: boolean) => void
  },
  ...settings: HookArguments<P, PanHooks<P>>
) {
  const { size, axis = AXIS.x, render, snapPoints = [] } = options
  const { ratio, min, max, snapDistance } = {
    ...EDIT_DEFAULTS.split,
    ...options,
  }
  const points = [...snapPoints]

  if (
    !(min >= 0 && max <= 1 && snapDistance >= 0 && snapDistance <= 1)
    || ![ratio, ...points].every(value => value >= min && value <= max)
  ) {
    throw new RangeError('Invalid pane ratios')
  }

  let span = typeof size === 'number' ? checkSize(size) : 0
  let committed = ratio

  /**
   * Project cumulative displacement from the last committed divider position.
   */
  function project({ movement }: MotionEvent) {
    const value = clamp(committed + movement[axis] / span, min, max)
    const target = points.length ? snap(value, points) : value

    // Include exact decimal thresholds despite rounding in the subtraction.
    const tolerance = snapDistance > 0 ? Number.EPSILON : 0

    return Math.abs(target - value) <= snapDistance + tolerance ? target : value
  }

  return createPresetManager(
    createPan({
      axis,
      shouldLockAxis: true,
    }),
    settings[0] ?? {},
    {
      onPanStart() {
        if (typeof size === 'function') {
          span = checkSize(size())
        }
      },
      onPan(event) {
        render(project(event), false)
      },
      onPanEnd(event) {
        committed = project(event)
        render(committed, true)
      },
      onPanCancel() {
        render(committed, true)
      },
    },
  )
}

/**
 * Reject empty or unmeasurable panes before projecting pointer travel.
 * @param size - Combined size excluding the divider.
 * @returns Validated size in input units.
 */
function checkSize(size: number) {
  if (!Number.isFinite(size) || size <= 0) {
    throw new RangeError('Invalid pane size')
  }

  return size
}
