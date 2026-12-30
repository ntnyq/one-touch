import type { GestureInstance } from '@one-touch/core'
import type { BindGestureOptions, GestureTarget } from '@one-touch/dom'
import type { PluginRegistration } from '@one-touch/manager'
import type { createTouchHandlers } from '@one-touch/miniprogram'
import type { GestureOptions } from '@one-touch/recognizers'

/**
 * Preset recognizers, optional plugins and the browser scrolling policy.
 * @template TRaw - Native event type retained by the component handlers.
 * @template TPlugins - Additional plugin definitions in registration order.
 */
export type UseGestureOptions<
  TRaw = unknown,
  TPlugins extends readonly PluginRegistration[] = readonly [],
> = GestureOptions<TRaw, TPlugins> & BindGestureOptions

/**
 * Stable references for one component instance across updates.
 */
export interface GestureBinding<TRaw = unknown> {
  /**
   * Session controls and manual input. The framework owns cleanup.
   */
  readonly gesture: GestureInstance<TRaw>
  /**
   * Bind these callbacks to a mini program component.
   */
  readonly handlers: ReturnType<typeof createTouchHandlers<TRaw>>
  /**
   * Browser callback ref. Pass null to detach the current element.
   */
  readonly ref: (element: GestureTarget | null) => void
}
