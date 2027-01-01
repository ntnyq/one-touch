import { INPUT_TYPE } from '@one-touch/core'
import type { GestureInput, InputType, TouchPoint } from '@one-touch/core'
import { computeDeadline } from './clock.ts'
import { DRAG_DEFAULTS, TAP_DEFAULTS } from './constants.ts'
import { createInput } from './input.ts'
import type {
  DriverPoint,
  TapOptions,
  DragOptions,
  SyncDriver,
  TestClock,
} from './types.ts'

/**
 * Validate all transitions before committing a batch to the active contacts.
 * @param active - Contacts indexed by identifier and updated in place.
 * @param type - Input phase for the entire batch.
 * @param points - Contact changes to validate before updating the active set.
 * @returns Changed contacts for the outgoing frame, including lifted contacts.
 */
function updateActiveContacts(
  active: Map<number, TouchPoint>,
  type: InputType,
  points: readonly DriverPoint[],
) {
  if (!points.length) {
    throw new RangeError('Empty contact list')
  }

  const ids = new Set<number>()
  const isRelease = type === INPUT_TYPE.end || type === INPUT_TYPE.cancel
  // Validate the entire batch before committing any contact changes.
  const changedPoints = points.map(
    ({
      id = TAP_DEFAULTS.id,
      x = TAP_DEFAULTS.x,
      y = TAP_DEFAULTS.y,
      pressure,
    }) => {
      const previous = active.get(id)

      if (ids.has(id) || (type === INPUT_TYPE.start) === active.has(id)) {
        throw new RangeError(`Invalid contact transition for ${id}`)
      }

      ids.add(id)

      if (previous && isRelease) {
        return previous
      }

      return pressure === undefined
        ? {
            id,
            x,
            y,
          }
        : {
            id,
            x,
            y,
            pressure,
          }
    },
  )

  for (const point of changedPoints) {
    if (isRelease) {
      active.delete(point.id)
    } else {
      active.set(point.id, point)
    }
  }

  return changedPoints
}

/**
 * Convert incremental operations into full snapshots for each platform.
 * @param send - Deliver a normalized input frame to the target.
 * @param clock - Logical clock used for frame timestamps.
 * @param advance - Advance logical time in milliseconds and run due tasks.
 * @returns Contact operations and a snapshot reader for the active points.
 */
function createContacts(
  send: (input: GestureInput) => void,
  clock: TestClock,
  advance: (ms: number) => void,
) {
  const active = new Map<number, TouchPoint>()

  function copyPoints(): readonly TouchPoint[] {
    return Array.from(active.values(), point => ({
      ...point,
    }))
  }

  /**
   * Update active contacts and dispatch the resulting input frame.
   */
  function dispatchFrame(type: InputType, points: readonly DriverPoint[]) {
    advance(0)
    const changedPoints = updateActiveContacts(active, type, points)

    send(
      createInput(type, {
        points: [...active.values()],
        changedPoints,
        timeStamp: clock.getTime(),
      }),
    )
  }

  function press(point: DriverPoint | readonly DriverPoint[] = {}) {
    dispatchFrame(INPUT_TYPE.start, Array.isArray(point) ? point : [point])
  }

  function move(point: DriverPoint | readonly DriverPoint[]) {
    dispatchFrame(INPUT_TYPE.move, Array.isArray(point) ? point : [point])
  }

  function release(id: number | readonly number[] = TAP_DEFAULTS.id) {
    const ids = typeof id === 'number' ? [id] : id

    dispatchFrame(
      INPUT_TYPE.end,
      ids.map(value => ({
        id: value,
      })),
    )
  }

  function cancel() {
    advance(0)

    if (active.size) {
      dispatchFrame(INPUT_TYPE.cancel, [...active.values()])
    }
  }

  return {
    press,
    move,
    release,
    cancel,
    active,
    copyPoints,
  }
}

/**
 * Compose single-contact gestures using the same public transitions.
 * @param contacts - Low-level press, movement and release operations.
 * @param clock - Logical clock used for frame timestamps.
 * @param advance - Advance logical time in milliseconds and run due tasks.
 * @returns Tap and drag helpers that advance the supplied clock.
 */
function createGestures(
  { press, move, release }: ReturnType<typeof createContacts>,
  clock: TestClock,
  advance: (ms: number) => void,
) {
  function tap({
    duration = TAP_DEFAULTS.duration,
    ...point
  }: TapOptions = {}) {
    advance(0)
    computeDeadline(clock, duration)
    press(point)
    advance(duration)
    release(point.id)
  }

  function drag({
    from,
    to,
    id = TAP_DEFAULTS.id,
    duration = DRAG_DEFAULTS.duration,
    steps = DRAG_DEFAULTS.steps,
  }: DragOptions) {
    advance(0)

    if (!Number.isSafeInteger(steps) || steps < 1) {
      throw new RangeError('Invalid drag steps')
    }

    const start = clock.getTime()
    const end = computeDeadline(clock, duration)

    press({
      ...from,
      id,
    })

    for (let i = 1; i <= steps; i++) {
      const ratio = i / steps

      advance((i === steps ? end : start + duration * ratio) - clock.getTime())
      move(
        i === steps
          ? {
              ...to,
              id,
            }
          : {
              id,
              x: from.x + (to.x - from.x) * ratio,
              y: from.y + (to.y - from.y) * ratio,
            },
      )
    }

    release(id)
  }

  return {
    tap,
    drag,
  }
}

/**
 * Maintain physical contacts independently of recognizer state and coordinate mapping.
 * @param send - Deliver one complete frame to the selected input source.
 * @param clock - Time source shared with the receiving manager.
 * @param owner - Optional session owned exclusively by the direct driver.
 * @returns Synchronous driver controls and snapshots of active contacts.
 */
export function createActions(
  send: (input: GestureInput) => void,
  clock: TestClock,
  owner?: { reset(): void; destroy(): void },
): SyncDriver {
  let isDestroyed = false

  /**
   * Reject input after the driver has been destroyed.
   */
  function assertDriverActive() {
    if (isDestroyed) {
      throw new Error('Driver destroyed')
    }
  }

  function advance(ms: number) {
    assertDriverActive()
    clock.advance(ms)
    assertDriverActive()
  }

  const contacts = createContacts(send, clock, advance)
  const { cancel, active, press, move, release } = contacts

  function reset() {
    assertDriverActive()

    if (owner) {
      active.clear()
      owner.reset()
    } else {
      cancel()
    }
  }

  function destroy() {
    if (isDestroyed) {
      return
    }

    try {
      if (owner) {
        owner.destroy()
      } else {
        cancel()
      }
    } finally {
      isDestroyed = true
      active.clear()

      if (owner) {
        clock.clear()
      }
    }
  }

  return {
    clock,
    get points() {
      return contacts.copyPoints()
    },
    press,
    move,
    release,
    cancel,
    advance,
    ...createGestures(contacts, clock, advance),
    reset,
    destroy,
  }
}
