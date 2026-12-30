import type { GestureInstance } from '@one-touch/core'
import { createActions } from './actions.ts'
import { createTestClock } from './clock.ts'
import type { TestClock } from './types.ts'

/**
 * Own a fresh gesture session and synchronously feed normalized frames.
 * @param create - Factory forwarding the supplied clock to the gesture.
 * @returns The concrete gesture and its input controls.
 * @example
 * ```typescript
 * import { createGestureDriver } from '@one-touch/test-utils'
 * import { createGesture } from 'one-touch'
 * const driver = createGestureDriver(clock => createGesture({clock,onTap: console.log}))
 * driver.tap()
 * driver.destroy()
 * ```
 */
export function createGestureDriver<G extends GestureInstance>(
  create: (clock: TestClock) => G,
) {
  const clock = createTestClock()
  const gesture = create(clock)
  const actions = createActions(input => gesture.feed(input), clock, gesture)

  return Object.assign(actions, {
    /**
     * Gesture instance created by the factory and destroyed with the driver.
     */
    gesture,
  })
}
