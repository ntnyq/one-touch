import { DECISION_TYPE, MOTION, TOUCH_EVENT } from '../constants.ts'
import { getGesture } from '../options.ts'
import type { Engine, Touch, View } from '../types.ts'
import { collectMembers, compatible } from './members.ts'
import type { Entry, Member, Result } from './members.ts'

/**
 * A cancellation ends a stream even if the platform reports remaining touches.
 * @param event - Native touch frame.
 * @returns Whether the stream was cancelled or no contacts remain.
 */
function isTerminal(event: Touch) {
  return !event.touches.length || event.type === TOUCH_EVENT.cancel
}

/**
 * Read residual movement from recognizers that support handoff.
 * @param result - Recognition result for the current input.
 * @returns Residual displacement, or undefined when no handoff was reported.
 */
function getHandoff(result: Result) {
  return result && 'handoff' in result ? result.handoff : undefined
}

/**
 * Feed only overflow to the first waiting parent on the matching axis.
 * A separate cursor keeps previously consumed child motion out of the parent.
 * @param engine - Motion engine shared by live input and replay.
 * @param entry - Waiting parent that can consume the residual movement.
 * @param owner - Dependency currently holding the contact.
 * @param event - Native touch frame.
 */
function transferEdge(
  engine: Engine,
  entry: Entry,
  owner: Entry,
  event: Touch,
) {
  const rest = getHandoff(owner.result)
  const { member } = entry
  const data = {
    ...member.data,
    ...member.getTransform(),
  }
  const end = isTerminal(event)

  if (
    !entry.transfer
    && (!rest || ((data.axis ?? '') !== '' && data.axis !== rest.axis))
  ) {
    return
  }

  const transfer = entry.transfer ?? {
    cursor: {},
    x: 0,
    y: 0,
  }

  function feed(type: string) {
    const point = {
      identifier: 0,
      clientX: transfer.x,
      clientY: transfer.y,
    }

    return engine.advance(
      transfer.cursor,
      {
        type,
        timeStamp: event.timeStamp,
        touches:
          type === TOUCH_EVENT.end || type === TOUCH_EVENT.cancel
            ? []
            : [point],
        changedTouches: [point],
      },
      data,
      MOTION.pan,
    )
  }

  if (!entry.transfer) {
    Object.assign(entry, {
      transfer,
    })
    feed(TOUCH_EVENT.start)
  }

  if (rest) {
    transfer[rest.axis] += rest.delta
  }

  Object.assign(entry, {
    result: feed(end ? event.type : TOUCH_EVENT.move),
    cursor: transfer.cursor,
  })
}

/**
 * Reset the competition for each independent contact sequence.
 * @param entries - Candidates whose competition state belongs to the previous sequence.
 */
function resetEntries(entries: Map<string, Entry>) {
  for (const entry of entries.values()) {
    // Rejected candidates must not carry speculative movement into the next replay.
    if (!entry.active) {
      entry.cursor = {}
    }

    entry.active = false
    entry.failed = false
    delete entry.transfer
    delete entry.result
  }
}

/**
 * Shared recognition state for one input sample in priority order.
 */
type Frame = {
  /**
   * Recognizer shared by live input and replay.
   */
  engine: Engine
  /**
   * Current attachments, including changes made by event handlers.
   */
  members: Set<Member>
  /**
   * Only live streams may update native views or emit events.
   */
  live: boolean
  /**
   * Candidates sorted by priority and gesture ID.
   */
  ordered: [string, Entry][]
  /**
   * Lookup table for waitFor dependencies.
   */
  entries: Map<string, Entry>
  /**
   * Initial transforms before the first accepted update.
   */
  positions: Map<Member, View>
  /**
   * Owners whose overflow has already been consumed in this frame.
   */
  transferred: Set<Entry>
  /**
   * Input sample shared by all candidates.
   */
  event: Touch
}

/**
 * A detached or replaced member cannot publish a pending frame.
 * @param members - Registered components in this group.
 * @param entry - Candidate being evaluated.
 * @returns Whether the member is still registered at the captured revision.
 */
function isCurrent(members: Set<Member>, entry: Entry) {
  return (
    members.has(entry.member) && entry.member.data.revision === entry.revision
  )
}

/**
 * Swipes do not carry a gesture decision.
 * @param result - Recognition result for the current input.
 * @returns Whether the recognizer reported a rejection or cancellation.
 */
function isRejected(result: Result) {
  return (
    result !== undefined
    && !('swipe' in result)
    && (result.decision?.type === DECISION_TYPE.fail
      || result.decision?.type === DECISION_TYPE.cancel
      || ('view' in result && result.cancelled))
  )
}

