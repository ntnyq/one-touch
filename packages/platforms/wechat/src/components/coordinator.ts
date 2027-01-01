import {
  HANDOFF_PHASE,
  SCROLL_AXIS,
  HANDOFF_MODE,
  VELOCITY_DEFAULTS,
  SCROLL_DEFAULTS,
  SCROLL_STRATEGY,
} from '../constants.ts'
import { consume, finishScroll, publish, stop } from '../scroll/motion.ts'
import { resizeScroll } from '../scroll/scroll.ts'
import type {
  ScrollHost as Host,
  ScrollSession as Session,
} from '../scroll/types.ts'
import type { Handoff, Touch } from '../types.ts'

/**
 * Allow subpixel rounding when matching native scroll events to pending positions.
 */
const POSITION_TOLERANCE_PX = 0.5

/**
 * Resolve the dominant axis once the activation threshold in pixels is met.
 * @param dx - Horizontal finger displacement in pixels.
 * @param dy - Vertical finger displacement in pixels.
 * @param threshold - Minimum displacement on either axis in pixels.
 * @returns The dominant axis, preferring x on ties, or undefined below threshold.
 */
function getScrollDirection(dx: number, dy: number, threshold: number) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) {
    return undefined
  }

  return Math.abs(dx) >= Math.abs(dy) ? SCROLL_AXIS.x : SCROLL_AXIS.y
}

/**
 * Keep explicit zero limits while ignoring invalid native values.
 * @param value - Optional native limit.
 * @param fallback - Limit to use for missing or invalid input.
 * @returns The finite nonnegative value or the fallback.
 */
function readLimit(value: number | undefined, fallback: number) {
  return value !== undefined && Number.isFinite(value) && value >= 0
    ? value
    : fallback
}

/**
 * Preserve speed on a stationary lift within the configured sampling window.
 * @param host - Scroll coordinator receiving the input or layout change.
 * @param touch - Previous timestamp and velocity.
 * @param sample - Signed distance in pixels and event time in milliseconds.
 * @param end - Whether this frame lifts the finger.
 * @returns Clamped pixels per millisecond, or zero outside the sampling window.
 */
function getReleaseVelocity(
  host: Host,
  touch: NonNullable<Session['lifecycle']['touch']>,
  sample: { distance: number; timeStamp: number },
  end: boolean,
) {
  const elapsed = sample.timeStamp - touch.time
  const { distance } = sample
  const options = host.data.inertiaOptions
  const maxVelocity = readLimit(
    options?.maxVelocity,
    VELOCITY_DEFAULTS.maxVelocity,
  )
  const velocityWindow = readLimit(
    options?.velocityWindow,
    VELOCITY_DEFAULTS.velocityWindow,
  )

  if (elapsed > velocityWindow || elapsed < 0) {
    return 0
  }

  return elapsed > 0 && (!end || distance !== 0)
    ? Math.max(-maxVelocity, Math.min(maxVelocity, distance / elapsed))
    : touch.velocity
}

/**
 * Project displacement onto the locked axis or the configured scroll axis.
 * @param host - Scroll coordinator receiving the input or layout change.
 * @param direction - Dominant axis locked at activation.
 * @param dx - Horizontal finger displacement in pixels.
 * @param dy - Vertical finger displacement in pixels.
 * @returns Selected axis and signed displacement in pixels.
 */
function projectScroll(host: Host, direction: string, dx: number, dy: number) {
  const axis =
    host.data.strategy === SCROLL_STRATEGY.direction
      ? direction
      : host.data.axis

  return {
    axis,
    distance: axis === SCROLL_AXIS.x ? dx : dy,
  }
}

/**
 * Match a single active or released contact to the original finger.
 * @param event - Native touch frame.
 * @param id - Identifier captured at touch start.
 * @param end - Whether this frame lifts the finger.
 * @returns The matching point, or undefined for a missing or ambiguous contact.
 */
function getScrollPoint(event: Touch, id: number | undefined, end: boolean) {
  const point = end ? event.changedTouches[0] : event.touches[0]

  return event.touches.length <= 1 && point?.identifier === id
    ? point
    : undefined
}

/**
 * Lock once per finger. Include the last changed contact and reject stale speed.
 * @param host - Scroll coordinator receiving the input or layout change.
 * @param session - Scroll positions and active contact state.
 * @param event - Native touch frame.
 * @param end - Whether this frame lifts the finger.
 */
