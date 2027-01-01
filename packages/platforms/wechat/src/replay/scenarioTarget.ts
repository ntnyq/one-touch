import { SCENARIO_STEP, SCENARIO_COMMAND, TOUCH_EVENT } from '../constants.ts'
import type { Member, Result } from '../group/members.ts'
import { constrain } from '../motion/bounds.ts'
import { createController } from '../motion/controller.ts'
import type { Session, Sessions } from '../motion/session.ts'
import { getGesture } from '../options.ts'
import type {
  AnimationType,
  Engine,
  Plan,
  Point,
  Surface,
  Touch,
  View,
  SpringOptions,
  TransformOptions,
} from '../types.ts'
import type { ReplaySource } from './frames.ts'

/**
 * Commands operate on the current virtual frame, including a partial release.
 */
type Command =
  | {
      name:
        | typeof SCENARIO_COMMAND.reset
        | typeof SCENARIO_COMMAND.cancel
        | typeof SCENARIO_COMMAND.stop
    }
  | { name: typeof SCENARIO_COMMAND.zoomTo; scale: number; focus?: Point }
  | { name: typeof SCENARIO_COMMAND.setTransform; view: Partial<View> }
  | {
      /**
       * Animate the selected component on the virtual clock.
       */
      name: typeof SCENARIO_COMMAND.animateTo
      /**
       * Target transform fields, retaining omitted values.
       */
      view: Partial<View>
      /**
       * Timing or spring settings for the command.
       */
      options?: SpringOptions & { type?: AnimationType }
    }

/**
 * Each touch recording starts at the current virtual time. Wait explicitly to advance animations.
 * @property type - Touch, wait, resize, visibility change or component command.
 * @property frames - Native or recorded input for a touch step.
 * @property duration - Milliseconds of virtual time to advance in a wait step.
 * @property target - Group member identifier for a command. Defaults to self for a single surface.
 */
export type ScenarioStep =
  | { type: typeof SCENARIO_STEP.touch; frames: ReplaySource }
  | { type: typeof SCENARIO_STEP.wait; duration: number }
  | {
      /**
       * Replace the viewport used by subsequent commands and input.
       */
      type: typeof SCENARIO_STEP.resize
      /**
       * Positive viewport width in pixels.
       */
      width: number
      /**
       * Positive viewport height in pixels.
       */
      height: number
      /**
       * Left edge in client pixels.
       * @default 0
       */
      left?: number
      /**
       * Top edge in client pixels.
       * @default 0
       */
      top?: number
    }
  | { type: typeof SCENARIO_STEP.hide | typeof SCENARIO_STEP.show }
  | ({ type: typeof SCENARIO_STEP.command; target?: string } & Command)

/**
 * Create a private driver so commands use the live controller without host timers.
 * @param engine - Motion engine shared by live input and replay.
 * @param source - Live component to copy without changing its state.
 * @param options - Overrides for this replay.
 * @returns An isolated target with command, touch and animation controls.
 */
export function createTarget(
  engine: Engine,
  source: Surface,
  options: TransformOptions,
) {
  const data = copyData(source, options)
  const sessions: Sessions = new WeakMap()
  let view = constrain(data, data.view)

  let cursor: Session['state'] = {}
  const clock = createVirtualDriver(
    engine,
    () => view,
    next => {
      view = next
      cursor.view = next
    },
    next => {
      data.view = next
    },
  )
  const { driver } = clock
  const member = createMember(
    data,
    () => view,
    () => driver.stop(),
    result => {
      view = result.view

      if (result.plan) {
        driver.play(result.plan)
      } else if (result.done) {
        data.view = view
      }
    },
  )

  function replace(
    host: Surface,
    visible: boolean,
    next = data.view,
    start?: (session: Session) => void,
  ) {
    driver.dispose()
    view = constrain(data, next)
    data.view = view
    data.visible = visible
    data.revision++
    cursor = {}
    const session = createSession(cursor, driver, !!start)

    sessions.set(host, session)
    start?.(session)
  }

  replace(member, data.visible, view)
  const controller = createController(sessions, replace, engine)

  return {
    member,
    ...createActions(member, controller, replace),
    ...clock,
    touch: createTouch(engine, member, () => cursor),
  }
}

/**
 * Use the controller for all state changes, including interrupted animations.
 * @param member - Local substitute for the mounted component.
 * @param controller - Motion commands bound to the virtual driver.
 * @param replace - Replace the render session and invalidate pending callbacks.
 * @returns Operations for applying commands and state changes to the detached member.
 */
