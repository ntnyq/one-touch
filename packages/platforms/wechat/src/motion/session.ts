import { SKYLINE_RENDERER, RENDER_MODE } from '../constants.ts'
import type { Driver, Engine, Plan, Surface, View, Worklet } from '../types.ts'
import { bindSkyline, createTimerDriver } from './animation.ts'
import { constrain } from './bounds.ts'
import { discardProfile, updateSurface } from './profile.ts'
import { getLayout } from './viewport.ts'

/**
 * Preserve a running gesture when the parent writes equivalent properties.
 */
export type Session = {
  measurement?: number
  settings: readonly unknown[]
  state: { view?: View; active?: boolean }
  /**
   * Release curve sent once from WXS instead of crossing layers on every tick.
   */
  flight?: { plan: Plan; start: number }
  /**
   * Includes commands waiting for the replacement view to mount.
   */
  animating: boolean
  driver: Driver
  ready: boolean
  skyline: boolean
}

/**
 * The active component revision owns both the binding and its completion callback.
 */
export type Sessions = WeakMap<Surface, Session>

/**
 * Rebind after changes that affect contact ownership or release bounds.
 * @param host - Mounted surface that owns the motion state.
 * @returns Settings compared across property updates to detect renderer or layout changes.
 */
function getSettings({ data }: Surface) {
  return [
    JSON.stringify([
      data.fit,
      data.autoBounds,
      data.contentWidth,
      data.contentHeight,
      data.scaleRebound,
      data.snapAngles,
      data.snapTolerance,
      data.doubleTapScale,
      data.originX,
      data.originY,
      data.rotatable,
      data.inertiaOptions,
      data.springOptions,
      data.snapMode,
      data.gestureId,
      data.priority,
      data.waitFor,
      data.simultaneousWith,
      data.blocks,
    ]),
    data.renderMode,
    data.disabled,
    data.gesture,
    data.axis,
    data.direction,
    data.maxAngle,
    data.minDistance,
    data.minVelocity,
    data.activationDelay,
    data.minPointers,
    data.maxPointers,
    data.axisThreshold,
    data.handoff,
    data.inertia,
    data.rebound,
    data.minX,
    data.minY,
    data.maxX,
    data.maxY,
    data.minScale,
    data.maxScale,
    JSON.stringify(data.snapX),
    JSON.stringify(data.snapY),
  ]
}

/**
 * Install Worklet only when the rendered slot exists.
 * @param host - Mounted surface that owns the motion state.
 * @param session - Current render state and animation driver.
 * @param engine - Motion engine shared by live input and replay.
 * @param worklet - Optional Skyline worklet primitives.
 */
function bind(
  host: Surface,
  session: Session,
  engine: Engine,
  worklet?: Partial<Worklet>,
) {
  if (session.skyline || !host.data.visible || !session.ready) {
    return
  }

  const driver = bindSkyline(host, engine, worklet)

  if (driver) {
    session.driver.dispose()
    Object.assign(session, {
      driver,
      skyline: true,
    })
  }
}

/**
 * Create fresh gesture state while preserving the component readiness flag.
 * @param host - Mounted motion component.
 * @param engine - Shared transform calculations.
 * @param ready - Whether the host completed its ready hook.
 * @param animating - Whether a command will start an animation after rendering.
 * @returns A session initialized with a fallback driver and the current settings.
 */
function createRenderSession(
  host: Surface,
  engine: Engine,
  ready: boolean,
  animating: boolean,
): Session {
  return {
    settings: getSettings(host),
    state: {},
    animating,
    ready,
    driver: createTimerDriver(host, engine),
    skyline: false,
  }
}

/**
 * Route touch input through the logic layer for JS and Skyline Worklet rendering.
 * @param host - Surface selecting the renderer and native view mode.
 * @returns Whether input must be processed on the JS logic layer.
 */
function usesLogicLayer(host: Surface) {
  const { renderMode } = host.data

  return (
    Boolean(host.data.gestureId)
    || renderMode === RENDER_MODE.js
    || renderMode === RENDER_MODE.worklet
    || (renderMode !== RENDER_MODE.wxs && host.renderer === SKYLINE_RENDERER)
  )
}

/**
 * Accept only the latest measurement for the current render session.
 * @param sessions - Render sessions indexed by mounted surface.
 * @param reset - Recreate the session with the constrained view.
 * @returns A method that applies measured bounds to the current view.
 */
