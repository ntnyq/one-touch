import type { GestureBinding as SharedBinding } from '@one-touch/bindings'
import type { GestureTarget } from '@one-touch/dom'
import type { VNodeRef } from 'vue'

/**
 * A Vue template ref may receive a component instance or an element.
 */
type TemplateTarget = Parameters<
  Extract<VNodeRef, (...args: never[]) => unknown>
>[0]

/**
 * Vue session controls and a template-compatible browser ref.
 */
export type GestureBinding<TRaw = unknown> = Omit<
  SharedBinding<TRaw>,
  'ref'
> & {
  /**
   * Bind browser elements and detach on null or non-element template refs.
   */
  readonly ref: (target: TemplateTarget | GestureTarget) => void
}
