import { COMPOSITION } from './constants.ts'
import type { CompositionRule } from './types.ts'

/**
 * A composition rule requires at least two distinct recognizers.
 */
const MIN_GROUP_SIZE = 2

/**
 * Track one competitor's tasks and measurements independently. A losing
 * recognizer must not clear the winner's contact history when reset.
 * @returns Services and state local to a single participant.
 */
function createParticipant() {
  const tasks = new Set<() => void>()
  const cache = new Map<() => unknown, unknown>()
  const pendingEvents: (() => void)[] = []

  function getShared<TValue>(init: () => TValue) {
    if (!cache.has(init)) {
      cache.set(init, init())
    }

    // The initializer identity also fixes the type of its cached result.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    return cache.get(init) as TValue
  }

  return {
    pendingEvents,
    tasks,
    // Delayed confirmations belong to the session that scheduled them.
    session: 0,
    isConfirming: false,
    isActive: false,
    hasFailed: false,
    reset: undefined as ((isSilentRelease: boolean) => void) | undefined,
    activate() {
      this.isActive = true
    },
    getShared,
    onReject: undefined as ((reason: string) => void) | undefined,
    reject(reason = 'Lost competition', isSilentRelease = false) {
      if (this.hasFailed) {
        return
      }

      this.hasFailed = true
      this.onReject?.(reason)
      pendingEvents.length = 0

      for (const stop of tasks) {
        stop()
      }

      tasks.clear()
      this.reset?.(isSilentRelease)
    },
    renew() {
      this.session++
      this.isActive = false
      this.hasFailed = false
      pendingEvents.length = 0
    },
  }
}

/**
 * Release the highest priority candidate once all earlier candidates failed.
 * @param members - Participants in priority order.
 */
function resolve(members: ReturnType<typeof createParticipant>[]) {
  const first = members.find(member => !member.hasFailed)

  if (first === undefined || first.pendingEvents.length === 0) {
    return
  }

  first.isActive = true

  for (const member of members) {
    if (member !== first) {
      member.reject()
    }
  }

  // A listener may synchronously reset or destroy the manager, clearing the queue.
  for (const notify of first.pendingEvents) {
    notify()
  }

  first.pendingEvents.length = 0
}

/**
 * Stop all remaining stages when a prerequisite becomes impossible.
 * @param members - Ordered stages.
 * @param index - First stage that can no longer activate.
 */
function rejectFrom(
  members: ReturnType<typeof createParticipant>[],
  index: number,
) {
  for (const member of members.slice(index)) {
    member.reject('Prerequisite failed')
  }
}

/**
 * Select a race winner or check the previous stage of a sequence.
 * @param members - Competitors in declaration order.
 * @param index - Position of the emitting plugin.
 * @param mode - Group policy.
 * @returns Whether the first emission can be delivered.
 */
function activate(
  members: ReturnType<typeof createParticipant>[],
  index: number,
  mode: CompositionRule['mode'],
) {
  const current = members[index]

  if (!current) {
    return false
  }

  if (mode === COMPOSITION.race) {
    for (const other of members) {
      if (other !== current) {
        other.reject()
      }
    }
  } else if (index > 0 && members[index - 1]?.isActive !== true) {
    // Later stages cannot start before the preceding stage.
    rejectFrom(members, index)

    return false
  }

  current.activate()

  return true
}

/**
 * Resolve first emissions and explicit failures within one contact session.
 * @param rule - Validated policy and priority order.
 * @returns Participants and session controls.
 */
function createGroup({ mode, names }: CompositionRule) {
  const members = names.map(() => createParticipant())
  let isCancelling = false

  const entries = members.map((member, index) => ({
    member,
    isParallel: false,
    fail(reason?: string) {
      const { isActive, hasFailed, isConfirming } = member

      if (isActive || hasFailed || isCancelling || isConfirming) {
        return
      }

      member.reject(reason)

      if (mode === COMPOSITION.sequence) {
        rejectFrom(members, index + 1)
      } else if (mode === COMPOSITION.exclusive) {
        resolve(members)
      }
    },
    emit(notify: () => void) {
      if (member.hasFailed || (isCancelling && !member.isActive)) {
        return
      }

      if (member.isActive || member.isConfirming) {
        notify()

        return
      }

      if (mode === COMPOSITION.exclusive) {
        member.pendingEvents.push(notify)
        resolve(members)

        return
      }

      if (activate(members, index, mode)) {
        notify()
      }
    },
  }))

  return {
    entries,
    begin(isCancelFrame: boolean) {
      isCancelling = isCancelFrame
    },
    end() {
      // A normal release rules out every remaining silent candidate.
      for (const member of members) {
        if (!member.isActive && !member.pendingEvents.length) {
          member.reject('Session ended before activation', true)
        }
      }

      if (mode === COMPOSITION.exclusive) {
        resolve(members)
      }
    },
    renew() {
      isCancelling = false

      for (const member of members) {
        member.renew()
      }
    },
  }
}

/**
 * Reject incomplete groups and duplicate membership before plugin setup.
 * @param rule - Application rule.
 * @param registry - Events owned by each plugin.
 * @param assigned - Names already claimed by other groups.
 */
function validateRule(
  rule: CompositionRule,
  registry: ReadonlyMap<string, Set<string>>,
  assigned: Set<string>,
) {
  const names: unknown = rule.names

  if (
    !Object.values(COMPOSITION).includes(rule.mode)
    || !Array.isArray(names)
    || rule.names.length < MIN_GROUP_SIZE
  ) {
    throw new Error('Invalid composition rule')
  }

  for (const name of rule.names) {
    if ((registry.get(name)?.size ?? 0) === 0 || assigned.has(name)) {
      throw new Error(`Unknown, observing or repeated recognizer: ${name}`)
    }

    assigned.add(name)
  }
}

/**
 * Competition state and controls associated with one plugin.
 */
export type Participant = ReturnType<typeof createGroup>['entries'][number]

/**
 * Validate groups before setup, then index the participant controls by plugin.
 * @param rules - Optional policies supplied by the application.
 * @param registry - Plugins and their event names.
 * @returns Session controls shared by the manager's dispatch paths.
 */
export function createComposition(
  rules: readonly CompositionRule[],
  registry: ReadonlyMap<string, Set<string>>,
) {
  const assigned = new Set<string>()
  const groups: ReturnType<typeof createGroup>[] = []
  const participants = new Map<string, Participant>()

  for (const rule of rules) {
    validateRule(rule, registry, assigned)

    if (rule.mode === COMPOSITION.simultaneous) {
      // Explicit parallel recognition also isolates built-in suppression flags.
      for (const name of rule.names) {
        participants.set(name, {
          member: createParticipant(),
          isParallel: true,
          fail() {},
          emit(notify) {
            notify()
          },
        })
      }

      continue
    }

    const current = createGroup(rule)

    groups.push(current)
    rule.names.forEach((name, index) => {
      const entry = current.entries[index]

      if (entry) {
        participants.set(name, entry)
      }
    })
  }

  return {
    groups,
    participants,
  }
}
