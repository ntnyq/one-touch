import type { PluginRegistration } from '@one-touch/manager'
import { createDefaultPlugins } from '@one-touch/recognizers'
import { createController } from './controller.ts'
import type { UseGestureOptions, PresetSelection } from './types.ts'

/**
 * Defer plugin setup until the component commits, including Strict Mode remounts.
 * @template TOnly - Names selected from the built-in preset.
 * @returns Stable public controls and lifecycle operations for one surface.
 * @example
 * ```typescript
 * import { createBinding } from '@one-touch/bindings'
 * const controller = createBinding()
 * controller.update({ onTap: frame => console.log(frame.center) })
 * controller.binding.ref(document.body)
 * controller.dispose()
 * ```
 */
export function createBinding<
  TRaw = unknown,
  TPlugins extends readonly PluginRegistration[] = readonly [],
  TOnly extends PresetSelection = PresetSelection,
>() {
  return createController<
    TRaw,
    | Record<string, never>
    | UseGestureOptions<TRaw, TPlugins, TOnly>
    | UseGestureOptions<TRaw, readonly [], TOnly>,
    TPlugins,
    true,
    TOnly
  >(
    options =>
      createDefaultPlugins<readonly PluginRegistration[]>({
        ...options,
        plugins: options.plugins ?? [],
      }),
    true,
  )
}
