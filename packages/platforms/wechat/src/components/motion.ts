import { DECISION_TYPE, TOUCH_EVENT } from '../constants.ts'
import { createController } from '../motion/controller.ts'
import {
  measureInput,
  profileMethods,
  recordBridge,
  updateSurface,
} from '../motion/profile.ts'
import { createLifecycle } from '../motion/session.ts'
import type { Session, Sessions } from '../motion/session.ts'
import { createSurfaceOptions, getGesture } from '../options.ts'
import { createReplay } from '../replay/replay.ts'
import type {
  Decision,
  Engine,
  Handoff,
  Surface,
  Swipe,
  Touch,
  View,
  Worklet,
} from '../types.ts'

/**
 * Allocate independent render state for each mounted native component.
 * @param dragOnly - Use the draggable event names and property schema.
 * @param engine - Shared WXS gesture and release calculations.
 * @param worklet - Optional Skyline APIs supplied by the host.
 * @returns Native component definition with per-instance motion controls.
 */
export function createMotionComponent(
  dragOnly: boolean,
  engine: Engine,
  worklet?: Partial<Worklet>,
) {
  const sessions: Sessions = new WeakMap()
  const methods = createCallbacks(sessions)
  const { reset, refreshBounds, ...lifecycle } = createLifecycle(
    sessions,
    engine,
    worklet,
  )

  return {
    relations: {
      './gesture-group': {
        type: 'ancestor',
      },
    },
    ...createSurfaceOptions(dragOnly),
    ...lifecycle,
    methods: {
      ...profileMethods,
      refreshBounds,
      ...methods,
      ...createController(sessions, reset, engine),
      ...createReplay(engine),
      renderGroup: createGroupRenderer(sessions, methods),
      handleTouch: createTouchHandler(sessions, methods, engine),
    },
  }
}

/**
 * A rejected group member must stop its active render state.
 * @param result - Recognition result for the current input.
 * @returns Whether arbitration declined activation or the motion was cancelled.
 */
function isFailed(result: NonNullable<ReturnType<Engine['advance']>>) {
  return (
    ('decision' in result && result.decision.type !== DECISION_TYPE.activate)
    || ('view' in result && result.cancelled)
  )
}

/**
 * Render only accepted group frames for the current attachment.
 * @param sessions - Render sessions indexed by mounted surface.
 * @param methods - Callbacks shared by the JS and native renderers.
 * @returns A renderer for results accepted by the parent group.
 */
function createGroupRenderer(
  sessions: Sessions,
  methods: ReturnType<typeof createCallbacks>,
) {
  return function renderGroup(
    this: Surface,
    event: Touch,
    result: ReturnType<Engine['advance']>,
  ) {
    const session = sessions.get(this)

    if (!session || !accepts(sessions, this, this.data.revision)) {
      return
    }

    if (event.type === TOUCH_EVENT.start) {
      session.driver.stop()
      session.animating = false
    }

    session.state.active =
      !!result
      && !!event.touches.length
      && event.type !== TOUCH_EVENT.cancel
      && !isFailed(result)

    if (result && 'view' in result) {
      session.state.view = result.view
    }

    applyJsResult(this, sessions, result, methods)
  }
}

/**
 * Resolve the mounted parent before processing a touch locally.
 * @param host - Mounted surface that owns the motion state.
 * @returns The related gesture group, or undefined for a standalone surface.
 */
function getGroup(host: Surface) {
  return (host.data.gestureId ?? '') !== ''
    ? host.getRelationNodes?.('./gesture-group')[0]
    : undefined
}

/**
 * Route group contacts before invoking the local recognizer.
 * @param sessions - Render sessions indexed by mounted surface.
 * @param methods - Callbacks shared by the JS and native renderers.
 * @param engine - Motion engine shared by live input and replay.
 * @returns A handler that forwards grouped input or advances the local session.
 */
