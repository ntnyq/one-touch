import { SKYLINE_RENDERER, RENDER_MODE } from '../constants.ts'
import type { Driver, Engine, Plan, Surface, View, Worklet } from '../types.ts'
import { recordTick, updateSurface } from './profile.ts'

/**
 * Delay in milliseconds between animation ticks, targeting roughly 60 frames per second.
 */
const FRAME_INTERVAL_MS = 16

/**
 * Sample against elapsed time so delayed timer ticks preserve the destination.
 * @param host - Mounted surface that owns the motion state.
 * @param engine - Supplies the release sampler for elapsed milliseconds.
 * @returns A timer-backed driver that coalesces pending preview writes.
 */
export function createTimerDriver(host: Surface, { sample }: Engine): Driver {
  let timer: ReturnType<typeof setTimeout> | undefined
  let current: View | undefined

  const { draw, clear } = createPreviewQueue(host)

  function stop() {
    clear()

    if (timer !== undefined) {
      clearTimeout(timer)
    }

    timer = undefined
    const view = current

    current = undefined

    return view
  }

  return {
    read: () => current,
    draw,
    stop,
    dispose: stop,
    play(plan, finish) {
      const start = Date.now()

      recordTick(host, true)
      current = plan.from
      draw(current)

      function tick() {
        recordTick(host)
        const elapsed = Math.max(0, Date.now() - start)
        const view = sample(plan, elapsed)

        if (elapsed >= plan.duration) {
          stop()
          finish(view)

          return
        }

        current = view
        draw(view)
        timer = setTimeout(tick, FRAME_INTERVAL_MS)
      }

      timer = setTimeout(tick, FRAME_INTERVAL_MS)
    },
  }
}

/**
 * Older hosts can expose a partial Worklet API.
 * @param api - Worklet primitives exposed by the host.
 * @returns Whether all operations required by the shared clock are available.
 */
function hasClock(api?: Partial<Worklet>): api is Worklet {
  return (
    typeof api?.shared === 'function'
    && typeof api.timing === 'function'
    && typeof api.runOnJS === 'function'
    && typeof api.cancelAnimation === 'function'
  )
}

/**
 * Bind synchronously once the node has been rendered.
 */
const STYLE_OPTIONS = {
  /**
   * Apply the initial transform as soon as the style is bound.
   */
  immediate: true,
  /**
   * Flush style changes synchronously on the Skyline node.
   */
  flush: 'sync',
} as const

/**
 * Attach one shared clock to the current Skyline node after WXML has mounted.
 * A late style identifier must still be cleared if the node has been replaced.
 * @param host - Mounted component that owns the animated style.
 * @param engine - Samples a release plan at the worklet clock time.
 * @param api - Worklet primitives exposed by the host.
 * @returns A driver, or undefined when the renderer or host lacks support.
 */
export function bindSkyline(
  host: Surface,
  engine: Engine,
  api?: Partial<Worklet>,
): Driver | undefined {
  const { renderMode } = host.data

  if (
    host.renderer !== SKYLINE_RENDERER
    || renderMode === RENDER_MODE.js
    || renderMode === RENDER_MODE.wxs
    || !hasClock(api)
    || !host.applyAnimatedStyle
    || !host.clearAnimatedStyle
  ) {
    return undefined
  }

  const selector = '.ot-motion'
  const { sample } = engine
  const view = api.shared(host.data.view)
  const curve = api.shared<Plan | null>(null)
  const elapsed = api.shared(0)
  let disposed = false
  let styleId: number | undefined
  const clock = createWorkletClock(api, engine, {
    view,
    curve,
    elapsed,
  })

  host.applyAnimatedStyle(
    selector,
    () => {
      'worklet'
      const plan = curve.value
      const v = plan ? sample(plan, elapsed.value) : view.value

      return {
        transform: `translate(${v.x}px,${v.y}px) rotate(${v.rotation}deg) scale(${v.scale})`,
      }
    },
    STYLE_OPTIONS,
    ({ styleId: id }) => {
      if (disposed) {
        host.clearAnimatedStyle?.(selector, [id])
      } else {
        styleId = id
      }
    },
  )

  return {
    ...clock,
    dispose() {
      disposed = true
      clock.stop()

      if (styleId !== undefined) {
        host.clearAnimatedStyle?.(selector, [styleId])
      }
    },
  }
}

/**
 * The analytic motion curve already accounts for elapsed time.
 * @param progress - Normalized elapsed time.
 * @returns Unmodified progress to avoid applying easing twice.
 */
function linearTime(progress: number) {
  'worklet'

  return progress
}

/**
 * Keep release frames on the UI thread. Only the completion crosses back to JS.
 * @param api - Validated Skyline worklet primitives.
 * @param engine - Motion engine shared by live input and replay.
 * @param values - Shared view, release plan and elapsed milliseconds.
 * @returns Worklet controls for reading, drawing and interrupting the current release.
 */
function createWorkletClock(
  api: Worklet,
  engine: Engine,
  values: {
    view: { value: View }
    curve: { value: Plan | null }
    elapsed: { value: number }
  },
): Omit<Driver, 'dispose'> {
  const { view, curve, elapsed } = values
  const { runOnJS } = api
  let active: Plan | undefined

  function draw(next: View) {
    view.value = next
    curve.value = null
  }

  return {
    read: () => (active ? engine.sample(active, elapsed.value) : undefined),
    draw,
    stop() {
      const plan = active

      if (!plan) {
        return undefined
      }

      active = undefined
      api.cancelAnimation(elapsed)
      const next = engine.sample(plan, elapsed.value)

      draw(next)

      return next
    },
    play(plan, finish) {
      active = plan
      const complete = () => {
        if (active !== plan) {
          return
        }

        active = undefined
        const target = engine.sample(plan, plan.duration)

        draw(target)
        finish(target)
      }

      elapsed.value = 0
      curve.value = plan
      elapsed.value = api.timing(
        plan.duration,
        {
          duration: plan.duration,
          easing: linearTime,
        },
        finished => {
          'worklet'

          if (finished) {
            runOnJS(complete)()
          }
        },
      )
    },
  }
}

/**
 * Drop stale preview writes after a final commit or a renderer change.
 * @param host - Mounted surface that owns the motion state.
 * @returns Operations for drawing the latest preview and invalidating queued writes.
 */
function createPreviewQueue(host: Surface) {
  let pending = false
  let queued: View | undefined
  let generation = 0

  function clear() {
    generation++
    pending = false
    queued = undefined
  }

  function draw(preview: View) {
    // Retain only the latest draw while the previous setData is in flight.
    if (pending) {
      queued = preview

      return
    }

    const last = host.data.preview ?? host.data.view

    if (
      last.x === preview.x
      && last.y === preview.y
      && last.rotation === preview.rotation
      && last.scale === preview.scale
    ) {
      return
    }

    const revision = generation

    pending = true
    updateSurface(
      host,
      {
        preview,
      },
      () => {
        if (generation !== revision) {
          return
        }

        pending = false
        const next = queued

        queued = undefined

        if (next) {
          draw(next)
        }
      },
    )
  }

  return {
    clear,
    draw,
  }
}
