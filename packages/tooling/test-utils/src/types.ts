import type { Point, TouchPoint } from '@one-touch/core'
import type { GestureClock } from '@one-touch/manager'

/**
 * Isolated scheduler starting at zero milliseconds.
 */
export interface TestClock extends GestureClock {
  /**
   * Run due tasks in registration order for equal deadlines.
   * @param ms - Nonnegative number of milliseconds to advance.
   * @example
   * ```typescript
   * import { createTestClock } from '@one-touch/test-utils'
   * const clock = createTestClock()
   * clock.schedule(10, () => console.log(clock.getTime()))
   * clock.advance(15) // logs 10
   * clock.getTime() // 15
   * ```
   */
  advance(ms: number): void
  /**
   * Count outstanding tasks.
   * @returns Number of scheduled callbacks that have not run or been cancelled.
   * @example
   * ```typescript
   * import { createTestClock } from '@one-touch/test-utils'
   * const clock = createTestClock()
   * clock.schedule(5, () => {})
   * clock.getPendingCount() // 1
   * ```
   */
  getPendingCount(): number
  /**
   * Cancel pending tasks without changing the time.
   * @example
   * ```typescript
   * import { createTestClock } from '@one-touch/test-utils'
   * const clock = createTestClock()
   * clock.schedule(10, () => console.log(clock.getTime()))
   * clock.advance(5)
   * clock.clear()
   * clock.getPendingCount() // 0
   * clock.getTime() // 5
   * ```
   */
  clear(): void
}

/**
 * Omitted identifiers default to one and coordinates to zero.
 */
export type DriverPoint = Partial<TouchPoint>

/**
 * One press followed by release.
 */
export interface TapOptions extends DriverPoint {
  /**
   * Hold time in milliseconds.
   * @default 10
   */
  duration?: number
}

/**
 * Linear motion of one contact.
 */
export interface DragOptions {
  /**
   * Starting position in pixels.
   */
  from: Point
  /**
   * Final position in pixels.
   */
  to: Point
  /**
   * Contact identifier.
   * @default 1
   */
  id?: number
  /**
   * Total elapsed milliseconds.
   * @default 200
   */
  duration?: number
  /**
   * Positive integer number of moves.
   * @default 10
   */
  steps?: number
}

/**
 * Synchronous input controls shared by direct and platform drivers.
 */
export type SyncDriver = {
  /**
   * Logical clock used for input timestamps and scheduled callbacks.
   */
  clock: TestClock
  /**
   * Snapshot of active contacts in driver coordinates, empty when idle.
   */
  points: readonly TouchPoint[]
  /**
   * Add one or more contacts in a single start frame.
   * @param point - New contacts in pixels. Defaults to contact 1 at (0, 0).
   * @example
   * ```typescript
   * import { createGestureDriver } from '@one-touch/test-utils'
   * import { createGesture } from 'one-touch'
   * const driver = createGestureDriver(() => createGesture())
   * driver.press({ id: 2, x: 10 })
   * driver.release(2)
   * driver.destroy()
   * ```
   */
  press: (point?: DriverPoint | readonly DriverPoint[]) => void
  /**
   * Update one or more active contacts in a single frame.
   * @param point - New positions by contact ID. Omitted coordinates default to zero.
   * @example
   * ```typescript
   * import { createGestureDriver } from '@one-touch/test-utils'
   * import { createGesture } from 'one-touch'
   * const driver = createGestureDriver(clock => createGesture({ clock }))
   * driver.press({ x: 10, y: 20 })
   * driver.move({ x: 40, y: 20 })
   * driver.release()
   * driver.destroy()
   * ```
   */
  move: (point: DriverPoint | readonly DriverPoint[]) => void
  /**
   * Lift the selected contacts while preserving all other active contacts.
   * @param id - Active identifiers to lift. Defaults to contact 1.
   * @example
   * ```typescript
   * import { createGestureDriver } from '@one-touch/test-utils'
   * import { createGesture } from 'one-touch'
   * const driver = createGestureDriver(() => createGesture())
   * driver.press([{ id: 1 }, { id: 2 }])
   * driver.release(1) // contact 2 remains active
   * driver.destroy()
   * ```
   */
  release: (id?: number | readonly number[]) => void
  /**
   * Cancel all active contacts in one frame. Idle drivers send no input.
   * @example
   * ```typescript
   * import { createGestureDriver } from '@one-touch/test-utils'
   * import { createGesture } from 'one-touch'
   * const driver = createGestureDriver(clock => createGesture({ clock }))
   * driver.press()
   * driver.cancel()
   * driver.destroy()
   * ```
   */
  cancel: () => void
  /**
   * Advance the logical clock and run due callbacks synchronously.
   * @param ms - Finite, nonnegative duration in milliseconds.
   * @example
   * ```typescript
   * import { createGestureDriver } from '@one-touch/test-utils'
   * import { createGesture } from 'one-touch'
   * const driver = createGestureDriver(clock => createGesture({ clock }))
   * driver.press()
   * driver.advance(600)
   * driver.release()
   * driver.destroy()
   * ```
   */
  advance: (ms: number) => void
  /**
   * Press and release one contact.
   * @param options - Contact and hold duration in milliseconds (default 10).
   * @example
   * ```typescript
   * import { createGestureDriver } from '@one-touch/test-utils'
   * import { createGesture } from 'one-touch'
   * const driver = createGestureDriver(clock => createGesture({ clock }))
   * driver.tap({ x: 20, y: 30, duration: 50 })
   * driver.destroy()
   * ```
   */
  tap: (options?: TapOptions) => void
  /**
   * Press, move in a straight line and release one contact.
   * @param options - Endpoints and timing. Defaults to 10 moves over 200 milliseconds.
   * @example
   * ```typescript
   * import { createGestureDriver } from '@one-touch/test-utils'
   * import { createGesture } from 'one-touch'
   * const driver = createGestureDriver(clock => createGesture({ clock }))
   * driver.drag({ from: { x: 10, y: 20 }, to: { x: 80, y: 20 } })
   * driver.destroy()
   * ```
   */
  drag: (options: DragOptions) => void
  /**
   * Clear contacts and silently reset an owned gesture. Platform drivers send cancellation instead.
   * @example
   * ```typescript
   * import { createGestureDriver } from '@one-touch/test-utils'
   * import { createGesture } from 'one-touch'
   * const driver = createGestureDriver(clock => createGesture({ clock }))
   * driver.press()
   * driver.reset()
   * driver.tap()
   * driver.destroy()
   * ```
   */
  reset: () => void
  /**
   * Stop input permanently. Direct drivers destroy their gesture and clear the clock.
   * Platform drivers cancel contacts and leave the bound gesture to the caller.
   * @example
   * ```typescript
   * import { createGestureDriver } from '@one-touch/test-utils'
   * import { createGesture } from 'one-touch'
   * const driver = createGestureDriver(clock => createGesture({ clock }))
   * driver.tap()
   * driver.destroy()
   * ```
   */
  destroy: () => void
}