function createTouchHandler(
  sessions: Sessions,
  methods: ReturnType<typeof createCallbacks>,
  engine: Engine,
) {
  return function handleTouch(this: Surface, event: Touch) {
    const session = sessions.get(this)
    const id = event.currentTarget?.dataset?.revision ?? this.data.revision

    if (!session || !this.data.useJs || !accepts(sessions, this, id)) {
      return
    }

    const group = getGroup(this)

    if (group) {
      group.routeTouch(this, event)

      return
    }

    const data = getMotionData(this)

    if (event.type === TOUCH_EVENT.start) {
      session.animating = false
      const current = session.driver.stop()

      if (current) {
        session.state.view = current
        Object.assign(data, current)
      }
    }

    const result = measureInput(this, () =>
      engine.advance(session.state, event, data, getGesture(this)),
    )

    applyJsResult(this, sessions, result, methods)
  }
}

/**
 * Merge committed coordinates into the engine options for live and replayed frames.
 * @param host - Mounted component owning the committed view.
 * @returns Surface settings overlaid with the committed view.
 */
function getMotionData(host: Surface) {
  return {
    ...host.data,
    ...host.data.view,
  }
}

/**
 * Dispatch the recognition decision for the current revision only.
 * @param sessions - Active component sessions.
 * @returns A callback that forwards current recognition decisions.
 */
function createDecisionHandler(sessions: Sessions) {
  return function reportDecision(
    this: Surface,
    result: { id: number; decision: Decision },
  ) {
    if (accepts(sessions, this, result.id)) {
      this.triggerEvent(result.decision.type, {
        reason: result.decision.reason,
      })
    }
  }
}

/**
 * Discard callbacks from hidden nodes or obsolete component revisions.
 * @param sessions - Render sessions indexed by mounted surface.
 * @param host - Mounted surface that owns the motion state.
 * @param id - Revision captured when the callback was queued.
 * @returns Whether the surface is mounted, visible, enabled and on the same revision.
 */
function accepts(sessions: Sessions, host: Surface, id: number) {
  recordBridge(host)
  const { visible, disabled, revision } = host.data

  return (
    sessions.has(host)
    && visible
    && host.data.paused !== true
    && disabled !== true
    && id === revision
  )
}

/**
 * Emit the lifted position immediately, independently of any subsequent motion.
 * @param host - Mounted surface that owns the motion state.
 * @param view - Transform at release before any settling animation.
 * @param cancelled - Whether the motion was interrupted.
 */
function emitEnd(host: Surface, view: View, cancelled: boolean) {
  host.triggerEvent(host.data.dragOnly ? 'dragend' : `${getGesture(host)}end`, {
    ...view,
    cancelled,
  })
}

/**
 * Dispatch unthrottled displacement only for the current component revision.
 * @param sessions - Render sessions indexed by mounted surface.
 * @returns A callback that reports residual displacement to the host.
 */
function createHandoffHandler(sessions: Sessions) {
  return function forwardHandoff(
    this: Surface,
    result: { id: number; handoff: Handoff },
  ) {
    if (accepts(sessions, this, result.id)) {
      this.triggerEvent('handoff', {
        ...result.handoff,
      })
    }
  }
}

/**
 * Forward a swipe only while its source revision remains mounted.
 * @param sessions - Active motion component sessions.
 * @returns A callback that delivers current swipe results.
 */
function createSwipeHandler(sessions: Sessions) {
  return function commitSwipe(
    this: Surface,
    result: { id: number; swipe: Swipe },
  ) {
    if (accepts(sessions, this, result.id)) {
      this.triggerEvent('swipe', result.swipe)
    }
  }
}

/**
 * Native callbacks shared by owner.callMethod and the JS renderer.
 * @param sessions - Render sessions indexed by mounted surface.
 * @returns Native methods for recognition, handoff and motion updates.
 */
