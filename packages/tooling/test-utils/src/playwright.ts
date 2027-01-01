import type { GestureInput } from '@one-touch/core'
import { createActions } from './actions.ts'
import { createTestClock } from './clock.ts'
import { PLAYWRIGHT_DEFAULTS } from './playwright/constants.ts'
import { createTransport, cleanupAfterFailure } from './playwright/transport.ts'
import type { Locator, Page } from './playwright/transport.ts'
import type { PlaywrightDriverOptions } from './playwright/types.ts'
import type { DragOptions, DriverPoint, TapOptions } from './types.ts'

/**
 * Largest delay in milliseconds that fits in a signed 32-bit host timer.
 */
const MAX_TIMER_DELAY_MS = 2147483647

export type { PlaywrightDriverOptions } from './playwright/types.ts'

/**
 * Sequential asynchronous input operations and a snapshot of active contacts.
 */
export type PlaywrightDriver = Awaited<
  ReturnType<typeof createPlaywrightDriver>
>

/**
 * Wait in the test process without changing page timers.
 * @param ms - Delay in milliseconds on the test runner clock.
 * @returns A promise resolved by the host timer.
 */
function waitForDelay(ms: number) {
  return new Promise<void>(resolve => {
    setTimeout(resolve, ms)
  })
}

/**
 * Schedule against absolute deadlines to avoid accumulating round-trip delays.
 * @param frames - Input snapshots in delivery order.
 * @param start - Logical time at the start of the action in milliseconds.
 * @param duration - Delay in milliseconds for an action with no input frames.
 * @param send - Dispatch one frame and wait for completion.
 */
async function deliverFrames(
  frames: GestureInput[],
  start: number,
  duration: number,
  send: (frame: GestureInput) => Promise<void>,
) {
  let epoch = performance.now()

  for (const [index, frame] of frames.entries()) {
    const delay = epoch + frame.timeStamp - start - performance.now()

    if (delay > 0) {
      // oxlint-disable-next-line no-await-in-loop -- Each sample has its own deadline.
      await waitForDelay(delay)
    }

    // oxlint-disable-next-line no-await-in-loop -- Contact transitions must arrive in order.
    await send(frame)

    // Exclude initial scrolling and element resolution from the hold time.
    if (index === 0) {
      epoch = performance.now()
    }
  }

  if (!frames.length && duration > 0) {
    await waitForDelay(duration)
  }
}

/**
 * Serialize operations and discard buffered snapshots after a failed dispatch.
 * @param transport - Browser connection used to dispatch and cancel frames.
 * @returns A contact model, serialized action runner and cleanup operation.
 */
function createSession(transport: Awaited<ReturnType<typeof createTransport>>) {
  // Generate snapshots synchronously and deliver them on the browser timeline.
  const frames: GestureInput[] = []
  const model = createActions(frame => frames.push(frame), createTestClock())
  let isBusy = false
  let isDestroyed = false

  /**
   * Reject overlapping actions and deliver the generated frames.
   * @param durationMs - Requested action duration in milliseconds.
   */
  async function run(action: () => void, durationMs = 0) {
    if (isDestroyed) {
      throw new Error('Driver destroyed')
    }

    if (isBusy) {
      throw new Error('Concurrent input')
    }

    // Reject delays outside the host timer range before changing contacts.
    if (durationMs > MAX_TIMER_DELAY_MS) {
      throw new RangeError('Playwright duration too large')
    }

    isBusy = true
    const start = model.clock.getTime()

    try {
      action()

      try {
        const duration = model.clock.getTime() - start

        await deliverFrames(frames, start, duration, transport.send)
      } catch (error) {
        model.reset()

        await cleanupAfterFailure(transport.abort)

        throw error
      }
    } finally {
      frames.length = 0
      isBusy = false
    }
  }

  async function close() {
    isDestroyed = true
    model.destroy()
    await transport.close()
  }

  async function destroy() {
    if (isDestroyed) {
      return
    }

    if (isBusy) {
      throw new Error('Concurrent input')
    }

    try {
      if (!transport.isPageClosed()) {
        await run(model.cancel)
      }
    } catch (error) {
      await cleanupAfterFailure(close)

      throw error
    }

    await close()
  }

  return {
    model,
    run,
    destroy,
  }
}

/**
 * Drive a main-document locator without replacing page timers. Await each
 * operation and destroy the driver before closing the page.
 * @param locator - Playwright locator resolved on the first press of each gesture.
 * @param settings - Input delivery and coordinate origin.
 * @returns A driver that owns its contacts and optional CDP session.
 * @example
 * ```typescript
 * import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
 * import type { Page } from '@playwright/test'
 * declare const page: Page
 * const driver = await createPlaywrightDriver(page.locator('#surface'))
 * try {
 *   await driver.press({ x: 40, y: 50 })
 *   await driver.release()
 * } finally {
 *   await driver.destroy()
 * }
 * ```
 */
