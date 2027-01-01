import { createSession, INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame, GestureInstance, Point } from '@one-touch/core'

/**
 * Shared registry key for press identity across the manager and DOM scroll adapter.
 */
const PRESS_SYMBOL = Symbol.for('one-touch.press')

/**
 * One candidate in descending priority order.
 */
interface Candidate<TRaw> {
  /**
   * Dedicated manager owned by the caller.
   */
  readonly gesture: GestureInstance<TRaw>
  /**
   * Return false to yield, or return the signed pixels to consume before yielding the remainder.
   */
  readonly accepts?: (
    frame: GestureFrame<TRaw>,
    delta: Point,
  ) => boolean | Point
}

/**
 * Routing policies fixed when the nested session is created.
 */
interface NestedGestureOptions<TRaw> {
  /**
   * Return true to reserve the rest of the session for native scrolling.
   */
  native?: (frame: GestureFrame<TRaw>, delta: Point) => boolean
  /**
   * Recheck priorities on a direction change until native scrolling takes over.
   * @default false
   */
  reselectOnDirectionChange?: boolean
}

/**
 * Insert a translated snapshot at the boundary, keeping identifiers stable.
 * @param last - Snapshot at the start of this segment.
 * @param delta - Remaining contact movement in pixels.
 * @param used - Signed movement accepted on each axis.
 * @param end - Time of the actual move in milliseconds.
 * @returns Boundary input with an interpolated timestamp.
 */
function createBoundaryFrame<TRaw>(
  last: GestureFrame<TRaw>,
  delta: Point,
  used: Point,
  end: number,
) {
  for (const axis of ['x', 'y'] as const) {
    if (!(
      used[axis] >= Math.min(0, delta[axis])
      && used[axis] <= Math.max(0, delta[axis])
    )) {
      throw new RangeError('Consumed movement outside delta')
    }
  }

  const fraction = Math.hypot(used.x, used.y) / Math.hypot(delta.x, delta.y)
  const points = last.points.map(p => ({
    ...p,
    x: p.x + used.x,
    y: p.y + used.y,
  }))

  return {
    ...last,
    type: INPUT_TYPE.move,
    points,
    changedPoints: points,
    center: {
      x: last.center.x + used.x,
      y: last.center.y + used.y,
    },
    timeStamp: last.timeStamp + (end - last.timeStamp) * fraction,
  }
}

/**
 * Route a single binding through ordered managers. A rejected move cancels
 * the current owner and starts the next at the previous contact positions.
 * @param candidates - Highest priority first, typically child before parent.
 * @param options - Native scrolling and direction change policies.
 * @returns A bindable session. Destruction resets the supplied managers.
 * @example
 * ```typescript
 * import {createGesture} from 'one-touch'
 * import {createNestedGesture} from 'one-touch/manager'
 * const child=createGesture(), parent=createGesture()
 * const session=createNestedGesture([
 *   {gesture:child,accepts:(_,delta)=>delta.x<=0},
 *   {gesture:parent},
 * ], { native: (_, delta) => Math.abs(delta.y) > Math.abs(delta.x) })
 * session.destroy()
 * ```
 */
export function createNestedGesture<TRaw = unknown>(
  candidates: readonly Candidate<TRaw>[],
  options: NestedGestureOptions<TRaw> = {},
): GestureInstance<TRaw> {
  const chain = [...candidates]

  const router = createRouter(chain, options)
  const session = createSession<TRaw>({
    onInput(frame) {
      const last = router.previous

      router.previous = frame.isLast ? undefined : frame

      if (frame.type === INPUT_TYPE.cancel) {
        cancelOwner(chain, router.owner, frame)

        return
      }

      try {
        if (frame.isFirst || frame.type === INPUT_TYPE.move) {
          router.route(frame, last ?? frame)
        } else {
          chain[router.owner]?.gesture.feed(frame)
        }
      } catch (error) {
        router.previous = undefined
        session.reset()
        resetAll(chain, undefined, [error])
      }
    },
  })

  function reset() {
    router.previous = undefined
    session.reset()

    resetAll(chain)
  }

  return {
    ...session,
    cancel() {
      // Also clear delayed taps when a page hides between sessions.
      if (session.getState()) {
        session.cancel()
      } else {
        reset()
      }
    },
    disable() {
      const active = session.getState()

      session.disable()

      if (!active) {
        reset()
      }
    },
    reset,
    destroy() {
      session.destroy()
      reset()
    },
  }
}

