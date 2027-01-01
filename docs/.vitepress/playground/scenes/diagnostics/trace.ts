import { INPUT_TYPE } from 'one-touch/core'
import type { Recording } from 'one-touch/devtools'

/**
 * Recorded offsets in milliseconds and CSS pixels. The last point is a release.
 */
const SAMPLES = {
  traceReverse: [
    [0, 0, 0],
    [40, 5, 0],
    [80, 14, 0],
    [120, 50, 0],
    [160, 120, 0],
    [200, 168, 0],
    [240, 130, 0],
    [280, 67, 0],
    [300, 55, 0],
  ],
  traceDiagonal: [
    [0, 0, 0],
    [50, 6, 0],
    [100, 16, 3],
    [150, 26, 17],
    [200, 33, 42],
    [250, 40, 75],
    [300, 44, 90],
    [330, 45, 94],
  ],
  tracePause: [
    [0, 0, 0],
    [30, 4, 0],
    [60, 12, 0],
    [90, 48, 0],
    [130, 102, 0],
    [180, 160, 0],
    [260, 160, 0],
    [420, 160, 0],
  ],
  traceSlow: [
    [0, 0, 0],
    [90, 1, 0],
    [180, 3, 0],
    [270, 5, 0],
    [360, 7, 0],
    [450, 9, 0],
    [500, 22, 0],
    [550, 54, 0],
    [600, 110, 0],
    [630, 159, 0],
  ],
  traceHold: [
    [0, 0, 0],
    [120, 2, 0],
    [310, 4, 0],
    [350, 12, 0],
    [390, 34, 0],
    [440, 84, 0],
    [490, 160, 0],
    [520, 176, 0],
  ],
} as const

export type Example = keyof typeof SAMPLES
export function sample(name: Example): Recording {
  const points = SAMPLES[name]

  return {
    version: 1,
    frames: points.map(([timeStamp, x, y], i) => {
      const point = {
        id: 1,
        x: 32 + x,
        y: (name === 'traceDiagonal' ? 25 : 70) + y,
      }
      const last = i === points.length - 1
      const phase = i ? INPUT_TYPE.move : INPUT_TYPE.start

      return {
        timeStamp,
        type: last ? INPUT_TYPE.end : phase,
        points: last ? [] : [point],
        changedPoints: [point],
      }
    }),
  }
}
