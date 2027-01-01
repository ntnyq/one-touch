import type { GestureInstance } from '@one-touch/core'
import { createLogicalClock } from '@one-touch/manager'
import type { GestureClock } from '@one-touch/manager'
import { destroyAfterFailure } from './cleanup.ts'
import { readFrames } from './recorder.ts'
import type { Recording, ReplayOptions } from './types.ts'

/**
 * Largest delay in milliseconds that fits in a signed 32-bit host timer.
 */
const MAX_TIMER_DELAY_MS = 2147483647

/**
 * Pace execution without scaling timestamps.
 * @param delay - Real milliseconds to wait.
 * @returns Completion of the host timer.
 */
function waitForPlayback(delay: number) {
  if (delay === 0) {
    return Promise.resolve()
  }

  if (delay > MAX_TIMER_DELAY_MS) {
    throw new RangeError('Replay delay too large')
  }

  return new Promise<void>(resolve => {
    setTimeout(resolve, delay)
  })
}

/**
 * Feed a fresh manager using a shared logical clock and destroy it after playback.
 * @param recording - Versioned capture or its JSON string, with monotonic millisecond offsets.
 * @param create - Factory forwarding the clock to the manager.
 * @param options - Optional wall-clock pacing.
 * @returns Completion after pending confirmations for finished sessions.
 * @example
 * ```typescript
 * import { replay } from 'one-touch/devtools'
 * import { createGesture } from 'one-touch'
 * await replay({version:1,frames:[]}, clock => createGesture({clock,onTap:console.log}))
 * ```
 */
export async function replay(
  recording: Recording | string,
  create: (clock: GestureClock) => GestureInstance,
  { speed }: ReplayOptions = {},
) {
  if (speed !== undefined && (!Number.isFinite(speed) || speed <= 0)) {
    throw new RangeError('Invalid replay speed')
  }

  const frames = readFrames(recording)
  const { clock, advanceTo } = createLogicalClock()

  /**
   * Advance the replay clock with optional playback delays.
   */
  async function advanceReplayClock(target?: number) {
    for (const delay of advanceTo(target)) {
      if (speed !== undefined) {
        // oxlint-disable-next-line no-await-in-loop -- Wait before resuming each deadline.
        await waitForPlayback(delay / speed)
      }
    }
  }

  const gesture = create(clock)

  try {
    for (const frame of frames) {
      // oxlint-disable-next-line no-await-in-loop -- Frame callbacks schedule work before the next input.
      await advanceReplayClock(frame.timeStamp)
      gesture.feed(frame)
    }

    // A truncated hold must not fire past the last recorded sample.
    if (frames.length && !gesture.getState()) {
      await advanceReplayClock()
    }
  } catch (error) {
    destroyAfterFailure(gesture)

    throw error
  }

  gesture.destroy()
}