export async function createPlaywrightDriver<TPage extends Page<TPage>>(
  locator: Locator<TPage>,
  settings: PlaywrightDriverOptions = {},
) {
  const transport = await createTransport(
    locator,
    settings.mode ?? PLAYWRIGHT_DEFAULTS.mode,
    settings.coordinates ?? PLAYWRIGHT_DEFAULTS.coordinates,
  )
  const { model, run, destroy } = createSession(transport)

  return {
    /**
     * Snapshot of active contacts in driver coordinates, empty when idle.
     */
    get points() {
      return model.points
    },
    /**
     * Start one or more contacts in a single frame.
     * @param point - New contacts in CSS pixels. The default is contact 1 at (0, 0).
     * @returns A promise that resolves when the initial contact frame has been delivered.
     * @example
     * ```typescript
     * import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
     * import type { Page } from '@playwright/test'
     * declare const page: Page
     * const driver = await createPlaywrightDriver(page.locator('#surface'))
     * await driver.press({ x: 20, y: 30 })
     * await driver.release()
     * await driver.destroy()
     * ```
     */
    press(point?: DriverPoint | readonly DriverPoint[]) {
      return run(() => model.press(point))
    },
    /**
     * Update one or more active contacts in a single frame.
     * @param point - New positions by contact ID. Omitted coordinates default to zero.
     * @returns A promise that resolves when all changed contacts have been dispatched.
     * @example
     * ```typescript
     * import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
     * import type { Page } from '@playwright/test'
     * declare const page: Page
     * const driver = await createPlaywrightDriver(page.locator('#surface'))
     * await driver.press({ x: 10, y: 20 })
     * await driver.move({ x: 40, y: 20 })
     * await driver.release()
     * await driver.destroy()
     * ```
     */
    move(point: DriverPoint | readonly DriverPoint[]) {
      return run(() => model.move(point))
    },
    /**
     * Lift the selected contacts at their last positions.
     * @param id - Active identifiers to lift. Defaults to contact 1.
     * @returns A promise that resolves when the selected contacts have been lifted.
     * @example
     * ```typescript
     * import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
     * import type { Page } from '@playwright/test'
     * declare const page: Page
     * const driver = await createPlaywrightDriver(page.locator('#surface'))
     * await driver.press([{ id: 1, x: 10 }, { id: 2, x: 40 }])
     * await driver.release(1) // Contact 2 remains active.
     * await driver.release(2)
     * await driver.destroy()
     * ```
     */
    release: (id?: number | readonly number[]) => run(() => model.release(id)),
    /**
     * Wait in real time without dispatching input or replacing page timers.
     * @param ms - Finite, nonnegative duration in milliseconds.
     * @returns A promise that resolves when the requested delay has elapsed.
     * @example
     * ```typescript
     * import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
     * import type { Page } from '@playwright/test'
     * declare const page: Page
     * const driver = await createPlaywrightDriver(page.locator('#surface'))
     * await driver.press()
     * await driver.advance(600)
     * await driver.release()
     * await driver.destroy()
     * ```
     */
    advance: (ms: number) => run(() => model.advance(ms), ms),
    /**
     * Press and release one contact.
     * @param options - Contact and hold duration in milliseconds (default 10).
     * @returns A promise that resolves when both press and release have been delivered.
     * @example
     * ```typescript
     * import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
     * import type { Page } from '@playwright/test'
     * declare const page: Page
     * const driver = await createPlaywrightDriver(page.locator('#surface'))
     * await driver.tap({ x: 20, y: 30, duration: 50 })
     * await driver.destroy()
     * ```
     */
    tap(options?: TapOptions) {
      return run(() => model.tap(options), options?.duration)
    },
    /**
     * Press, move in a straight line and release one contact.
     * @param options - Endpoints and timing. Defaults to 10 moves over 200 milliseconds.
     * @returns A promise that resolves when the full motion and release have been delivered.
     * @example
     * ```typescript
     * import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
     * import type { Page } from '@playwright/test'
     * declare const page: Page
     * const driver = await createPlaywrightDriver(page.locator('#surface'))
     * await driver.drag({ from: { x: 10, y: 20 }, to: { x: 80, y: 20 } })
     * await driver.destroy()
     * ```
     */
    drag(options: DragOptions) {
      return run(() => model.drag(options), options.duration)
    },
    /**
     * Cancel all active contacts in one frame. Idle drivers send no input.
     * @returns A promise that resolves when any active contacts have been cancelled.
     * @example
     * ```typescript
     * import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
     * import type { Page } from '@playwright/test'
     * declare const page: Page
     * const driver = await createPlaywrightDriver(page.locator('#surface'))
     * await driver.press()
     * await driver.cancel()
     * await driver.destroy()
     * ```
     */
    cancel: () => run(model.cancel),
    /**
     * Cancel all active contacts, just like cancel(). The driver remains reusable.
     * @returns A promise that resolves when the driver is ready for another gesture.
     * @example
     * ```typescript
     * import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
     * import type { Page } from '@playwright/test'
     * declare const page: Page
     * const driver = await createPlaywrightDriver(page.locator('#surface'))
     * await driver.press()
     * await driver.reset()
     * await driver.tap()
     * await driver.destroy()
     * ```
     */
    reset: () => run(model.cancel),
    /**
     * Cancel active input on an open page and close any owned CDP session.
     * Await the last operation before destroying the driver. Repeated calls are safe.
     * @returns A promise that resolves when the transport has closed.
     * @example
     * ```typescript
     * import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
     * import type { Page } from '@playwright/test'
     * declare const page: Page
     * const driver = await createPlaywrightDriver(page.locator('#surface'))
     * await driver.tap()
     * await driver.destroy()
     * ```
     */
    destroy,
  }
}