function createCallbacks(sessions: Sessions) {
  return {
    reportDecision: createDecisionHandler(sessions),
    commitTransform(
      this: Surface,
      result: View & { id: number; cancelled: boolean },
    ) {
      const { id, cancelled, ...view } = result

      if (!accepts(sessions, this, id)) {
        return
      }

      const session = sessions.get(this)

      session?.driver.stop()

      if (session?.skyline === true) {
        session.driver.draw(view)
      }

      updateSurface(this, {
        view,
        preview: null,
      })
      emitEnd(this, view, cancelled)
    },
    releaseTransform(this: Surface, result: { id: number; view: View }) {
      if (accepts(sessions, this, result.id)) {
        emitEnd(this, result.view, false)
      }
    },
    settleTransform(this: Surface, result: { id: number; view: View }) {
      if (!accepts(sessions, this, result.id)) {
        return
      }

      const session = sessions.get(this)

      if (session) {
        session.animating = false
        delete session.flight
        session.state.view = result.view
      }

      updateSurface(this, {
        view: result.view,
        preview: null,
      })
      this.triggerEvent('settle', result.view)
    },
    previewTransform(
      this: Surface,
      result: View & { id: number; cancelled: boolean },
    ) {
      const { id, ...detail } = result

      if (this.data.emitMove === true && accepts(sessions, this, id)) {
        this.triggerEvent(
          this.data.dragOnly ? 'drag' : getGesture(this),
          detail,
        )
      }
    },
    forwardHandoff: createHandoffHandler(sessions),
    commitSwipe: createSwipeHandler(sessions),
  }
}

/**
 * Delegate release frames to the selected driver. Starting the driver before the
 * end event lets a synchronous listener safely disable or detach the component.
 * @param host - Mounted surface that owns the motion state.
 * @param sessions - Render sessions indexed by mounted surface.
 * @param result - Recognition result for the current input.
 * @param methods - Callbacks shared by the JS and native renderers.
 */
function applyJsResult(
  host: Surface,
  sessions: Sessions,
  result: ReturnType<Engine['advance']>,
  methods: ReturnType<typeof createCallbacks>,
) {
  const id = host.data.revision
  const session = sessions.get(host)

  if (!result || !session) {
    return
  }

  const decision = 'decision' in result ? result.decision : undefined

  if (decision) {
    methods.reportDecision.call(host, {
      id,
      decision,
    })

    // Decision listeners may synchronously detach or replace the component.
    if (sessions.get(host) !== session) {
      return
    }
  }

  if ('swipe' in result) {
    methods.commitSwipe.call(host, {
      id,
      swipe: result.swipe,
    })

    return
  }

  if (result.handoff) {
    methods.forwardHandoff.call(host, {
      id,
      handoff: result.handoff,
    })

    if (sessions.get(host) !== session) {
      return
    }
  }

  if ('view' in result) {
    applyView(host, session, result, methods)
  }
}

/**
 * Render or commit a motion frame after synchronous listeners have run.
 * @param host - Mounted surface receiving the frame.
 * @param session - Session that produced the frame.
 * @param result - Motion output with a view to render.
 * @param methods - Shared native callbacks.
 */
function applyView(
  host: Surface,
  session: Session,
  result: Extract<ReturnType<Engine['advance']>, { view: View }>,
  methods: ReturnType<typeof createCallbacks>,
) {
  const id = host.data.revision
  const detail = {
    id,
    cancelled: result.cancelled,
    ...result.view,
  }

  if (result.plan) {
    const { state } = session

    Object.assign(session, {
      animating: true,
    })
    session.driver.stop()
    session.driver.play(result.plan, view => {
      state.view = view
      methods.settleTransform.call(host, {
        id,
        view,
      })
    })
    methods.releaseTransform.call(host, {
      id,
      view: result.view,
    })

    return
  }

  if (result.done) {
    methods.commitTransform.call(host, detail)

    return
  }

  session.driver.draw(result.view)

  if (result.move) {
    methods.previewTransform.call(host, detail)
  }
}
