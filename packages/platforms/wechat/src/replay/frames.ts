import { INPUT_TYPE } from '@one-touch/core'
import type { GestureInput, InputType, TouchPoint } from '@one-touch/core'
import { TOUCH_EVENT } from '../constants.ts'
import type { Touch } from '../types.ts'

/**
 * Accept native input or a version-one recording produced by the devtools recorder.
 */
export type ReplaySource =
  | readonly Touch[]
  | {
      /**
       * Recording format version. Only version one is supported.
       */
      readonly version: number
      /**
       * Normalized input frames without raw platform events.
       */
      readonly frames: readonly Omit<GestureInput, 'rawEvent'>[]
    }

/**
 * Translate recorded viewport coordinates without mutating the original recording.
 * @param point - Recorded identifier and viewport position.
 * @returns A native contact with client coordinates in pixels.
 */
function toTouch({ id, x, y }: TouchPoint) {
  return {
    identifier: id,
    clientX: x,
    clientY: y,
  }
}

/**
 * Reject duplicate contacts and non-finite samples before running either engine.
 * @param list - Active or changed contacts for one replay frame.
 * @returns A dense array of contacts with unique identifiers.
 */
function contacts(list: Touch['touches']) {
  const points = Array.from(list)
  const seen = new Set<number>()

  for (const { identifier, clientX, clientY } of points) {
    if (
      seen.has(identifier)
      || ![identifier, clientX, clientY].every(Number.isFinite)
    ) {
      throw new RangeError('Invalid replay contact')
    }

    seen.add(identifier)
  }

  return points
}

/**
 * Convert both input formats into dense native arrays with nondecreasing timestamps.
 * @param source - Versioned recording or native touch sequence.
 * @returns Validated native frames in nondecreasing timestamp order.
 */
export function readFrames(
  source: ReplaySource,
): (Touch & { phase: InputType; isHandoff: boolean })[] {
  if ('version' in source && source.version !== 1) {
    throw new RangeError('Unsupported recording version')
  }

  const frames =
    'version' in source
      ? source.frames.map(frame => ({
          type: TOUCH_EVENT[frame.type],
          isHandoff: frame.isHandoff === true,
          timeStamp: frame.timeStamp,
          touches: frame.points.map(toTouch),
          changedTouches: frame.changedPoints.map(toTouch),
        }))
      : source
  let last = 0

  return frames.map(frame => {
    const { type, timeStamp, touches, changedTouches } = frame
    const phase = Object.values(INPUT_TYPE).find(
      key => TOUCH_EVENT[key] === type,
    )

    if (
      !Number.isFinite(timeStamp)
      || timeStamp < last
      || phase === undefined
    ) {
      throw new RangeError('Invalid replay phase or timestamp')
    }

    last = timeStamp

    return {
      type,
      timeStamp,
      phase,
      isHandoff: 'isHandoff' in frame && frame.isHandoff,
      touches: contacts(touches),
      changedTouches: contacts(changedTouches),
    }
  })
}
