import { clamp, rubberband } from './core.ts'
import { createInertia } from './inertia.ts'

/**
 * Coordinates relative to the center of the fitted content.
 */
interface Offset {
  /**
   * Horizontal distance in pixels.
   */
  readonly x: number
  /**
   * Vertical distance in pixels.
   */
  readonly y: number
}

/**
 * Translation after scaling the content around its center.
 */
interface View extends Offset {
  /**
   * Magnification relative to the fitted size.
   */
  readonly scale: number
}

/**
 * Independent offsets for a single zoom operation.
 */
interface ZoomOptions {
  /**
   * Focal point in pixels relative to the viewport center.
   * @default { x: 0, y: 0 }
   */
  pivot?: Offset
  /**
   * Center movement in pixels applied before scaling.
   * @default { x: 0, y: 0 }
   */
  delta?: Offset
}

/**
 * Control a fitted surface without relying on a host animation clock.
 * @param size - Current fitted dimensions in pixels.
 * @param maxScale - Maximum magnification, at least one.
 * @returns View operations and interruptible elapsed-time motion.
 * @example
 * ```typescript
 * import { createViewport } from 'one-touch/physics'
 * const view=createViewport(()=>({width:200,height:100}),4)
 * view.zoom(2, { pivot: { x: 20, y: 0 } }) // x = -20
 * const sample=view.release({x:1,y:0})
 * sample(16)
 * view.interrupt()
 * ```
 */
export function createViewport(
  size: () => { width: number; height: number },
  maxScale: number,
) {
  clamp(1, 1, maxScale)
  const state = createState()

  function restore(next: View) {
    const scale = clamp(next.scale, 1, maxScale)
    const { x, y } = getTranslationLimits(size, scale)

    return state.set({
      scale,
      x: clamp(next.x, -x, x) + 0,
      y: clamp(next.y, -y, y) + 0,
    })
  }

  return {
    /**
     * Read the current displayed transform.
     * @returns The displayed offset and magnification, including any elastic overscroll.
     * @example
     * ```typescript
     * import { createViewport } from 'one-touch/physics'
     * const v = createViewport(() => ({ width: 200, height: 100 }), 4)
     * v.getState()
     * ```
     */
    getState: () => state.view,
    /**
     * Stop pending samples on contact start or unmount.
     * @example
     * ```typescript
     * import { createViewport } from 'one-touch/physics'
     * const v = createViewport(() => ({ width: 200, height: 100 }), 4)
     * v.interrupt()
     * ```
     */
    interrupt: state.interrupt,
    /**
     * Restore and constrain a saved transform.
     * @param next - Saved offset and magnification.
     * @returns The restored view after applying current size and scale limits.
     * @example
     * ```typescript
     * import { createViewport } from 'one-touch/physics'
     * const v = createViewport(() => ({ width: 200, height: 100 }), 4)
     * v.restore(v.getState())
     * ```
     */
    restore,
    /**
     * Scale around the current focal point after applying the center delta.
     * @param value - Absolute magnification clamped between one and the configured maximum.
     * @param options - Focal point and movement since the previous sample.
     * @returns The constrained view after zooming.
     * @example
     * ```typescript
     * import { createViewport } from 'one-touch/physics'
     * const v = createViewport(() => ({ width: 200, height: 100 }), 4)
     * v.zoom(2, { pivot: { x: 12, y: 0 } }) // x = -12
     * ```
     */
    zoom(value: number, options: ZoomOptions = {}) {
      const { pivot = origin, delta = origin } = options
      const scale = clamp(value, 1, maxScale)
      const { view } = state
      const ratio = scale / view.scale

      return restore({
        scale,
        x: pivot.x + (view.x + delta.x - pivot.x) * ratio,
        y: pivot.y + (view.y + delta.y - pivot.y) * ratio,
      })
    },
    /**
     * Apply incremental translation with optional elastic overscroll in pixels.
     * @param delta - Signed movement in pixels since the previous sample.
     * @param extent - Elastic travel in pixels. Omit to clamp at the bounds.
     * @returns The displayed view after applying boundary resistance.
     * @example
     * ```typescript
     * import { createViewport } from 'one-touch/physics'
     * const v = createViewport(() => ({ width: 200, height: 100 }), 4)
     * v.pan({ x: 20, y: 0 }, 40)
     * ```
     */
    pan(delta: Offset, extent?: number) {
      const { view } = state
      const limit = getTranslationLimits(size, view.scale)
      const raw = state.raw ?? recoverRawOffset(view, limit, extent)
      const result = applyTranslation(raw, delta, limit, extent)

      return state.set(
        {
          ...result.position,
          scale: view.scale,
        },
        result.raw,
      )
    },
    /**
     * Start motion at the signed release velocity in px/ms. Sample elapsed milliseconds until done.
     * @param velocity - Signed horizontal and vertical speeds in pixels per millisecond.
     * @param points - Optional snap offsets in pixels for each axis.
     * @returns A sampler accepting elapsed milliseconds. Interrupted samplers report the current view as done.
     * @example
     * ```typescript
     * import { createViewport } from 'one-touch/physics'
     * const v = createViewport(() => ({ width: 200, height: 100 }), 4)
     * v.release({ x: 1, y: 0 })(16)
     * ```
     */
    release(
      velocity: Offset,
      points?: { x?: readonly number[]; y?: readonly number[] },
    ) {
      const { view } = state
      const sample = createReleaseMotion(
        view,
        velocity,
        getTranslationLimits(size, view.scale),
        points,
      )

      return state.play(sample)
    },
  }
}

