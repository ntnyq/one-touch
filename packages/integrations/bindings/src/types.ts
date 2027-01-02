import type { GestureInstance } from '@one-touch/core'
import type { BindGestureOptions, GestureTarget } from '@one-touch/dom'
import type {
  GestureManager,
  ManagerOptions,
  PluginInspection,
  PluginRegistration,
} from '@one-touch/manager'
import type { createTouchHandlers } from '@one-touch/miniprogram'
import type {
  createDefaultPlugins,
  GestureOptions,
} from '@one-touch/recognizers'

/**
 * Supported preset names derived from the recognizer package.
 */
export type PresetSelection = NonNullable<GestureOptions['only']>

/**
 * Preset recognizers, optional plugins and the browser scrolling policy.
 * @template TRaw - Native event type retained by the component handlers.
 * @template TPlugins - Additional plugin definitions in registration order.
 * @template TOnly - Names selected from the built-in preset.
 */
export type UseGestureOptions<
  TRaw = unknown,
  TPlugins extends readonly PluginRegistration[] = readonly [],
  TOnly extends PresetSelection = PresetSelection,
> = GestureOptions<TRaw, TPlugins, TOnly> & BindGestureOptions

/**
 * Include built-ins only for adapters using the preset.
 * @template TOnly - Names selected from the built-in preset.
 */
export type BindingPlugins<
  TPlugins extends readonly PluginRegistration[],
  TPreset extends boolean,
  TOnly extends PresetSelection,
> = TPreset extends true
  ? ReturnType<typeof createDefaultPlugins<TPlugins, TOnly>>
  : TPlugins

/**
 * Stable references for one component instance across updates.
 * @template TRaw - Native event retained on gesture frames.
 * @template TPlugins - Additional plugins or the complete explicit tuple.
 * @template TPreset - Whether the adapter prepends the built-in plugins.
 * @template TOnly - Names selected from the built-in preset.
 */
export interface GestureBinding<
  TRaw = unknown,
  TPlugins extends readonly PluginRegistration[] = readonly [],
  TPreset extends boolean = true,
  TOnly extends PresetSelection = PresetSelection,
> {
  /**
   * Session controls and manual input. Enablement follows manager replacements.
   * Plugin queries return undefined until installation and after disposal.
   * Option patches target the current installation only. The framework owns cleanup.
   */
  readonly gesture: Omit<GestureInstance<TRaw>, 'enable' | 'disable'>
    & Pick<
      GestureManager<BindingPlugins<TPlugins, TPreset, TOnly>, TRaw>,
      'subscribe' | 'once' | 'enable' | 'disable' | 'updateOptions'
    >
    & PluginInspection<
      BindingPlugins<TPlugins, TPreset, TOnly>[number],
      undefined
    > & {
      /**
       * Extensions of the current installation. Entries are absent before mount and after disposal.
       */
      readonly extensions: Partial<
        GestureManager<
          BindingPlugins<TPlugins, TPreset, TOnly>,
          TRaw
        >['extensions']
      >
    }
  /**
   * Bind these callbacks to a mini program component.
   */
  readonly handlers: ReturnType<typeof createTouchHandlers<TRaw>>
  /**
   * Browser callback ref. Pass null to detach the current element.
   * @param element - New interaction surface, or null to remove listeners.
   * @example
   * ```typescript
   * import { createBinding } from '@one-touch/bindings'
   * const controller = createBinding()
   * controller.update({})
   * controller.binding.ref(document.body)
   * controller.binding.ref(null)
   * controller.dispose()
   * ```
   */
  readonly ref: (element: GestureTarget | null) => void
}

/**
 * Options inferred solely from explicitly registered plugins.
 */
export type PluginGestureOptions<
  TPlugins extends readonly PluginRegistration[],
  TRaw = unknown,
> = ManagerOptions<TPlugins, TRaw> & BindGestureOptions

/**
 * Lifecycle fields common to preset and explicit registrations.
 */
export type BindingSettings<TRaw> = {
  /**
   * Own settings keyed by plugin name. Public adapters validate the tuple.
   */
  options?: object | undefined
  /**
   * Active preset selection, compared independently of caller array identity.
   */
  only?: PresetSelection | undefined
} & {
  [
    K in
      | 'plugins'
      | 'clock'
      | 'trace'
      | 'lifecycleNow'
      | 'rules'
      | 'onInput'
      | 'mapPoint'
      | 'pointerCancel'
  ]?: ManagerOptions<readonly PluginRegistration[], TRaw>[K] | undefined
} & BindGestureOptions