/**
 * Resolve the current segment before switching owners.
 * @param candidate - Manager evaluating the remaining displacement.
 * @param frame - Actual input.
 * @param last - Previous contact or interpolated boundary.
 * @param press - Identity shared by scroll candidates across this physical press.
 * @returns True for full consumption, false for rejection or the boundary.
 */
function evaluateCandidate<TRaw>(
  candidate: Candidate<TRaw>,
  frame: GestureFrame<TRaw>,
  last: GestureFrame<TRaw>,
  press: symbol,
) {
  const delta = {
    x: frame.center.x - last.center.x,
    y: frame.center.y - last.center.y,
  }

  // Keep @one-touch/dom independent of the manager and preserve enumerable Point fields.
  Object.defineProperty(delta, PRESS_SYMBOL, {
    value: press,
  })
  const used = candidate.accepts?.(frame, delta) ?? true

  if (typeof used === 'boolean') {
    return used
  }

  if (used.x === delta.x && used.y === delta.y) {
    return true
  }

  if (used.x === 0 && used.y === 0) {
    return false
  }

  return createBoundaryFrame(last, delta, used, frame.timeStamp)
}

/**
 * Keep the current owner and stop routing if a callback replaces the session.
 * @param chain - Ordered candidates.
 * @param options - Native scrolling and direction change policies.
 * @returns Routing state shared with lifecycle callbacks.
 */
function createRouter<TRaw>(
  chain: readonly Candidate<TRaw>[],
  {
    native,
    reselectOnDirectionChange: reselect = false,
  }: NestedGestureOptions<TRaw>,
) {
  return {
    owner: 0,
    reserved: false,
    direction: 0,
    press: Symbol(),
    previous: undefined as GestureFrame<TRaw> | undefined,
    route(frame: GestureFrame<TRaw>, start: GestureFrame<TRaw>) {
      if (frame.isFirst) {
        this.owner = 0
        this.press = Symbol()
        this.direction = 0
        this.reserved = false
      }

      const initial = this.owner

      if (this.reserved) {
        return
      }

      const delta = {
        x: frame.center.x - start.center.x,
        y: frame.center.y - start.center.y,
      }
      const reserve = native?.(frame, delta)

      if (this.previous !== frame) {
        return
      }

      if (reserve === true) {
        this.reserved = true
        this.owner = chain.length

        if (!frame.isFirst) {
          chain[initial]?.gesture.cancel()
        }

        return
      }

      const next = getMovementDirection(delta, this.direction)
      const retry = reselect && next !== this.direction && this.direction !== 0

      this.direction = next
      routeDisplacement(
        chain,
        this,
        {
          frame,
          start,
        },
        retry,
      )
    },
  }
}

/**
 * Start a new owner at the split point and deliver its accepted segment.
 * @param candidate - Recipient of the movement.
 * @param segment - Actual input and the origin of the remaining movement.
 * @param router - Session identity checked after user callbacks.
 * @param result - Portion accepted by this candidate.
 */
function deliverSegment<TRaw>(
  candidate: Candidate<TRaw>,
  { frame, last }: { frame: GestureFrame<TRaw>; last: GestureFrame<TRaw> },
  router: { previous: GestureFrame<TRaw> | undefined },
  result: boolean | GestureFrame<TRaw>,
) {
  if (result === false) {
    return
  }

  if (!candidate.gesture.getState() && !frame.isFirst) {
    candidate.gesture.feed({
      ...last,
      type: INPUT_TYPE.start,
      changedPoints: last.points,
      isHandoff: true,
    })
  }

  if (router.previous === frame) {
    candidate.gesture.feed(result === true ? frame : result)
  }
}