function advance(host: Host, session: Session, event: Touch, end: boolean) {
  const { lifecycle } = session
  const touch = lifecycle.touch

  if (!touch) {
    stop(session)

    return
  }

  const point = getScrollPoint(event, touch.id, end)

  if (!point) {
    stop(session)

    return
  }

  const dx = point.clientX - touch.x
  const dy = point.clientY - touch.y

  const direction =
    touch.axis ?? getScrollDirection(dx, dy, host.data.axisThreshold)

  if (!direction) {
    if (end) {
      stop(session)
    }

    return
  }

  touch.axis = direction

  const { axis, distance } = projectScroll(host, direction, dx, dy)
  const velocity = getReleaseVelocity(
    host,
    touch,
    {
      distance,
      timeStamp: event.timeStamp,
    },
    end,
  )
  const rest = consume(host, session, {
    axis,
    delta: distance,
    phase: HANDOFF_PHASE.drag,
    velocity,
    timeStamp: event.timeStamp,
  })

  if (lifecycle.touch !== touch) {
    return
  }

  touch.velocity =
    rest === 0 || host.data.handoffMode === HANDOFF_MODE.momentum ? velocity : 0

  touch.x = point.clientX
  touch.y = point.clientY
  touch.time = event.timeStamp

  if (end) {
    finishScroll(host, session, axis, touch.velocity)
  }
}

/**
 * Measure after mounting and after slot or viewport dimensions change.
 * @param host - Scroll coordinator receiving the input or layout change.
 * @param session - Scroll positions and active contact state.
 */
function measure(host: Host, session: Session) {
  const { lifecycle } = session
  const query = host.createSelectorQuery()
  const revision = ++lifecycle.revision

  stop(session)

  query.select('.ot-viewport').boundingClientRect()
  query.select('.ot-content').boundingClientRect()
  query.exec(([viewport, content]) => {
    if (!viewport || !content || lifecycle.revision !== revision) {
      return
    }

    const key = host.data.axis === SCROLL_AXIS.x ? 'width' : 'height'

    stop(session)
    resizeScroll(session, host.data.extents, content[key] - viewport[key])
    publish(host, session)
  })
}

/**
 * Do not restart a drag when a parent writes an equivalent array of extents.
 * @param host - Scroll coordinator receiving the input or layout change.
 * @returns A comparison key for scroll settings that require a reset.
 */
function settings({ data }: Host) {
  return JSON.stringify([
    data.axis,
    data.size,
    data.strategy,
    data.extents,
    data.inertia,
    data.axisThreshold,
    data.snap,
    data.handoffMode,
    data.inertiaOptions,
  ])
}

/**
 * Bind one native list and any number of outer collapse distances to a session.
 * @returns Native component definition with scroll handlers and lifecycle hooks.
 */
export function createCoordinator() {
  const sessions = new WeakMap<Host, Session>()

  function detach(this: Host) {
    const session = sessions.get(this)

    if (session) {
      session.lifecycle.revision++
      stop(session)
      sessions.delete(this)
    }
  }

  function ready(this: Host) {
    detach.call(this)
    const session: Session = {
      lifecycle: {
        revision: 0,
        hidden: false,
        settings: settings(this),
      },
      positions: [],
      limits: [],
      pending: [],
    }

    sessions.set(this, session)
    measure(this, session)
  }

  function refresh(this: Host) {
    const session = sessions.get(this)

    if (session && !session.lifecycle.hidden) {
      session.lifecycle.settings = settings(this)
      measure(this, session)
    }
  }

  return {
    properties: createScrollProperties(),
    data: {
      position: 0,
      offset: 0,
    },
    lifetimes: {
      ready,
      detached: detach,
    },
    observers: {
      'axis, size, strategy, extents, inertia, axisThreshold, snap, handoffMode, inertiaOptions'(
        this: Host,
      ) {
        const session = sessions.get(this)

        if (session && session.lifecycle.settings !== settings(this)) {
          refresh.call(this)
        }
      },
    },
    pageLifetimes: createPageLifetimes(sessions, refresh),
    methods: {
      refresh,
      ...createScrollMethods(sessions),
    },
  }
}

/**
 * Separate native scroll notifications from acknowledgements of our own writes.
 * @param sessions - Scroll sessions indexed by coordinator.
 * @returns Touch, measurement and scroll synchronization methods.
 */