/**
 * Continue from the last recognized view or the initial replay position.
 * @param frame - Current group input and arbitration state.
 * @param entry - Candidate being evaluated.
 * @returns The candidate’s result before arbitration.
 */
function advanceMember(frame: Frame, entry: Entry) {
  const { engine, event, positions } = frame
  const { member, cursor } = entry
  const previous = cursor.view ?? positions.get(member)

  return engine.advance(
    cursor,
    event,
    {
      ...member.data,
      ...previous,
    },
    getGesture(member),
  )
}

/**
 * Record a candidate's result and notify live members of rejection or initial contact.
 * @param frame - Current group input.
 * @param candidate - Gesture ID and recognition state in priority order.
 * @param failed - Gesture IDs rejected during this frame.
 */
function probeMember(
  frame: Frame,
  candidate: [string, Entry],
  failed: string[],
) {
  const [id, entry] = candidate
  const { live, event } = frame
  const result = advanceMember(frame, entry)

  entry.result = result

  if (
    isRejected(result)
    || (!result && !event.touches.length && !entry.active)
  ) {
    entry.failed = true
    entry.active = false
    failed.push(id)

    if (live) {
      entry.member.renderGroup(event, result)
    }
  } else if (live && event.type === TOUCH_EVENT.start && !entry.active) {
    entry.member.renderGroup(event, undefined)
  }
}

/**
 * Advance each independent cursor before resolving dependencies.
 * @param frame - Current group input and arbitration state.
 * @param failed - Output list of rejected gesture identifiers.
 */
function probeMembers(frame: Frame, failed: string[]) {
  const { members, ordered, event } = frame

  for (const candidate of ordered) {
    const [id, entry] = candidate

    if (entry.failed) {
      continue
    }

    if (!isCurrent(members, entry)) {
      entry.failed = true
      entry.active = false
      failed.push(id)
      continue
    }

    if (entry.transfer && event.type !== TOUCH_EVENT.cancel) {
      delete entry.result
      continue
    }

    probeMember(frame, candidate, failed)
  }
}

/**
 * Transfer a child's residual movement to at most one parent.
 * @param frame - Current group input and arbitration state.
 * @param id - Gesture identifier of the candidate.
 * @param entry - Candidate being evaluated.
 * @param owner - Dependency currently holding the contact.
 */
function handoff(frame: Frame, id: string, entry: Entry, owner: Entry) {
  const { engine, transferred, event } = frame
  const { member } = entry

  if (
    !transferred.has(owner)
    && getGesture(member) === MOTION.pan
    && owner.member.data.handoff === true
    && owner.member.data.blocks?.includes(id) !== true
  ) {
    transferEdge(engine, entry, owner, event)

    if (entry.transfer) {
      transferred.add(owner)
    }
  }
}

/**
 * Allow the active transfer pair to share a contact despite normal exclusion.
 * @param frame - Current group input and arbitration state.
 * @param id - Gesture identifier of the candidate.
 * @param entry - Candidate being evaluated.
 * @param owner - Optional dependency participating in a handoff.
 * @returns Whether the candidate can activate alongside the current owners.
 */
function canActivate(frame: Frame, id: string, entry: Entry, owner?: Entry) {
  const { event, ordered } = frame

  if (event.type === TOUCH_EVENT.start && event.touches.length < 2) {
    return false
  }

  if (owner && !entry.transfer) {
    return false
  }

  return !ordered.some(([, other]) => {
    if (
      other === entry
      || !other.active
      || (other === owner && entry.transfer)
    ) {
      return false
    }

    if (other.transfer && other.member.data.waitFor?.includes(id) === true) {
      return false
    }

    return !compatible(other.member, entry.member)
  })
}

/**
 * Resolve the first eligible dependency before testing activation.
 * @param frame - Current group input and arbitration state.
 * @param id - Gesture identifier of the candidate.
 * @param entry - Candidate being evaluated.
 * @returns The first dependency that has not failed, or undefined when none remains.
 */
function resolveOwner(frame: Frame, id: string, entry: Entry) {
  const { entries } = frame
  const { member } = entry
  const owner = member.data.waitFor
    ?.map(key => entries.get(key))
    .find(other => other !== undefined && !other.failed)

  if (owner) {
    handoff(frame, id, entry, owner)
  } else if (entry.transfer) {
    // Close the synthetic contact if its owner was removed or disabled.
    const cancelled = frame.engine.advance(
      entry.cursor,
      {
        type: TOUCH_EVENT.cancel,
        timeStamp: frame.event.timeStamp,
        touches: [],
        changedTouches: [],
      },
      entry.member.data,
      MOTION.pan,
    )

    Object.assign(entry, {
      failed: true,
      active: false,
      result: undefined,
    })

    if (frame.live) {
      entry.member.renderGroup(frame.event, cancelled)
    }
  }

  return owner
}

