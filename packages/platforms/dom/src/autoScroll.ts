import type { Point } from '@one-touch/core'
import { createEdgeVelocity } from '@one-touch/interactions'
import type { EdgeScrollOptions } from '@one-touch/interactions'
import { SCROLL_AXIS, SCROLL_PROPERTY } from './constants.ts'

/**
 * Cap elapsed milliseconds per step to limit scroll jumps after delayed frames.
 */
const MAX_FRAME_DELTA_MS = 64

/**
 * Synchronously scrolling LTR viewport with nonnegative offsets.
 */
type Scroller = {
  scrollLeft: number
  scrollTop: number
  readonly clientWidth: number
  readonly clientHeight: number
  readonly clientLeft: number
  readonly clientTop: number
  readonly scrollWidth: number
  readonly scrollHeight: number
  getBoundingClientRect: () => { left: number; top: number }
}

/**
 * Browser edge scrolling in CSS pixels.
 */
export interface AutoScrollOptions extends EdgeScrollOptions {
  /**
   * Innermost viewport.
   */
  container: Scroller
  /**
   * Additional scroll surfaces in order from nearest to farthest.
   */
  parents?: readonly Scroller[]
  /**
   * Restrict to one axis. Omit for both.
   */
  axis?: keyof Point
  /**
   * Actual combined displacement after rounding and boundary clamping.
   */
  onScroll?: (delta: Point) => void
}

/**
 * Apply one axis from child to parent, retaining subpixel rounding locally.
 * @param containers - Ordered scrolling chain.
 * @param horizontal - Select the horizontal axis.
 * @returns A displacement writer with independent rounding state.
 */
function createWriter(containers: readonly Scroller[], horizontal: boolean) {
  const key = horizontal ? SCROLL_PROPERTY.x : SCROLL_PROPERTY.y
  const positions = new Map<Scroller, { actual: number; target: number }>()

  return (distance: number) => {
    let remaining = distance
    let moved = 0
    let advanced = false

    for (const element of containers) {
      if (!remaining) {
        break
      }

      const before = element[key]
      const previous = positions.get(element)
      const start = previous?.actual === before ? previous.target : before
      const max = horizontal
        ? element.scrollWidth - element.clientWidth
        : element.scrollHeight - element.clientHeight
      const target = Math.max(0, Math.min(max, start + remaining))

      if (target === start) {
        continue
      }

      advanced = true
      element[key] = target
      const actual = element[key]

      positions.set(element, {
        actual,
        target,
      })
      moved += actual - before
      remaining -= target - start

      if (target > 0 && target < max) {
        break
      }
    }

    return {
      moved,
      advanced,
    }
  }
}

/**
 * Read the viewport on each frame because ancestor scrolling can move it.
 * @param options - Surface and axis policy.
 * @returns Velocity in CSS pixels per second.
 */
function createVelocityReader(options: AutoScrollOptions) {
  const { container, axis } = options
  const speed = createEdgeVelocity(options)

  return (point: Point) => {
    const { left, top } = container.getBoundingClientRect()
    const vx =
      axis === SCROLL_AXIS.y
        ? 0
        : speed(point.x - left - container.clientLeft, container.clientWidth)
    const vy =
      axis === SCROLL_AXIS.x
        ? 0
        : speed(point.y - top - container.clientTop, container.clientHeight)

    return {
      vx,
      vy,
    }
  }
}

/**
 * Keep scheduling while any axis can advance, including subpixel writes.
 * @param options - Nested containers and velocity policy.
 * @returns Whether another frame is needed.
 */
function createScrollStep(options: AutoScrollOptions) {
  const { container, parents = [], onScroll } = options
  const containers = [container, ...parents]
  const measure = createVelocityReader(options)
  const writeX = createWriter(containers, true)
  const writeY = createWriter(containers, false)

  return (point: Point, seconds: number) => {
    const { vx, vy } = measure(point)

    if (!vx && !vy) {
      return false
    }

    if (!seconds) {
      return true
    }

    const x = writeX(vx * seconds)
    const y = writeY(vy * seconds)

    if (x.moved || y.moved) {
      onScroll?.({
        x: x.moved,
        y: y.moved,
      })
    }

    return x.advanced || y.advanced
  }
}

/**
 * Drive scroll frames from the latest client coordinates, including stationary holds.
 * @param options - Container, optional ancestors, velocity and notification.
 * @returns Update during a drag, stop on release or cancellation and destroy on unmount.
 * @example
 * ```typescript
 * import { createAutoScroll } from 'one-touch/dom'
 * const scroll = createAutoScroll({container:document.documentElement,axis:'y'})
 * scroll.update({x:10,y:5})
 * scroll.stop()
 * scroll.destroy()
 * ```
 */
export function createAutoScroll(options: AutoScrollOptions) {
  let advance = createScrollStep(options)
  let point: Point | undefined
  let frame: number | undefined
  let last: number | undefined
  let destroyed = false

  function stop() {
    if (frame !== undefined) {
      cancelAnimationFrame(frame)
    }

    frame = undefined
    last = undefined
    point = undefined
    advance = createScrollStep(options)
  }

  /**
   * Bound elapsed time after background throttling to avoid a large jump.
   */
  function tick(time: number) {
    frame = undefined

    if (!point) {
      return
    }

    const seconds =
      Math.min(MAX_FRAME_DELTA_MS, Math.max(0, time - (last ?? time))) / 1000

    last = time

    if (!advance(point, seconds)) {
      last = undefined

      return
    }

    scheduleFrame()
  }

  /**
   * Recheck the drag after onScroll, which can stop or replace it.
   */
  function scheduleFrame() {
    if (point) {
      frame ??= requestAnimationFrame(tick)
    }
  }

  function update(client: Point) {
    if (destroyed) {
      return
    }

    point = client

    scheduleFrame()
  }

  function destroy() {
    destroyed = true
    stop()
  }

  return {
    /**
     * Keep at most one scheduled frame per drag.
     * @param client - Latest pointer position in viewport pixels.
     * @example
     * ```typescript
     * import { createAutoScroll } from 'one-touch/dom'
     * const scroll = createAutoScroll({ container: document.documentElement })
     * scroll.update({ x: 20, y: 4 })
     * // The next frame checks the distance to the top edge.
     * ```
     */
    update,
    /**
     * Cancel queued work and discard the previous drag's rounding state.
     * @example
     * ```typescript
     * import { createAutoScroll } from 'one-touch/dom'
     * const scroll = createAutoScroll({ container: document.documentElement })
     * scroll.update({ x: 20, y: 4 })
     * scroll.stop() // Cancel the frame and allow a new drag.
     * ```
     */
    stop,
    /**
     * Permanently detach this controller.
     * @example
     * ```typescript
     * import { createAutoScroll } from 'one-touch/dom'
     * const scroll = createAutoScroll({ container: document.documentElement })
     * scroll.update({ x: 20, y: 4 })
     * scroll.destroy() // Later updates are ignored.
     * ```
     */
    destroy,
  }
}