function createActions(
  member: Member,
  controller: ReturnType<typeof createController>,
  replace: (host: Surface, visible: boolean, view?: View) => void,
) {
  const { data } = member

  return {
    command(step: Command) {
      switch (step.name) {
        case SCENARIO_COMMAND.animateTo:
          controller.animateTo.call(member, step.view, step.options)
          break
        case SCENARIO_COMMAND.setTransform:
          controller.setTransform.call(member, step.view)
          break
        case SCENARIO_COMMAND.zoomTo:
          controller.zoomTo.call(member, step.scale, step.focus)
          break
        case SCENARIO_COMMAND.stop:
        case SCENARIO_COMMAND.cancel:
        case SCENARIO_COMMAND.reset:
          controller[step.name].call(member)
      }
    },
    lifecycle(
      step: Extract<
        ScenarioStep,
        {
          type:
            | typeof SCENARIO_STEP.resize
            | typeof SCENARIO_STEP.hide
            | typeof SCENARIO_STEP.show
        }
      >,
    ) {
      if (step.type === SCENARIO_STEP.resize) {
        const { width, height, left = 0, top = 0 } = step

        if (
          ![width, height, left, top].every(Number.isFinite)
          || width <= 0
          || height <= 0
        ) {
          throw new RangeError('Invalid scenario viewport')
        }

        data.viewport = {
          left,
          top,
          width,
          height,
        }
        replace(member, data.visible, member.getTransform())
      } else if (data.visible !== (step.type === SCENARIO_STEP.show)) {
        replace(member, step.type === SCENARIO_STEP.show)
      }
    },
  }
}

/**
 * Advance only on explicit virtual clock ticks. Never schedule a real frame.
 * @param engine - Motion engine shared by live input and replay.
 * @param read - Read the current simulated transform.
 * @param draw - Publish an intermediate transform.
 * @param commit - Store the final transform.
 * @returns A driver with explicit time advancement and remaining duration in milliseconds.
 */
function createVirtualDriver(
  engine: Engine,
  read: () => View,
  draw: (next: View) => void,
  commit: (next: View) => void,
) {
  let flight: { plan: Plan; elapsed: number } | undefined
  const driver = {
    draw,
    read,
    stop() {
      flight = undefined

      return read()
    },
    dispose() {
      flight = undefined
    },
    play(plan: Plan) {
      flight = {
        plan,
        elapsed: 0,
      }
    },
  }

  return {
    driver,
    remaining() {
      return flight ? flight.plan.duration - flight.elapsed : Infinity
    },
    sample(ms: number) {
      if (!flight) {
        return false
      }

      flight.elapsed += ms
      const view = engine.sample(flight.plan, flight.elapsed)

      draw(view)

      if (flight.elapsed >= flight.plan.duration) {
        commit(view)
        driver.dispose()

        return true
      }

      return false
    },
  }
}

/**
 * Substitute local state for native writes and event delivery.
 * @param data - Component properties and measured layout.
 * @param getTransform - Read the simulated transform.
 * @param stop - Interrupt the current virtual motion.
 * @param apply - Apply a recognized view to the local component.
 * @returns A group member whose writes stay local to the scenario.
 */
function createMember(
  data: Surface['data'],
  getTransform: () => View,
  stop: () => void,
  apply: (result: Extract<Result, { view: View }>) => void,
): Member {
  return {
    data,
    getTransform,
    setData(patch) {
      Object.assign(data, patch)
    },
    triggerEvent() {},
    renderGroup(event, result) {
      if (event.type === TOUCH_EVENT.start) {
        stop()
      }

      if (result && 'view' in result) {
        apply(result)
      }
    },
  }
}

/**
 * Single surfaces bypass competition but use the same release driver.
 * @param engine - Motion engine shared by live input and replay.
 * @param member - Local component receiving input.
 * @param getCursor - Read the current recognition state after any resets.
 * @returns A touch handler for one detached surface.
 */
function createTouch(
  engine: Engine,
  member: Member,
  getCursor: () => Session['state'],
) {
  const { data } = member

  return function advance(event: Touch) {
    if (!data.visible || data.paused === true) {
      return undefined
    }

    const result = engine.advance(
      getCursor(),
      event,
      {
        ...data,
        ...member.getTransform(),
      },
      getGesture(member),
    )

    member.renderGroup(event, result)

    return result
  }
}

/**
 * Keep the initial commit separate from the live data object.
 * @param source - Mounted surface whose initial state is copied.
 * @param options - Overrides for this replay.
 * @returns Component data with an independent starting transform.
 */
function copyData(source: Surface, options: TransformOptions): Surface['data'] {
  return {
    ...source.data,
    ...options,
    view: {
      ...source.data.view,
    },
    preview: null,
  }
}

/**
 * Supply the controller with a detached session for each command revision.
 * @param state - Recognition state for the current revision.
 * @param driver - Virtual driver advanced by scenario time.
 * @param animating - Whether a release is in progress.
 * @returns A ready logic-layer session for the virtual driver.
 */
function createSession(
  state: Session['state'],
  driver: Session['driver'],
  animating: boolean,
): Session {
  return {
    state,
    driver,
    animating,
    ready: true,
    skyline: false,
    settings: [],
  }
}
