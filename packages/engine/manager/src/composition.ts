import { COMPOSITION, REGISTRATION_ERROR } from './constants.ts'
import { rejectRegistration } from './registry.ts'
import type { ReportIssue } from './registry.ts'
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
  // Only opt-in matching tasks carry a session number across a winning release.
  const tasks = new Map<() => void, number | undefined>()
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
    reset: undefined as ((shouldPreserveHistory: boolean) => void) | undefined,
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

      for (const [stop, session] of tasks) {
        if (session === undefined || session === this.session) {
          stop()
        }
      }

      // Losing this round cannot invalidate an earlier winner awaiting confirmation.
      this.reset?.(isSilentRelease || tasks.size > 0)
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
function flushPriorityEvents(members: ReturnType<typeof createParticipant>[]) {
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
function rejectRemainingStages(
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
function tryActivateParticipant(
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
    rejectRemainingStages(members, index)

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
        rejectRemainingStages(members, index + 1)
      } else if (mode === COMPOSITION.exclusive) {
        flushPriorityEvents(members)
      }
    },
    emit(notify: () => void) {
      if (member.isConfirming || (member.isActive && !member.hasFailed)) {
        notify()

        return
      }

      if (member.hasFailed || isCancelling) {
        return
      }

      if (mode === COMPOSITION.exclusive) {
        member.pendingEvents.push(notify)
        flushPriorityEvents(members)

        return
      }

      if (tryActivateParticipant(members, index, mode)) {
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
        flushPriorityEvents(members)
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
 * @param report - Collect failures or reject the first invalid rule.
 */
export function validateRule(
  rule: CompositionRule,
  registry: ReadonlyMap<string, Set<string>>,
  assigned: Set<string>,
  report: ReportIssue = rejectRegistration,
) {
  const names: unknown = rule.names

  if (
    !Object.values(COMPOSITION).includes(rule.mode)
    || !Array.isArray(names)
    || rule.names.length < MIN_GROUP_SIZE
  ) {
    report({
      code: REGISTRATION_ERROR.invalidRule,
      message: 'Invalid composition rule',
    })

    return
  }

  for (const name of rule.names) {
    const code = getMemberError(registry.get(name), assigned.has(name))

    if (code) {
      report({
        code,
        message: `Unknown, observing or repeated recognizer: ${name}`,
        plugin: name,
      })
      continue
    }

    assigned.add(name)
  }
}

/**
 * Distinguish a missing group member from an observer or repeated competitor.
 * @param events - Events owned by this member, if registered.
 * @param assigned - Whether the recognizer has already joined a group.
 * @returns Failure category, or undefined for an eligible recognizer.
 */
function getMemberError(
  events: ReadonlySet<string> | undefined,
  assigned: boolean,
) {
  if (!events) {
    return REGISTRATION_ERROR.unknownRecognizer
  }

  if (!events.size) {
    return REGISTRATION_ERROR.observerInRule
  }

  return assigned ? REGISTRATION_ERROR.repeatedRecognizer : undefined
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
