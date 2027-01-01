import type { PluginRegistration } from '@one-touch/manager'
import { composeTransform } from '@one-touch/math'
import type { Matrix } from '@one-touch/math'
import { createSurface, getPivot } from './utils.ts'
import type { HookArguments, SurfaceHooks } from './utils.ts'

/**
 * Compose translation, rotation and scale across canvas sessions.
 * @param render - Apply the six canvas coefficients in local input coordinates.
 * @param settings - Optional clock, point mapper, diagnostics and ordered plugins.
 * @returns A manager starting from the identity matrix.
 * @example
 * ```typescript
 * import { createCanvasPreset } from 'one-touch/presets'
 * const canvas = createCanvasPreset(matrix => console.log(...matrix))
 * canvas.destroy()
 * ```
 */
export function createCanvasPreset<
  const P extends readonly PluginRegistration[] = readonly [],
>(
  render: (matrix: Matrix) => void,
  ...settings: HookArguments<P, SurfaceHooks<P>>
) {
  return createSurface<Matrix, P>(
    [1, 0, 0, 1, 0, 0],
    (matrix, event) => {
      const center = getPivot(event)

      return composeTransform(
        matrix,
        {
          x: center.x - event.delta.x,
          y: center.y - event.delta.y,
        },
        center,
        event,
      )
    },
    render,
    settings[0] ?? {},
  )
}
