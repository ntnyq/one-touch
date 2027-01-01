import type { replayRecording } from '../../../../examples/vanilla/inspect.ts'

/**
 * Result of replaying a recording with one recognizer configuration.
 */
export type ReplayResult = ReturnType<typeof replayRecording>

/**
 * Validated input frames used by the trace plot.
 */
export type RecordingFrames = ReplayResult['recording']['frames']

/**
 * Contact coordinates in the SVG view box.
 */
export interface TracePlotPoint {
  id: number
  x: number
  y: number
}
