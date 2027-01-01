import { TOUCH_EVENT } from '../constants.ts'
import { collectMembers } from '../group/members.ts'
import type { Member } from '../group/members.ts'
import { createStream } from '../group/stream.ts'
import { readFrames } from '../replay/frames.ts'
import type { ReplaySource } from '../replay/frames.ts'
import { runScenario } from '../replay/scenario.ts'
import type { ScenarioStep } from '../replay/scenarioTarget.ts'
import type { Engine, Touch } from '../types.ts'

/**
 * Identity of a native gesture group.
 */
type Group = object

/**
 * Active contact and tap history for one native parent.
 */
type Registry = {
  members: Set<Member>
  taps: WeakMap<Member, { revision: number; tap: unknown }>
  source?: Member
  revision?: number
  advance?: ReturnType<typeof createStream>
}

/**
 * Keep membership and active streams local to each native parent.
 * @returns Membership, native relation and stream cleanup operations.
 */
function createRegistry() {
  const groups = new WeakMap<Group, Registry>()

  function registry(host: Group) {
    let group = groups.get(host)

    if (!group) {
      group = {
        members: new Set(),
        taps: new WeakMap(),
      }
      groups.set(host, group)
    }

    return group
  }

  function relation() {
    return {
      type: 'descendant',
      linked(this: Group, member: Member) {
        registry(this).members.add(member)
      },
      unlinked(this: Group, member: Member) {
        const group = registry(this)

        group.members.delete(member)
        group.taps.delete(member)

        if (group.source === member) {
          cancelStream(this)
        }
      },
    }
  }

  // Cancel surviving peers when their input source disappears mid-contact.
  function cancelStream(host: Group) {
    const group = registry(host)
    const advance = group.advance

    delete group.source
    delete group.advance
    advance?.({
      type: TOUCH_EVENT.cancel,
      timeStamp: Date.now(),
      touches: [],
      changedTouches: [],
    })
  }

  function clear(this: Group) {
    const group = registry(this)

    delete group.source
    delete group.advance
  }

  return {
    groups,
    registry,
    relation,
    clear,
    cancelStream,
  }
}

/**
 * Native ancestor relations isolate groups without a page-level registry.
 * The innermost member forwards the contact, ignoring bubbled copies.
 * @param engine - Motion engine shared by live input and replay.
 * @returns Native parent component definition for grouped gesture recognition.
 */
export function createGestureGroup(engine: Engine) {
  const { groups, registry, relation, clear, cancelStream } = createRegistry()

  return {
    pageLifetimes: {
      hide: clear,
    },
    lifetimes: {
      detached(this: Group) {
        groups.delete(this)
      },
    },
    relations: {
      './draggable': relation(),
      './transform': relation(),
    },
    methods: {
      routeTouch(this: Group, source: Member, event: Touch) {
        const group = registry(this)

        if (group.source && group.source.data.revision !== group.revision) {
          cancelStream(this)
        }

        if (!group.source && event.type === TOUCH_EVENT.start) {
          group.advance = createStream(engine, group.members, true, group.taps)
          group.source = source
          group.revision = source.data.revision
        }

        if (source !== group.source) {
          return
        }

        group.advance?.(event)

        if (!event.touches.length || event.type === TOUCH_EVENT.cancel) {
          delete group.advance
          delete group.source
        }
      },
      replayScenario(
        this: Group,
        steps: readonly ScenarioStep[],
        options?: Parameters<typeof runScenario>[3],
      ) {
        const entries = collectMembers(registry(this).members)

        return runScenario(
          engine,
          new Map([...entries].map(([key, entry]) => [key, entry.member])),
          steps,
          options,
        )
      },
      replay(this: Group, source: ReplaySource) {
        const group = registry(this)
        const advance = createStream(engine, group.members, false)

        return readFrames(source).map(advance)
      },
    },
  }
}