/**
 * Publish accepted results after checking priority and ownership.
 * @param frame - Current group input and arbitration state.
 * @param accepted - Output list of gesture identifiers approved for this frame.
 */
function publishMembers(frame: Frame, accepted: string[]) {
  const { members, live, ordered, event } = frame

  for (const [id, entry] of ordered) {
    const { member } = entry

    if (entry.failed) {
      continue
    }

    const owner = resolveOwner(frame, id, entry)
    const { result } = entry

    if (!result) {
      continue
    }

    if (!entry.active) {
      if (!canActivate(frame, id, entry, owner)) {
        continue
      }

      entry.active = true

      if (live && !('decision' in result)) {
        member.triggerEvent(DECISION_TYPE.activate, {
          reason: 'group',
        })
      }
    }

    accepted.push(id)

    if (live && isCurrent(members, entry)) {
      member.renderGroup(event, result)
    }
  }
}

/**
 * Copy active views and report members that never activated.
 * @param frame - Current group input and arbitration state.
 * @param failed - Output list of rejected gesture identifiers.
 * @param terminal - Whether this input ends the contact sequence.
 * @returns Snapshots of active views indexed by gesture identifier.
 */
function finishFrame(frame: Frame, failed: string[], terminal: boolean) {
  const { members, ordered, live } = frame
  const views: Record<string, View> = {}

  for (const [id, entry] of ordered) {
    if (entry.active && entry.cursor.view) {
      views[id] = {
        ...entry.cursor.view,
      }
    }

    if (terminal && !entry.active && !entry.failed) {
      failed.push(id)

      if (live && members.has(entry.member)) {
        entry.member.triggerEvent(DECISION_TYPE.fail, {
          reason: 'group',
        })
      }
    }
  }

  return views
}

/**
 * Keep tap history only for accepted members of the completed stream.
 * @param entries - Recognition state after the terminal frame.
 * @param taps - Per-member tap history for the next contact.
 */
function saveTaps(
  entries: Map<string, Entry>,
  taps: WeakMap<Member, { revision: number; tap: unknown }>,
) {
  for (const { member, revision, cursor, active } of entries.values()) {
    if (active && cursor.tap !== undefined) {
      taps.set(member, {
        revision,
        tap: cursor.tap,
      })
    } else {
      taps.delete(member)
    }
  }
}

/**
 * Probe each candidate without publishing its view. Only accepted frames reach drivers.
 * @param engine - Motion engine shared by live input and replay.
 * @param members - Registered components in this group.
 * @param live - Whether accepted results update mounted components.
 * @param taps - Tap history retained across streams for the same member revision.
 * @returns A stateful handler for successive native touch frames.
 */
export function createStream(
  engine: Engine,
  members: Set<Member>,
  live: boolean,
  taps = new WeakMap<Member, { revision: number; tap: unknown }>(),
) {
  const entries = collectMembers(members)
  // Sort a private copy for WebView versions without Array.prototype.toSorted.
  const ordered = [...entries]

  ordered.sort(
    ([a, left], [b, right]) =>
      (right.member.data.priority ?? 0) - (left.member.data.priority ?? 0)
      || (a < b ? -1 : 1),
  )
  const positions = new Map<Member, View>()

  for (const { member, cursor, revision } of entries.values()) {
    const previous = taps.get(member)

    if (previous?.revision === revision) {
      Object.assign(cursor, {
        tap: previous.tap,
        revision,
        kind: getGesture(member),
      })
    }

    positions.set(member, member.getTransform())
  }

  let finished = false

  return (event: Touch) => {
    if (finished) {
      resetEntries(entries)
    }

    finished = isTerminal(event)
    const accepted: string[] = []
    const failed: string[] = []
    const frame = {
      engine,
      members,
      live,
      ordered,
      entries,
      positions,
      event,
      transferred: new Set<Entry>(),
    }

    probeMembers(frame, failed)
    publishMembers(frame, accepted)
    const views = finishFrame(frame, failed, finished)

    if (finished) {
      saveTaps(entries, taps)
    }

    return {
      timeStamp: event.timeStamp,
      accepted,
      failed,
      views,
    }
  }
}