/**
 * Derive symmetric bounds from the scaled fitted dimensions.
 * @param size - Current layout reader.
 * @param scale - Clamped magnification.
 * @returns Maximum translation per axis.
 */
function getTranslationLimits(
  size: () => { width: number; height: number },
  scale: number,
) {
  const { width, height } = size()

  if (
    !Number.isFinite(width)
    || !Number.isFinite(height)
    || width < 0
    || height < 0
  ) {
    throw new RangeError('Invalid viewport size')
  }

  return {
    x: (width * (scale - 1)) / 2,
    y: (height * (scale - 1)) / 2,
  }
}

/**
 * Invert rubberband once when resuming a sampled spring.
 * @param view - Last rendered offsets in pixels.
 * @param limit - Current translation bounds.
 * @param extent - Elastic extent used by the next drag.
 * @returns Uncompressed drag coordinates.
 */
function recoverRawOffset(view: Offset, limit: Offset, extent?: number) {
  /**
   * Recover the raw displacement from a resisted offset.
   */
  function expandOverscroll(value: number, bound: number) {
    const edge = clamp(value, -bound, bound)
    const distance = value - edge

    return extent !== undefined && Math.abs(distance) < extent
      ? edge + distance / (1 - Math.abs(distance) / extent)
      : value
  }

  return {
    x: expandOverscroll(view.x, limit.x),
    y: expandOverscroll(view.y, limit.y),
  }
}

/**
 * Preserve the uncompressed offset across elastic drag updates.
 * @param raw - Uncompressed position.
 * @param delta - Input movement.
 * @param limit - Permitted offsets.
 * @param extent - Optional maximum visible overscroll.
 * @returns Display and tracking coordinates.
 */
function applyTranslation(
  raw: Offset,
  delta: Offset,
  limit: Offset,
  extent?: number,
) {
  /**
   * Apply the configured clamp or resistance at the axis boundary.
   */
  function constrainOffset(value: number, bound: number) {
    return extent === undefined
      ? clamp(value, -bound, bound)
      : rubberband(value, -bound, bound, extent)
  }

  const next = {
    x: raw.x + delta.x,
    y: raw.y + delta.y,
  }

  const position = {
    x: constrainOffset(next.x, limit.x),
    y: constrainOffset(next.y, limit.y),
  }

  return {
    position,
    raw: extent === undefined ? position : next,
  }
}

/**
 * Sample both axes on a common time base.
 * @param view - Display at release.
 * @param velocity - Signed pixels per millisecond.
 * @param limit - Bound on each axis.
 * @param points - Optional snap targets.
 * @returns A sampler with a combined rest flag.
 */
function createReleaseMotion(
  view: View,
  velocity: Offset,
  limit: Offset,
  points?: { x?: readonly number[]; y?: readonly number[] },
) {
  const horizontal = createInertia(view.x, velocity.x, {
    min: -limit.x,
    max: limit.x,
    ...(points?.x && {
      snapPoints: points.x,
    }),
  })
  const vertical = createInertia(view.y, velocity.y, {
    min: -limit.y,
    max: limit.y,
    ...(points?.y && {
      snapPoints: points.y,
    }),
  })

  return (elapsed: number) => {
    const x = horizontal(elapsed)
    const y = vertical(elapsed)

    return {
      view: {
        scale: view.scale,
        x: x.value,
        y: y.value,
      },
      isDone: x.isDone && y.isDone,
    }
  }
}

/**
 * Fitted center with no translation.
 */
const origin = {
  x: 0,
  y: 0,
}

/**
 * Keep raw drag coordinates separate from displayed offsets. Each release
 * owns a unique sampler so a queued frame cannot overwrite a later gesture.
 * @returns Local state and animation lifecycle operations.
 */
function createState() {
  let view: View = {
    ...origin,
    scale: 1,
  }
  let raw: Offset | undefined = view
  let active: ReturnType<typeof createReleaseMotion> | undefined

  function interrupt() {
    active = undefined
    raw = undefined
  }

  return {
    get view() {
      return view
    },
    get raw() {
      return raw
    },
    interrupt,
    set(next: View, position: Offset = next) {
      view = next
      raw = position
      active = undefined

      return view
    },
    play(sample: ReturnType<typeof createReleaseMotion>) {
      interrupt()
      active = sample

      return (elapsed: number) => {
        if (active !== sample) {
          return {
            view,
            isDone: true,
          }
        }

        const result = sample(elapsed)

        view = result.view
        raw = undefined

        if (result.isDone) {
          interrupt()
        }

        return {
          view,
          isDone: result.isDone,
        }
      }
    },
  }
}