/**
 * Forward cancellation once and reset all other candidates, including idle timers.
 * @param chain - Ordered managers.
 * @param index - Current owner or the end of the chain for native scrolling.
 * @param frame - Cancellation snapshot including the original platform event.
 */
function cancelOwner<TRaw>(
  chain: readonly Candidate<TRaw>[],
  index: number,
  frame: GestureFrame<TRaw>,
) {
  // An active manager clears its own plugins when it receives cancellation.
  const owner = chain[index]?.gesture
  const active = owner?.getState() ? owner : undefined
  const errors: unknown[] = []

  try {
    active?.feed(frame)
  } catch (error) {
    errors.push(error)
  }

  resetAll(chain, active, errors)
}

/**
 * Release every candidate even if a plugin fails during cleanup.
 * @param chain - Managers owned by the caller.
 * @param cleared - Active recipient of a cancellation frame.
 * @param errors - Earlier failures, in dispatch order.
 */
function resetAll<TRaw>(
  chain: readonly Candidate<TRaw>[],
  cleared?: GestureInstance<TRaw>,
  errors: unknown[] = [],
) {
  for (const { gesture } of chain) {
    if (gesture === cleared) {
      continue
    }

    try {
      gesture.reset()
    } catch (error) {
      errors.push(error)
    }
  }

  if (errors.length) {
    throw errors[0]
  }
}

/**
 * Pass the current displacement to successive managers until fully consumed.
 * @param chain - Ordered candidates.
 * @param router - Current owner and session identity.
 * @param segment - Input and starting positions.
 * @param retry - Test earlier candidates again before keeping the current owner.
 */
function routeDisplacement<TRaw>(
  chain: readonly Candidate<TRaw>[],
  router: {
    owner: number
    previous: GestureFrame<TRaw> | undefined
    press: symbol
  },
  { frame, start }: { frame: GestureFrame<TRaw>; start: GestureFrame<TRaw> },
  retry: boolean,
) {
  const state = router
  let last = start
  const initial = retry ? 0 : state.owner

  for (const [offset, candidate] of chain.slice(initial).entries()) {
    if (state.previous !== frame) {
      return
    }

    const result = evaluateCandidate(candidate, frame, last, router.press)

    if (
      !selectOwner(
        chain,
        state,
        {
          index: initial + offset,
          frame,
        },
        result !== false,
      )
    ) {
      continue
    }

    deliverSegment(
      candidate,
      {
        frame,
        last,
      },
      router,
      result,
    )

    if (result === true || router.previous !== frame) {
      return
    }

    state.owner++

    if (candidate.gesture.getState()) {
      candidate.gesture.cancel()
    }

    if (result !== false) {
      last = result
    }
  }
}

/**
 * Encode horizontal and vertical signs separately and ignore stationary frames.
 * @param delta - Current finger movement.
 * @param previous - Last nonzero direction.
 * @returns Signed dominant axis.
 */
function getMovementDirection(delta: Point, previous: number) {
  return (
    (Math.abs(delta.x) >= Math.abs(delta.y)
      ? Math.sign(delta.x)
      : 2 * Math.sign(delta.y)) || previous
  )
}

/**
 * Keep an active parent until a higher priority candidate accepts the reversal.
 * @param chain - Ordered managers.
 * @param router - Current route.
 * @param attempt - Candidate index and current session identity.
 * @param accepted - Whether the candidate will consume movement.
 * @returns Whether delivery can proceed after cancellation callbacks.
 */
function selectOwner<TRaw>(
  chain: readonly Candidate<TRaw>[],
  router: { owner: number; previous: GestureFrame<TRaw> | undefined },
  { index, frame }: { index: number; frame: GestureFrame<TRaw> },
  accepted: boolean,
) {
  const state = router

  if (state.previous !== frame) {
    return false
  }

  if (index < state.owner) {
    if (!accepted) {
      return false
    }

    const old = chain[state.owner]

    state.owner = index
    old?.gesture.cancel()
  }

  return state.previous === frame
}
