import { ANIMATION_TYPE, RENDER_MODE, VIEW_DEFAULTS } from '../constants.ts'
import { getGesture } from '../options.ts'
import type {
  AnimationType,
  Engine,
  Plan,
  Point,
  SpringOptions,
  Surface,
  View,
} from '../types.ts'
import { constrain, INITIAL_VIEW, mergeView } from './bounds.ts'
import { recordBridge, updateSurface } from './profile.ts'
import type { createLifecycle, Session, Sessions } from './session.ts'
import { mapPoint, getLayout } from './viewport.ts'

/**
 * A revision replacement also invalidates pending WXS and Worklet callbacks.
 */
type Replace = ReturnType<typeof createLifecycle>['reset']

/**
 * Contact boundary or optional live move copied by the WXS renderer.
 */
type Mirror = {
  id: number
  active: boolean
  start: boolean
  view: View | null
  plan: Plan | null
}

/**
 * Return an independent snapshot. WXS release curves run on a separate clock.
 * @param host - Mounted surface that owns the motion state.
 * @param session - Active render session, if the surface is mounted.
 * @param engine - Motion engine shared by live input and replay.
 * @returns A snapshot of the sampled motion or the last available view.
 */
function readView(
  host: Surface,
  session: Session | undefined,
  engine: Engine,
): View {
  const flight = session?.flight

  if (flight) {
    return engine.sample(flight.plan, Math.max(0, Date.now() - flight.start))
  }

  return {
    ...(session?.driver.read() ?? session?.state.view ?? host.data.view),
  }
}

/**
 * Interrupt timer-driven commands on native contact and track release progress.
 * @param sessions - Render sessions indexed by mounted surface.
 * @returns A handler that synchronizes render-layer frames with the logic layer.
 */
function createMirror(sessions: Sessions) {
  return function syncMotion(this: Surface, frame: Mirror) {
    const session = sessions.get(this)

    if (!session || this.data.revision !== frame.id || this.data.useJs) {
      return
    }

    recordBridge(this)

    if (frame.start && session.animating) {
      session.driver.stop()
    }

    session.state.active = frame.active

    if (frame.view) {
      session.state.view = frame.view
    }

    session.animating = !!frame.plan

    if (frame.plan) {
      session.flight = {
        plan: frame.plan,
        start: Date.now(),
      }
    } else {
      delete session.flight
    }
  }
}

/**
 * Deliver one settle for completed commands, including zero-duration updates.
 * @param host - Mounted surface that owns the motion state.
 * @param sessions - Render sessions indexed by mounted surface.
 * @param replace - Replace the render session and invalidate pending callbacks.
 * @param animation - Starting view, target, duration in milliseconds and optional spring settings.
 */
function animate(
  host: Surface,
  sessions: Sessions,
  replace: Replace,
  animation: {
    from: View
    target: View
    duration: number
    spring: SpringOptions | undefined
  },
) {
  const { from, target, duration, spring } = animation

  if (!Number.isFinite(duration) || duration < 0) {
    throw new RangeError('Invalid animation duration')
  }

  if (!sessions.has(host) || !host.data.visible) {
    return
  }

  replace(host, true, from, session => {
    if (!session.animating) {
      return
    }

    function finish(view: View) {
      const active = sessions.get(host)

      if (active !== session || !active.animating) {
        return
      }

      active.animating = false
      active.state.view = view
      updateSurface(host, {
        view,
        preview: null,
      })
      host.triggerEvent('settle', {
        ...view,
      })
    }

    if (duration === 0) {
      session.driver.draw(target)
      finish(target)
    } else {
      session.driver.play(
        {
          ...(spring
            ? {
                springOptions: spring,
              }
            : {}),
          from,
          target,
          duration,
        },
        finish,
      )
    }
  })
}

/**
 * Keep zoom and coordinate conversion relative to the live transform.
 * @param getTransform - Read the current transform before computing a change.
 * @param write - Apply the calculated transform to the surface.
 * @returns Viewport commands that preserve the requested zoom focus.
 */
function createViewportCommands(
  getTransform: (this: Surface) => View,
  write: (host: Surface, view: View) => void,
) {
  function zoomTo(this: Surface, scale: number, focus?: Point) {
    const view = getTransform.call(this)
    const center = getLayout(this.data)
    const next = mergeView(this.data, view, {
      scale,
    })
    const ratio = next.scale / view.scale
    const x = (focus?.x ?? center.x) - center.x
    const y = (focus?.y ?? center.y) - center.y

    write(
      this,
      mergeView(this.data, next, {
        x: x - (x - view.x) * ratio,
        y: y - (y - view.y) * ratio,
      }),
    )
  }

  return {
    /**
     * Set an absolute magnification within the configured bounds.
     * @param scale - Target scale relative to the fitted content.
     * @param focus - Client pixel to keep fixed, defaulting to the viewport center.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.zoomTo(2, { x: 120, y: 80 })
     * ```
     */
    zoomTo,
    /**
     * Multiply the current magnification.
     * @param factor - Multiplier applied to the current scale.
     * @param focus - Client pixel to keep fixed, defaulting to the viewport center.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.zoomBy(0.5) // Halve the scale within its limits.
     * ```
     */
    zoomBy(this: Surface, factor: number, focus?: Point) {
      zoomTo.call(this, getTransform.call(this).scale * factor, focus)
    },
    /**
     * Set the absolute rotation and reapply translation bounds.
     * @param rotation - Clockwise angle in degrees.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.rotateTo(90)
     * ```
     */
    rotateTo(this: Surface, rotation: number) {
      write(
        this,
        mergeView(this.data, getTransform.call(this), {
          rotation,
        }),
      )
    },
    /**
     * Restore the initial scale, rotation and offset under the current fit policy.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.fitToView()
     * ```
     */
    fitToView(this: Surface) {
      write(this, INITIAL_VIEW)
    },
    /**
     * Invert the current fit and transform.
     * @param point - Client coordinates in pixels.
     * @returns Position in original content pixels.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * const pixel = photo.screenToContent({ x: 120, y: 80 })
     * ```
     */
    screenToContent(this: Surface, point: Point) {
      return mapPoint(this.data, getTransform.call(this), point, true)
    },
    /**
     * Project an original content point through the current fit and transform.
     * @param point - Original content coordinates in pixels.
     * @returns Position in client pixels.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * const corner = photo.contentToScreen({ x: 0, y: 0 })
     * ```
     */
    contentToScreen(this: Surface, point: Point) {
      return mapPoint(this.data, getTransform.call(this), point, false)
    },
  }
}

