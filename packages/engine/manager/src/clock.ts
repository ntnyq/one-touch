import type { GestureClock } from './types.ts'

/**
 * Bound self-rescheduling tasks within one advance.
 */
const MAX_TASKS_PER_ADVANCE = 10000

/**
 * Callback ordered by absolute logical deadline.
 */
type TimerTask = { due: number; run: () => void }

/**
 * Select the first registered task among equal deadlines.
 * @param tasks - Pending callbacks in registration order.
 * @param limit - Inclusive logical deadline in milliseconds.
 * @returns The earliest eligible task, or undefined when none is due.
 */
function findNextTask(tasks: Set<TimerTask>, limit: number) {
  let next: TimerTask | undefined

  for (const task of tasks) {
    if (task.due <= limit && (!next || task.due < next.due)) {
      next = task
    }
  }

  return next
}

/**
 * Reject backwards or overlapping advances while allowing a final drain.
 * @param now - Current logical time in milliseconds.
 * @param target - Requested absolute time in milliseconds.
 * @param isAdvancing - Whether another iterator is still advancing the clock.
 * @returns Whether a new advance can begin.
 */
function canAdvance(now: number, target: number, isAdvancing: boolean) {
  return !isAdvancing && target >= now
}

/**
 * Keep the first task beyond the execution limit queued for the next advance.
 * @param tasks - Live queue after the caller resumes the iterator.
 * @param task - Selected task, possibly cancelled during the wait.
 * @param count - Callbacks already executed in this advance.
 * @returns Updated callback count.
 */
function runPendingTask(tasks: Set<TimerTask>, task: TimerTask, count: number) {
  if (!tasks.has(task)) {
    return count
  }

  if (count >= MAX_TASKS_PER_ADVANCE) {
    throw new RangeError('Logical timer limit exceeded')
  }

  tasks.delete(task)
  task.run()

  return count + 1
}

/**
 * Create a zero-based scheduler for synchronous tests or paced playback.
 * @returns A manager clock, queue controls and an iterator yielding milliseconds
 * to wait before each deadline. Exhaust it to reach the absolute target.
 * @example
 * ```typescript
 * import { createLogicalClock } from '@one-touch/manager'
 * const timer = createLogicalClock()
 * timer.clock.schedule(5, () => console.log(timer.clock.getTime()))
 * Array.from(timer.advanceTo(10)) // logs 5
 * ```
 */
export function createLogicalClock() {
  let now = 0
  let revision = 0
  const tasks = new Set<TimerTask>()
  const clock: GestureClock = {
    getTime: () => now,
    schedule(delay, run) {
      if (!Number.isFinite(now + delay) || delay < 0) {
        throw new RangeError('Invalid timer delay')
      }

      const task = {
        due: now + delay,
        run,
      }

      tasks.add(task)
      revision++

      return () => {
        tasks.delete(task)
      }
    },
  }

  let isAdvancing = false

  function* advanceTo(target = Infinity) {
    if (!canAdvance(now, target, isAdvancing)) {
      throw new RangeError('Invalid clock advance')
    }

    isAdvancing = true

    try {
      let count = 0
      let waitedUntil = now

      for (;;) {
        let next = findNextTask(tasks, target)
        const deadline = next?.due ?? target

        if (deadline === Infinity) {
          return
        }

        const before = revision

        // A new task may fall inside an interval already covered by the last wait.
        yield Math.max(0, deadline - waitedUntil)
        waitedUntil = Math.max(waitedUntil, deadline)

        if (before !== revision) {
          next = findNextTask(tasks, deadline) ?? next
        }

        if (!next) {
          now = deadline

          return
        }

        now = next.due
        count = runPendingTask(tasks, next, count)
      }
    } finally {
      isAdvancing = false
    }
  }

  return {
    /**
     * Zero-based clock to pass to a gesture manager.
     */
    clock,
    /**
     * Iterate to run scheduled tasks in deadline order. Exhaust the iterator to finish.
     * @param target - Absolute time in milliseconds. Omit to drain the queue.
     * @returns An iterator yielding the delay in milliseconds before each advance.
     * @example
     * ```typescript
     * import { createLogicalClock } from '@one-touch/manager'
     * const timer = createLogicalClock()
     * timer.clock.schedule(5, () => {})
     * Array.from(timer.advanceTo(10)) // [5, 5]
     * ```
     */
    advanceTo,
    /**
     * Count scheduled tasks that have yet to run or be cancelled.
     * @returns Number of callbacks still waiting for a deadline.
     * @example
     * ```typescript
     * import { createLogicalClock } from '@one-touch/manager'
     * const timer = createLogicalClock()
     * timer.getPendingCount() // 0
     * ```
     */
    getPendingCount: () => tasks.size,
    /**
     * Cancel pending tasks without changing logical time.
     * @example
     * ```typescript
     * import { createLogicalClock } from '@one-touch/manager'
     * const timer = createLogicalClock()
     * timer.clock.schedule(5, () => {})
     * timer.clear()
     * timer.getPendingCount() // 0
     * ```
     */
    clear: () => tasks.clear(),
  }
}