function createBoundsRefresh(
  sessions: Sessions,
  reset: (host: Surface, visible: boolean, view: View) => void,
) {
  return function refreshBounds(this: Surface) {
    const session = sessions.get(this)
    const query = this.createSelectorQuery?.()

    if (!session || !query || !this.data.visible) {
      return
    }

    const request = (session.measurement ?? 0) + 1

    session.measurement = request
    query.select('.ot-viewport').boundingClientRect()
    query.exec(([rect]) => {
      if (
        !rect
        || !(rect.width > 0 && rect.height > 0)
        || sessions.get(this) !== session
        || session.measurement !== request
      ) {
        return
      }

      const layout = getLayout({
        ...this.data,
        viewport: rect,
      })
      const view = session.driver.read() ?? session.state.view ?? this.data.view

      updateSurface(this, {
        viewport: rect,
        slotStyle:
          this.data.fit || this.data.autoBounds === true
            ? `width:${layout.width * layout.ratio}px;height:${layout.height * layout.ratio}px;flex:none;`
            : '',
      })
      reset(this, true, view)
    })
  }
}

/**
 * Recompute layout only for features that depend on viewport geometry.
 * @param host - Mounted surface that owns the motion state.
 * @param refreshBounds - Apply the latest measurement to the mounted surface.
 */
function measure(host: Surface, refreshBounds: (this: Surface) => void) {
  if (
    host.data.fit
    || host.data.autoBounds === true
    || Boolean(host.data.doubleTapScale)
    || Boolean(host.data.slotStyle)
  ) {
    refreshBounds.call(host)
  }
}

/**
 * Replace the driver and ignore callbacks from previous attachments.
 * @param sessions - Render sessions indexed by mounted surface.
 * @param engine - Motion engine shared by live input and replay.
 * @param worklet - Optional Skyline worklet primitives.
 * @returns A reset operation that replaces the driver and advances the revision.
 */
function createReset(
  sessions: Sessions,
  engine: Engine,
  worklet?: Partial<Worklet>,
) {
  return function reset(
    host: Surface,
    visible: boolean,
    view = host.data.view,
    start?: (session: Session) => void,
  ) {
    const previous = sessions.get(host)

    previous?.driver.dispose()
    const session = createRenderSession(
      host,
      engine,
      previous?.ready ?? false,
      start !== undefined,
    )

    sessions.set(host, session)
    updateSurface(
      host,
      {
        visible,
        view: constrain(host.data, view),
        revision: host.data.revision + 1,
        preview: null,
        useJs: usesLogicLayer(host),
      },
      () => {
        if (sessions.get(host) === session) {
          bind(host, session, engine, worklet)
          start?.(session)
        }
      },
    )
  }
}

/**
 * Reset render-layer state without committing an interrupted gesture.
 * @param sessions - Render sessions indexed by mounted surface.
 * @param engine - Motion engine shared by live input and replay.
 * @param worklet - Optional Skyline worklet primitives.
 * @returns Native lifecycle hooks, bounds refresh and session reset operations.
 */
export function createLifecycle(
  sessions: Sessions,
  engine: Engine,
  worklet?: Partial<Worklet>,
) {
  const reset = createReset(sessions, engine, worklet)
  const refreshBounds = createBoundsRefresh(sessions, reset)
  const measureHost = (host: Surface) => measure(host, refreshBounds)

  return {
    refreshBounds,
    reset,
    lifetimes: {
      attached(this: Surface) {
        reset(this, true)
      },
      ready(this: Surface) {
        const session = sessions.get(this)

        if (session) {
          session.ready = true
          measureHost(this)

          if (!session.animating) {
            bind(this, session, engine, worklet)
          }
        }
      },
      detached(this: Surface) {
        sessions.get(this)?.driver.dispose()
        discardProfile(this)
        sessions.delete(this)
      },
    },
    ...createObservers(sessions, reset, measureHost),
  }
}

/**
 * Invalidate pending animation frames on property changes and page hide.
 * @param sessions - Render sessions indexed by mounted surface.
 * @param reset - Invalidate the current render session.
 * @param measureHost - Request a fresh viewport measurement.
 * @returns Property observers for rendering, recognition and layout changes.
 */
function createObservers(
  sessions: Sessions,
  reset: (host: Surface, visible: boolean) => void,
  measureHost: (host: Surface) => void,
) {
  return {
    observers: {
      'renderMode, disabled, gesture, axis, direction, maxAngle, minDistance, minVelocity, activationDelay, minPointers, maxPointers, axisThreshold, handoff, inertia, rebound, minX, minY, maxX, maxY, minScale, maxScale, snapX, snapY, fit, autoBounds, contentWidth, contentHeight, scaleRebound, snapAngles, snapTolerance, doubleTapScale, originX, originY, rotatable, inertiaOptions, springOptions, snapMode, gestureId, priority, waitFor, simultaneousWith, blocks'(
        this: Surface,
      ) {
        const session = sessions.get(this)

        if (
          session
          && getSettings(this).some(
            (value, index) => value !== session.settings[index],
          )
        ) {
          reset(this, this.data.visible)
          measureHost(this)
        }
      },
    },
    pageLifetimes: {
      resize(this: Surface) {
        measureHost(this)
      },
      hide(this: Surface) {
        reset(this, false)
      },
      show(this: Surface) {
        if (!this.data.visible) {
          reset(this, true)
          measureHost(this)
        }
      },
    },
  }
}
