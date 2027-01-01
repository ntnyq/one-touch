import type { AnimationSample, Timeline } from './types.ts'

/**
 * Bind a motion to its renderer. Each playback starts at zero elapsed time.
 * @param sample - Motion sampled in milliseconds.
 * @param onUpdate - Render the full sample.
 * @returns A reusable timeline that completes on the first terminal sample.
 * @example
 * ```typescript
 * import { createTimeline } from 'one-touch/animation'
 * import { createSpring } from 'one-touch/physics'
 * const slide = createTimeline(createSpring(0,100), s => console.log(s.value))
 * slide()(0) // logs 0
 * ```
 */
export function createTimeline<T extends AnimationSample>(
  sample: (elapsed: number) => T,
  onUpdate: (sample: T) => void,
): Timeline {
  return () => elapsed => {
    const state = sample(elapsed)

    onUpdate(state)

    return state.isDone ? elapsed : undefined
  }
}

/**
 * Wait without rendering.
 * @param duration - Finite nonnegative milliseconds.
 * @returns A timeline preserving excess frame time for the next step.
 * @example
 * ```typescript
 * import { delay } from 'one-touch/animation'
 * delay(20)()(25) // 20
 * ```
 */
export function delay(duration: number): Timeline {
  if (!Number.isFinite(duration) || duration < 0) {
    throw new RangeError('Invalid duration')
  }

  return () => elapsed => (elapsed >= duration ? duration : undefined)
}

/**
 * Advance through completed children, carrying remaining time into the next.
 * @param count - Number of steps to play.
 * @param getChild - Resolve a timeline by its zero-based index.
 * @returns A factory with a private clock for each run.
 */
function createSeries(
  count: number,
  getChild: (index: number) => Timeline,
): Timeline {
  return () => {
    let index = 0
    let start = 0
    let step: ReturnType<Timeline> | undefined

    return (elapsed, isActive) => {
      while (index < count) {
        if (isActive && !isActive()) {
          return undefined
        }

        step ??= getChild(index)()
        const duration = step(elapsed - start, isActive)

        if (duration === undefined) {
          return undefined
        }

        start += duration
        index++
        step = undefined
      }

      return start
    }
  }
}

/**
 * Play timelines in argument order.
 * @param children - Steps to play once each.
 * @returns A timeline that completes with the last step.
 * @example
 * ```typescript
 * import { sequence, delay } from 'one-touch/animation'
 * sequence(delay(10),delay(20))()(35) // 30
 * ```
 */
export function sequence(...children: Timeline[]): Timeline {
  return createSeries(children.length, index => {
    const child = children[index]

    if (!child) {
      throw new RangeError('Missing timeline')
    }

    return child
  })
}

/**
 * Repeat with fresh child state on every pass.
 * @param child - Timeline to restart.
 * @param count - Total passes, a nonnegative safe integer.
 * @returns A timeline that skips the child for zero passes.
 * @example
 * ```typescript
 * import { repeat, delay } from 'one-touch/animation'
 * repeat(delay(5),3)()(15) // 15
 * ```
 */
export function repeat(child: Timeline, count: number): Timeline {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new RangeError('Invalid repeat count')
  }

  return createSeries(count, () => child)
}

/**
 * Start children together and retire each completed step.
 * @param children - Timelines sharing a clock.
 * @returns A timeline that completes with the slowest child.
 * @example
 * ```typescript
 * import { parallel, delay } from 'one-touch/animation'
 * parallel(delay(10),delay(20))()(25) // 20
 * ```
 */
export function parallel(...children: Timeline[]): Timeline {
  return () => {
    let active = children.map(child => child())
    let end = 0

    return (elapsed, isActive) => {
      active = active.filter(step => {
        if (isActive && !isActive()) {
          return true
        }

        const duration = step(elapsed, isActive)

        if (duration === undefined) {
          return true
        }

        end = Math.max(end, duration)

        return false
      })

      return active.length ? undefined : end
    }
  }
}