function createScrollMethods(sessions: WeakMap<Host, Session>) {
  return {
    start(this: Host, event: Touch) {
      const session = sessions.get(this)
      const point = event.touches[0]

      stop(session)

      if (
        session
        && !session.lifecycle.hidden
        && point
        && event.touches.length === 1
      ) {
        session.lifecycle.touch = {
          id: point.identifier,
          x: point.clientX,
          y: point.clientY,
          time: event.timeStamp,
          velocity: 0,
        }
      }
    },
    move(this: Host, event: Touch) {
      const session = sessions.get(this)

      if (session) {
        advance(this, session, event, false)
      }
    },
    end(this: Host, event: Touch) {
      const session = sessions.get(this)

      if (session) {
        advance(this, session, event, true)
      }
    },
    interrupt(this: Host) {
      stop(sessions.get(this))
    },
    consume(this: Host, detail: Handoff) {
      const session = sessions.get(this)

      if (!session || session.lifecycle.hidden) {
        return detail.delta
      }

      stop(session)

      const generation = session.lifecycle.generation
      const rest = consume(this, session, detail)

      if (
        !rest
        && detail.delta
        && detail.phase === HANDOFF_PHASE.inertia
        && detail.velocity !== undefined
        && detail.velocity !== 0
        && Number.isFinite(detail.velocity)
        && generation === session.lifecycle.generation
      ) {
        finishScroll(this, session, detail.axis, detail.velocity)
      }

      return rest
    },
    syncScroll: createScrollListener(sessions),
  }
}

/**
 * Each component receives its own native property descriptors.
 * @returns Native property descriptors with scroll defaults.
 */
function createScrollProperties() {
  return {
    strategy: {
      type: String,
      value: SCROLL_DEFAULTS.strategy,
    },
    axis: {
      type: String,
      value: SCROLL_DEFAULTS.axis,
    },
    size: {
      type: Number,
      value: SCROLL_DEFAULTS.size,
    },
    axisThreshold: {
      type: Number,
      value: SCROLL_DEFAULTS.threshold,
    },
    extents: Array,
    inertia: Boolean,
    handoffMode: {
      type: String,
      value: HANDOFF_MODE.distance,
    },
    inertiaOptions: Object,
    snap: Boolean,
  }
}

/**
 * Ignore acknowledgements of our own scroll writes, including delayed frames.
 * @param sessions - Scroll sessions indexed by coordinator.
 * @returns A listener that reconciles external scroll offsets with the current session.
 */
function createScrollListener(sessions: WeakMap<Host, Session>) {
  return function syncScroll(
    this: Host,
    event: { detail: { scrollTop: number; scrollLeft: number } },
  ) {
    const session = sessions.get(this)

    if (!session || session.lifecycle.hidden) {
      return
    }

    const value =
      this.data.axis === SCROLL_AXIS.x
        ? event.detail.scrollLeft
        : event.detail.scrollTop
    const index = session.pending.findIndex(
      target => Math.abs(target - value) < POSITION_TOLERANCE_PX,
    )

    if (index >= 0) {
      session.pending.splice(0, index + 1)

      return
    }

    const last = session.limits.length - 1

    if (
      last < 0
      || !Number.isFinite(value)
      || session.lifecycle.touch
      || session.lifecycle.timer !== undefined
    ) {
      return
    }

    session.pending.length = 0
    session.positions[last] = Math.max(
      0,
      Math.min(session.limits[last] ?? 0, value),
    )
    this.data.position = session.positions[last]
  }
}

/**
 * Invalidate outstanding layout queries on hide and remeasure once on resume.
 * @param sessions - Mounted coordinators.
 * @param refresh - Request a fresh viewport measurement.
 * @returns Page hooks for suspension and layout refresh.
 */
function createPageLifetimes(
  sessions: WeakMap<Host, Session>,
  refresh: (this: Host) => void,
) {
  return {
    hide(this: Host) {
      const session = sessions.get(this)

      if (session) {
        session.lifecycle.hidden = true
        session.lifecycle.revision++
      }

      stop(session)
    },
    show(this: Host) {
      const session = sessions.get(this)

      if (session?.lifecycle.hidden === true) {
        session.lifecycle.hidden = false
        refresh.call(this)
      }
    },
  }
}
