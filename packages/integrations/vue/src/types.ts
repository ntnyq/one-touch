import type {
  GestureBinding as SharedBinding,
  PluginGestureOptions as SharedPluginOptions,
  UseGestureOptions as SharedOptions,
} from '@one-touch/bindings'
import type { GestureTarget } from '@one-touch/dom'
import type { PluginRegistration } from '@one-touch/manager'
import type { MaybeRefOrGetter, VNodeRef } from 'vue'

/**
 * Vue preset settings with an optional reactive browser target.
 * @template TRaw - Native input retained on gesture frames.
 * @template TPlugins - Additional recognizers in registration order.
 */
export type UseGestureOptions<
  TRaw = unknown,
  TPlugins extends readonly PluginRegistration[] = readonly [],
> = SharedOptions<TRaw, TPlugins> & TargetOptions

/**
 * Vue settings inferred from the explicit plugin tuple and its optional browser target.
 * @template TPlugins - Recognizers in registration order.
 * @template TRaw - Native input retained on gesture frames.
 */
export type PluginGestureOptions<
  TPlugins extends readonly PluginRegistration[],
  TRaw = unknown,
> = SharedPluginOptions<TPlugins, TRaw> & TargetOptions

/**
 * Browser target shared by the Vue composables.
 */
type TargetOptions = {
  /**
   * Follow an element, template ref or getter. A nullish value detaches it.
   */
  target?: MaybeRefOrGetter<GestureTarget | null | undefined>
}

/**
 * A Vue template ref may receive a component instance or an element.
 */
type TemplateTarget = Parameters<
  Extract<VNodeRef, (...args: never[]) => unknown>
>[0]

/**
 * Vue session controls and a template-compatible browser ref.
 */
export type GestureBinding<
  TRaw = unknown,
  TPlugins extends readonly PluginRegistration[] = readonly [],
  TPreset extends boolean = true,
> = Omit<SharedBinding<TRaw, TPlugins, TPreset>, 'ref'> & {
  /**
   * Bind browser elements and detach on null or non-element template refs.
   * @param target - Current template ref value supplied by Vue.
   * @example
   * ```typescript
   * import { useGesture } from 'one-touch/vue'
   * const binding = useGesture()
   * binding.ref(document.body)
   * binding.ref(null) // Detach the element.
   * ```
   */
  readonly ref: (target: TemplateTarget | GestureTarget) => void
}
