/**
 * Small drag that crosses the default threshold on the second move.
 */
export const SAMPLE_RECORDING_JSON = JSON.stringify({
  version: 1,
  frames: [0, 5, 12, 35, 65, 65].map((x, i) => {
    const points = [
      {
        id: 1,
        x,
        y: Math.sin(i) * 4,
      },
    ]

    return {
      type: ['start', 'move', 'move', 'move', 'move', 'end'][i],
      timeStamp: i * 40,
      points: i === 5 ? [] : points,
      changedPoints: points,
    }
  }),
})
/**
 * Adjustable ranges for the additional recognizers.
 */
export const RECOGNIZER_CONTROLS = [
  {
    key: 'pinch',
    label: 'pinchRatio',
    max: 1,
    step: 0.01,
    unit: '×',
  },
  {
    key: 'rotate',
    label: 'rotation',
    max: 90,
    step: 1,
    unit: '°',
  },
  {
    key: 'swipe',
    label: 'speed',
    max: 3,
    step: 0.01,
    unit: 'px/ms',
  },
] as const

/**
 * Maximum frame count and total contact samples per recording.
 */
export const RECORDING_LIMIT = 50000
/**
 * Reference pan threshold in CSS pixels.
 */
export const BASELINE_PAN_THRESHOLD = 8
/**
 * Reference long press delay in milliseconds.
 */
export const DEFAULT_LONG_PRESS_DELAY = 500
