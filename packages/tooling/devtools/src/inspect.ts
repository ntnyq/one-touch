import type { GestureInstance } from '@one-touch/core'
import { createLogicalClock } from '@one-touch/manager'
import type { GestureClock, GestureTrace } from '@one-touch/manager'
import { destroyAfterFailure } from './cleanup.ts'
import { readFrames } from './recorder.ts'
import type { Recording } from './types.ts'

/**
 * Index dispatches by input frame so seeking does not rerun recognizers.
 * Timers due before input precede its trace. A completed recording includes
 * deferred events on the final step, excluding teardown.
 * @param recording - Recorded input or serialized JSON.
 * @param create - Fresh instance using the supplied clock and trace callback.
 * @returns Validated frames paired with their ordered trace entries.
 * @example
 * ```typescript
 * import {createGesture} from 'one-touch'
 * import {inspectRecording} from 'one-touch/devtools'
 * const steps=inspectRecording({version:1,frames:[]},options=>createGesture(options))
 * steps.length // 0
 * ```
 */
export function inspectRecording(
  recording: Recording | string,
  create: (options: {
    /**
     * Logical recording time in milliseconds.
     */
    clock: GestureClock
    /**
     * Forward manager notifications to the current step.
     */
    trace: (entry: GestureTrace) => void
  }) => GestureInstance,
) {
  const frames = readFrames(recording)
  const { clock, advanceTo } = createLogicalClock()
  let entries: GestureTrace[] = []
  const gesture = create({
    clock,
    trace: entry => entries.push(entry),
  })

  /**
   * Replay each frame and associate it with its trace entries.
   */
  function collectFrameTraces() {
    return frames.map((frame, index) => {
      entries = []
      Array.from(advanceTo(frame.timeStamp))
      gesture.feed(frame)

      if (index === frames.length - 1 && !gesture.getState()) {
        Array.from(advanceTo())
      }

      return {
        frame,
        entries,
      }
    })
  }

  let steps: ReturnType<typeof collectFrameTraces>

  try {
    steps = collectFrameTraces()
  } catch (error) {
    destroyAfterFailure(gesture)

    throw error
  }

  entries = []
  gesture.destroy()

  return steps
}
