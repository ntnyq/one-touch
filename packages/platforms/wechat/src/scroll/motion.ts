import { createDecay, createSpring } from '@one-touch/physics'
import { HANDOFF_PHASE, HANDOFF_REASON, HANDOFF_MODE } from '../constants.ts'
import type { Handoff } from '../types.ts'
import { distributeScroll } from './scroll.ts'
import type { ScrollHost as Host, ScrollSession as Session } from './types.ts'

/**
 * Bound the queue of scroll positions awaiting native scroll events.
 */
const MAX_PENDING_POSITIONS = 64

/**
 * Delay in milliseconds between animation ticks, targeting roughly 60 frames per second.
 */
const FRAME_INTERVAL_MS = 16

/**
 * Apply the desired position before dispatch, so listeners can safely interrupt.
 * @param host - Coordinator that owns the scroll layers.
 * @param session - Layer positions, contact state and active animation.
 */
export function publish(host: Host, session: Session) {
  const positions = session.positions
  const position = positions[positions.length - 1] ?? 0
  const layers = positions.slice(0, -1)
  const offset = layers.reduce((total, value) => total + value, 0)

  if (position !== host.data.position) {
    session.pending.push(position)

    if (session.pending.length > MAX_PENDING_POSITIONS) {
      session.pending.shift()
    }
  }

  host.setData({
    offset,
    position,
  })
  host.triggerEvent('change', {
    layers,
    position,
    offset,
  })
}

/**
 * Preserve the clock and velocity when a parent takes over deceleration.
 * @param motion - Displacement and optional momentum from the previous layer.
 * @returns Velocity, phase and millisecond timestamp for the receiving layer.
 */
function getMomentum(
  motion: Pick<Handoff, 'velocity' | 'phase' | 'timeStamp'>,
) {
  return {
    velocity: motion.velocity ?? 0,
    phase: motion.phase ?? HANDOFF_PHASE.drag,
    timeStamp: motion.timeStamp ?? Date.now(),
  }
}

/**
 * Keep the residual in finger coordinates for the next coordinator.
 * @param host - Coordinator that owns the scroll layers.
 * @param session - Layer positions, contact state and active animation.
 * @param motion - Displacement and optional momentum from the previous layer.
 * @returns Unconsumed finger displacement in pixels, or zero for an invalid delta.
 */
export function consume(
  host: Host,
  session: Session,
  motion: Omit<Handoff, 'axis' | 'reason'> & { axis: string },
) {
  const { axis, delta } = motion

  if (!Number.isFinite(delta) || !delta) {
    return 0
  }

  const generation = session.lifecycle.generation
  const same = host.data.axis === axis
  const rest = same
    ? distributeScroll(session, delta, host.data.strategy)
    : delta

  if (rest !== delta) {
    publish(host, session)
  }

  if (
    rest !== 0
    && host.data.handoffMode !== HANDOFF_MODE.none
    && generation === session.lifecycle.generation
  ) {
    host.triggerEvent('handoff', {
      ...(host.data.handoffMode === HANDOFF_MODE.momentum
        ? getMomentum(motion)
        : {}),
      axis,
      delta: rest,
      reason: same ? HANDOFF_REASON.edge : HANDOFF_REASON.direction,
    })
  }

  return rest
}

/**
 * Abort contact and decay on interruption, remeasurement or disposal.
 * @param session - Session to stop, if the coordinator is still mounted.
 */
export function stop(session?: Session) {
  if (session) {
    const { lifecycle } = session

    if (lifecycle.timer !== undefined) {
      clearTimeout(lifecycle.timer)
    }

    lifecycle.generation = (lifecycle.generation ?? 0) + 1
    delete lifecycle.timer
    delete lifecycle.touch
  }
}

/**
 * Snap partial outer layers independently of the native list offset.
 * A new contact or layout change invalidates the shared animation timer.
 * @param host - Coordinator that owns the scroll layers.
 * @param session - Layer positions, contact state and active animation.
 */
function settleLayers(host: Host, session: Session) {
  const { lifecycle, positions, limits } = session

  if (host.data.snap !== true) {
    return
  }

  const springs = positions.slice(0, -1).map((value, index) => {
    const limit = limits[index] ?? 0

    if (value === 0 || value === limit) {
      return undefined
    }

    return createSpring(value, value < limit / 2 ? 0 : limit)
  })

  if (!springs.some(Boolean)) {
    return
  }

  const start = Date.now()

  function tick() {
    const elapsed = Math.max(0, Date.now() - start)
    let done = true

    for (const [index, spring] of springs.entries()) {
      if (spring) {
        const sample = spring(elapsed)

        positions[index] = sample.value

        if (!sample.isDone) {
          done = false
        }
      }
    }

    if (done) {
      delete lifecycle.timer
    } else {
      lifecycle.timer = setTimeout(tick, FRAME_INTERVAL_MS)
    }

    publish(host, session)
  }

  lifecycle.timer = setTimeout(tick, FRAME_INTERVAL_MS)
}

/**
 * Distribute each incremental decay sample across layer boundaries.
 * @param host - Coordinator that owns the scroll layers.
 * @param session - Layer positions, contact state and active animation.
 * @param velocity - Signed finger velocity in pixels per millisecond.
 */
function coast(host: Host, session: Session, velocity: number) {
  const { lifecycle } = session
  const retention = host.data.inertiaOptions?.deceleration
  const sample = createDecay(
    0,
    velocity,
    retention !== undefined && retention > 0 && retention < 1
      ? {
          friction: -Math.log(retention),
        }
      : {},
  )
  const generation = lifecycle.generation
  const start = Date.now()
  let previous = 0

  function tick() {
    const {
      value,
      isDone,
      velocity: speed,
    } = sample(Math.max(0, Date.now() - start))
    const rest = consume(host, session, {
      axis: host.data.axis,
      delta: value - previous,
      phase: HANDOFF_PHASE.inertia,
      velocity: speed,
      timeStamp: Date.now(),
    })

    previous = value

    if (lifecycle.timer === undefined || generation !== lifecycle.generation) {
      return
    }

    if (rest || isDone) {
      delete lifecycle.timer
      settleLayers(host, session)

      return
    }

    lifecycle.timer = setTimeout(tick, FRAME_INTERVAL_MS)
  }

  lifecycle.timer = setTimeout(tick, FRAME_INTERVAL_MS)
}

/**
 * Release contact ownership before starting optional inertia on the scroll axis.
 * @param host - Coordinator that owns the scroll layers.
 * @param session - Layer positions, contact state and active animation.
 * @param axis - Axis selected for the releasing contact.
 * @param velocity - Signed finger velocity in pixels per millisecond.
 */
export function finishScroll(
  host: Host,
  session: Session,
  axis: string,
  velocity: number,
) {
  const { lifecycle } = session

  delete lifecycle.touch

  if (host.data.inertia && velocity && axis === host.data.axis) {
    coast(host, session, velocity)
  } else if (axis === host.data.axis) {
    settleLayers(host, session)
  }
}