/**
 * Native commands only act on their own attachment. Parent disabled always wins.
 * @param sessions - Render sessions indexed by mounted surface.
 * @param replace - Replace the render session and invalidate pending callbacks.
 * @param engine - Motion engine shared by live input and replay.
 * @returns Methods for reading and changing the transform and controlling motion.
 */
export function createController(
  sessions: Sessions,
  replace: Replace,
  engine: Engine,
) {
  function getTransform(this: Surface) {
    return readView(this, sessions.get(this), engine)
  }

  function write(host: Surface, view: View) {
    if (sessions.has(host)) {
      replace(host, host.data.visible, view)
    }
  }

  return {
    ...createViewportCommands(getTransform, write),
    syncMotion: createMirror(sessions),
    /**
     * Sample the current view without stopping a release.
     * @returns A detached transform snapshot.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * const scale = photo.getTransform().scale
     * ```
     */
    getTransform,
    /**
     * Inspect recognition and rendering without interrupting motion.
     * @returns Current gesture, input flags, renderer and transform.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * const moving = photo.getState().animating
     * ```
     */
    getState: createStateReader(sessions, engine),
    /**
     * Apply a partial transform immediately within the current bounds.
     * @param patch - Fields to replace, retaining omitted components.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.setTransform({ x: 40, rotation: 90 })
     * ```
     */
    setTransform(this: Surface, patch: Partial<View>) {
      write(this, mergeView(this.data, getTransform.call(this), patch))
    },
    /**
     * Animate from the current view to a constrained target.
     * @param patch - Target fields to change.
     * @param options - Timing or spring settings. Timing defaults to 300 milliseconds.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.animateTo({ scale: 2 }, { duration: 250 })
     * ```
     */
    animateTo(
      this: Surface,
      patch: Partial<View>,
      options: SpringOptions & { type?: AnimationType } = {},
    ) {
      const from = constrain(this.data, getTransform.call(this))
      const target = mergeView(this.data, from, patch)

      animate(this, sessions, replace, {
        from,
        target,
        duration: options.duration ?? VIEW_DEFAULTS.duration,
        spring:
          options.type === ANIMATION_TYPE.spring
            ? {
                ...this.data.springOptions,
                ...options,
              }
            : undefined,
      })
    },
    /**
     * Interrupt motion and keep the currently displayed transform.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.animateTo({ x: 120 })
     * photo.stop()
     * ```
     */
    stop(this: Surface) {
      write(this, getTransform.call(this))
    },
    /**
     * Discard the in-progress preview and restore the committed view.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.cancel()
     * ```
     */
    cancel(this: Surface) {
      write(this, this.data.view)
    },
    /**
     * Restore the initial transform subject to the current bounds.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.reset()
     * ```
     */
    reset(this: Surface) {
      write(this, INITIAL_VIEW)
    },
    ...createSwitch(sessions, replace),
  }
}

/**
 * Use the effective renderer after capability checks.
 * @param host - Mounted surface that owns the motion state.
 * @param session - Current render state and animation driver.
 * @returns The active rendering mode for this surface.
 */
function getRenderer(host: Surface, session?: Session) {
  if (session?.skyline === true) {
    return RENDER_MODE.worklet
  }

  return host.data.useJs ? RENDER_MODE.js : RENDER_MODE.wxs
}

/**
 * Keep imperative input suspension separate from declarative parent settings.
 * @param sessions - Render sessions indexed by mounted surface.
 * @param replace - Replace the render session and invalidate pending callbacks.
 * @returns Enable and disable methods that preserve the current position.
 */
function createSwitch(sessions: Sessions, replace: Replace) {
  function pause(host: Surface, paused: boolean) {
    if (!sessions.has(host) || (host.data.paused ?? false) === paused) {
      return
    }

    updateSurface(host, {
      paused,
    })
    replace(host, host.data.visible)
  }

  return {
    /**
     * Resume input unless the parent still disables the component.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.enable()
     * ```
     */
    enable(this: Surface) {
      pause(this, false)
    },
    /**
     * Pause gesture input while retaining the current position.
     * @example
     * ```typescript
     * import type { TransformInstance } from '@one-touch/wechat'
     * declare const photo: TransformInstance
     * photo.disable()
     * ```
     */
    disable(this: Surface) {
      pause(this, true)
    },
  }
}

/**
 * Read current gesture and rendering state without interrupting animation.
 * @param sessions - Live component sessions.
 * @param engine - Release engine used to sample the current view.
 * @returns A method reporting the surface state and active renderer.
 */
function createStateReader(sessions: Sessions, engine: Engine) {
  return function getState(this: Surface) {
    const session = sessions.get(this)

    return {
      gesture: getGesture(this),
      enabled:
        !!session
        && this.data.visible
        && this.data.disabled !== true
        && this.data.paused !== true,
      active: session?.state.active === true,
      animating: session?.animating === true,
      renderer: getRenderer(this, session),
      transform: readView(this, session, engine),
    }
  }
}
