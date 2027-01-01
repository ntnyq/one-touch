import type { createGestureBehavior } from './components/gesture.ts'
import type { createController } from './motion/controller.ts'
import type { profileMethods } from './motion/profile.ts'
import type { createReplay } from './replay/replay.ts'
import type { Handoff } from './types.ts'

/**
 * Strip internal host receivers from methods exposed by selectComponent.
 */
type Bound<T> = { [K in keyof T]: OmitThisParameter<T[K]> }

/**
 * Native gesture behavior including synchronous replay.
 */
export type GestureInstance = Bound<
  ReturnType<typeof createGestureBehavior>['methods']
>

/**
 * Motion commands and detached replay available on a transform component.
 */
export type TransformInstance = Bound<
  Omit<ReturnType<typeof createController>, 'syncMotion'>
    & ReturnType<typeof createReplay>
    & typeof profileMethods
> & {
  /**
   * Remeasure the viewport and constrain the current transform after layout changes.
   * @example
   * ```typescript
   * import type { TransformInstance } from '@one-touch/wechat'
   * declare const photo: TransformInstance
   * photo.refreshBounds()
   * ```
   */
  refreshBounds(): void
}

/**
 * Single-axis or free drag commands.
 */
export type DraggableInstance = Omit<
  TransformInstance,
  | 'zoomTo'
  | 'zoomBy'
  | 'rotateTo'
  | 'fitToView'
  | 'screenToContent'
  | 'contentToScreen'
>

/**
 * Forward signed residual displacement once and return the unconsumed pixels.
 */
export type ScrollCoordinatorInstance = {
  /**
   * Remeasure the visible coordinator and update its scroll limits.
   * @example
   * ```typescript
   * import type { ScrollCoordinatorInstance } from '@one-touch/wechat'
   * declare const scroll: ScrollCoordinatorInstance
   * scroll.refresh()
   * ```
   */
  refresh(): void
  /**
   * Distribute residual finger movement across the scroll layers.
   * @param detail - Signed displacement and optional momentum from a child.
   * @returns Unconsumed pixels, including the full delta when hidden or detached.
   * @example
   * ```typescript
   * import type { ScrollCoordinatorInstance } from '@one-touch/wechat'
   * declare const scroll: ScrollCoordinatorInstance
   * const rest = scroll.consume({ axis: 'y', delta: -12, reason: 'edge' })
   * ```
   */
  consume(detail: Handoff): number
  /**
   * Stop the tracked contact and any ongoing scroll animation.
   * @example
   * ```typescript
   * import type { ScrollCoordinatorInstance } from '@one-touch/wechat'
   * declare const scroll: ScrollCoordinatorInstance
   * scroll.interrupt()
   * ```
   */
  interrupt(): void
}

/**
 * Narrow a native component selection before issuing transform commands.
 * @param value - Result of selectComponent.
 * @returns Whether the selection exposes the transform component API.
 * @example
 * ```typescript
 * import { isTransformInstance } from '@one-touch/wechat'
 * declare const host: { selectComponent(selector: string): unknown }
 * const photo = host.selectComponent('#photo')
 * if (isTransformInstance(photo)) photo.zoomTo(2)
 * ```
 */
export function isTransformInstance(
  value: unknown,
): value is TransformInstance {
  return (
    typeof value === 'object'
    && value !== null
    && 'data' in value
    && typeof value.data === 'object'
    && value.data !== null
    && 'dragOnly' in value.data
    && value.data.dragOnly === false
    && [
      'zoomTo',
      'zoomBy',
      'rotateTo',
      'fitToView',
      'refreshBounds',
      'screenToContent',
      'contentToScreen',
      'getTransform',
      'getState',
      'setTransform',
      'animateTo',
      'reset',
      'stop',
      'cancel',
      'disable',
      'enable',
      'replay',
      'replayPan',
      'startProfile',
      'stopProfile',
      'replayScenario',
    ].every(key => typeof Reflect.get(value, key) === 'function')
  )
}
