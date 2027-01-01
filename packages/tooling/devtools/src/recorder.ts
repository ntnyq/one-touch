import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame, TouchPoint } from '@one-touch/core'
import { RECORDING_VERSION } from './constants.ts'
import type { Recording } from './types.ts'

/**
 * Narrow parsed JSON before reading individual fields.
 * @param value - Untrusted JSON value.
 * @returns Whether property access is safe.
 */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/**
 * Accept only JSON-safe numeric values.
 * @param value - Contact field or timestamp.
 * @returns Whether the value is a finite number.
 */
function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/**
 * Check a serialized phase against the core input vocabulary.
 * @param value - Phase from a JSON snapshot.
 * @returns Whether core accepts this phase.
 */
function isPhase(value: unknown): value is GestureFrame['type'] {
  return Object.values(INPUT_TYPE).some(type => type === value)
}

/**
 * Copy only numeric contact data, dropping any adapter-specific properties.
 * @param point - Active or changed contact.
 * @returns An independent JSON-safe contact.
 */
function copyPoint(point: unknown): TouchPoint {
  if (!isObject(point)) {
    throw new RangeError('Invalid recorded contact')
  }

  const { id, x, y, pressure, pen } = point

  if (
    !isFiniteNumber(id)
    || !isFiniteNumber(x)
    || !isFiniteNumber(y)
    || (pressure !== undefined && !isFiniteNumber(pressure))
  ) {
    throw new RangeError('Invalid recorded contact')
  }

  const contact = {
    id,
    x,
    y,
    ...(pressure === undefined
      ? {}
      : {
          pressure,
        }),
  }

  if (pen === undefined) {
    return contact
  }

  return {
    ...contact,
    ...copyPen(pen),
  }
}

/**
 * Validate each pen axis and strip additional platform fields.
 * @param pen - Untrusted pen snapshot.
 * @returns Detached orientation and barrel pressure.
 */
function copyPen(pen: unknown) {
  if (!isObject(pen)) {
    throw new RangeError('Invalid recorded pen')
  }

  const { tiltX, tiltY, twist, tangentialPressure } = pen

  if (
    !isFiniteNumber(tiltX)
    || !isFiniteNumber(tiltY)
    || !isFiniteNumber(twist)
    || !isFiniteNumber(tangentialPressure)
  ) {
    throw new RangeError('Invalid recorded pen')
  }

  return {
    pen: {
      tiltX,
      tiltY,
      twist,
      tangentialPressure,
    },
  }
}

/**
 * Validate and isolate a snapshot before storing it or passing it to a plugin.
 * @param frame - Recorded or live input.
 * @param timeStamp - Offset from the start in milliseconds.
 * @returns A snapshot without native or derived fields.
 */
function copyFrame(frame: unknown, timeStamp: number) {
  if (
    !isObject(frame)
    || !isPhase(frame['type'])
    || !Number.isFinite(timeStamp)
    || timeStamp < 0
    || !Array.isArray(frame['points'])
    || !Array.isArray(frame['changedPoints'])
  ) {
    throw new RangeError('Invalid recorded frame')
  }

  return {
    type: frame['type'],
    ...(frame['isHandoff'] === true
      ? {
          isHandoff: true,
        }
      : {}),
    timeStamp,
    points: frame['points'].map(copyPoint),
    changedPoints: frame['changedPoints'].map(copyPoint),
  }
}

/**
 * Collect accepted input frames across sessions until stopped.
 * @returns Independent capture controls and an onInput callback.
 * @example
 * ```typescript
 * import { createRecorder } from 'one-touch/devtools'
 * import { createGesture } from 'one-touch'
 * const recorder = createRecorder()
 * const gesture = createGesture({ onInput: recorder.onInput })
 * recorder.start()
 * gesture.feed({ type:'start', timeStamp:12, points:[{id:1,x:0,y:0}], changedPoints:[] })
 * recorder.stop().frames[0]?.timeStamp // 0
 * ```
 */
export function createRecorder() {
  let frames: Recording['frames'][number][] = []
  let startTime: number | undefined
  let isRecording = false

  function onInput(frame: GestureFrame) {
    if (!isRecording || (startTime === undefined && !frame.isFirst)) {
      return
    }

    const base = startTime ?? frame.timeStamp
    const offset = Math.max(
      frames[frames.length - 1]?.timeStamp ?? 0,
      frame.timeStamp - base,
    )

    frames.push(copyFrame(frame, offset))
    startTime = base
  }

  return {
    /**
     * Begin a fresh capture at the next session boundary.
     * @example
     * ```typescript
     * import { createRecorder } from 'one-touch/devtools'
     * createRecorder().start()
     * ```
     */
    start() {
      frames = []
      startTime = undefined
      isRecording = true
    },
    /**
     * Append an accepted frame while recording.
     * @param frame - Core frame passed by the input subscription.
     * @example
     * ```typescript
     * import { createRecorder } from 'one-touch/devtools'
     * import { createGesture } from 'one-touch'
     * const recorder = createRecorder()
     * recorder.start()
     * createGesture({ onInput: recorder.onInput })
     * ```
     */
    onInput,
    /**
     * Stop capture without synthesizing a release.
     * @returns The completed capture, reusable after the next start.
     * @example
     * ```typescript
     * import { createRecorder } from 'one-touch/devtools'
     * createRecorder().stop().frames.length // 0
     * ```
     */
    stop(): Recording {
      isRecording = false

      return {
        version: RECORDING_VERSION,
        frames,
      }
    },
  }
}

/**
 * Decode and copy every frame before starting playback.
 * @param source - Recording object or its serialized JSON.
 * @returns Validated relative input snapshots.
 */
export function readFrames(source: Recording | string): Recording['frames'] {
  const data: unknown = typeof source === 'string' ? JSON.parse(source) : source

  if (
    !isObject(data)
    || data['version'] !== RECORDING_VERSION
    || !Array.isArray(data['frames'])
  ) {
    throw new RangeError('Unsupported recording')
  }

  let previous = 0

  return data['frames'].map((frame: unknown, index) => {
    if (
      !isObject(frame)
      || !isFiniteNumber(frame['timeStamp'])
      || frame['timeStamp'] < previous
      || (index === 0 && frame['timeStamp'] !== 0)
    ) {
      throw new RangeError('Invalid recording timestamp')
    }

    previous = frame['timeStamp']

    return copyFrame(frame, frame['timeStamp'])
  })
}
