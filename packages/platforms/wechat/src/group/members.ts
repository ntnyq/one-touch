import type { Engine, Surface, Touch, View } from '../types.ts'

/**
 * Mounted native child with logic-layer rendering for coordinated input.
 */
export type Member = Surface & {
  /**
   * Read the current transform before probing the group.
   */
  getTransform(): View
  /**
   * Apply a result selected by the group to the mounted component.
   */
  renderGroup(event: Touch, result: Result): void
}

/**
 * Raw output from a member's isolated recognizer.
 */
export type Result = ReturnType<Engine['advance']>

/**
 * Recognition state belongs to one group and one input stream.
 */
export type Entry = {
  /**
   * Native component captured at the start of the stream.
   */
  member: Member
  /**
   * Attachment revision used to reject stale results.
   */
  revision: number
  /**
   * Private state passed to the recognizer between frames.
   */
  cursor: {
    view?: View
    active?: boolean
    tap?: unknown
    revision?: number
    kind?: string
  }
  /**
   * Whether the group has granted this member control.
   */
  active: boolean
  /**
   * Whether this member has left the current competition.
   */
  failed: boolean
  /**
   * Latest recognition result awaiting a decision.
   */
  result?: Result
  /**
   * Independent pan state and accumulated overflow in pixels.
   */
  transfer?: { cursor: Entry['cursor']; x: number; y: number }
}

/**
 * Collect enabled members and reject ambiguous IDs or circular dependencies.
 * @param members - Registered components in this group.
 * @returns Enabled entries keyed by validated gesture identifier.
 */
export function collectMembers(members: Set<Member>) {
  const entries = new Map<string, Entry>()

  for (const member of members) {
    const { gestureId: id, disabled, paused, visible, revision } = member.data

    if (
      id === undefined
      || !id
      || disabled === true
      || paused === true
      || !visible
    ) {
      continue
    }

    if (entries.has(id)) {
      throw new RangeError(`Duplicate gesture ID: ${id}`)
    }

    entries.set(id, {
      member,
      revision,
      cursor: {},
      active: false,
      failed: false,
    })
  }

  const visited = new Set<string>()
  const visiting = new Set<string>()

  function visit(id: string) {
    if (visiting.has(id)) {
      throw new RangeError(`Circular waitFor: ${id}`)
    }

    if (visited.has(id)) {
      return
    }

    visiting.add(id)

    for (const dependency of entries.get(id)?.member.data.waitFor ?? []) {
      visit(dependency)
    }

    visiting.delete(id)
    visited.add(id)
  }

  for (const id of entries.keys()) {
    visit(id)
  }

  return entries
}

/**
 * Explicit blocking overrides simultaneous recognition. Active owners retain ties.
 * @param a - First group member.
 * @param b - Second group member.
 * @returns Whether either member requests simultaneous recognition and neither blocks it.
 */
export function compatible(a: Member, b: Member) {
  const left = a.data.gestureId ?? ''
  const right = b.data.gestureId ?? ''

  return (
    a.data.blocks?.includes(right) !== true
    && b.data.blocks?.includes(left) !== true
    && (a.data.simultaneousWith?.includes(right) === true
      || b.data.simultaneousWith?.includes(left) === true)
  )
}
