import type { Point } from 'one-touch'
import { createStroke, getStrokeOutline, replayStroke } from 'one-touch/ink'
import type { InkSample, StrokePoint } from 'one-touch/ink'
import { resamplePath } from 'one-touch/path'

/**
 * Distance in drawing units between adjacent samples of the demonstration.
 */
const SPACING = 8
/**
 * Time in milliseconds between samples in the built-in sketch.
 */
const INTERVAL_MS = 9
/**
 * Show a dot for at least one frame when playing a sequence of taps.
 */
const MIN_DURATION_MS = 50

export type Stroke = ReturnType<typeof makeStroke>

function outline(points: StrokePoint[]) {
  return getStrokeOutline(points)
    .map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`)
    .join(' ')
}

export function makeStroke(
  samples: InkSample[],
  maxWidth: number,
  color = 'var(--accent)',
) {
  const points = createStroke(samples, {
    minWidth: 2,
    maxWidth,
  })

  return {
    points,
    duration: Math.max(
      MIN_DURATION_MS,
      Math.round((points.at(-1)?.time ?? 0) - (points[0]?.time ?? 0)),
    ),
    color,
    polygon: outline(points),
  }
}

export function replayDrawing(strokes: Stroke[], time: number) {
  const visible = []
  let remaining = time

  for (const stroke of strokes) {
    if (remaining < stroke.duration) {
      visible.push({
        ...stroke,
        polygon: outline(replayStroke(stroke.points, remaining)),
      })
      break
    }

    visible.push(stroke)
    remaining -= stroke.duration
  }

  return visible
}

function sketch(path: Point[], color: string, width: number) {
  const points = resamplePath(path, SPACING)

  return makeStroke(
    points.map((point, i) => ({
      x: point.x,
      y: point.y,
      time: i * INTERVAL_MS,
      pressure: Math.sin((Math.PI * i) / (points.length - 1)),
    })),
    width,
    color,
  )
}

function sketchSun() {
  const sun = Array.from(
    {
      length: 49,
    },
    (_, i) => {
      const angle = (Math.PI * i) / 24

      return {
        x: 635 + 71 * Math.cos(angle),
        y: 149 + 71 * Math.sin(angle),
      }
    },
  )

  return sketch(sun, 'var(--copper)', 24)
}

function sketchLine(
  points: [number, number][],
  width = 24,
  color = 'var(--accent)',
) {
  return sketch(
    points.map(([x, y]) => ({
      x,
      y,
    })),
    color,
    width,
  )
}

function sketchRidges() {
  return [
    sketchLine([
      [109, 310],
      [253, 174],
      [305, 224],
      [431, 80],
      [505, 178],
      [522, 168],
      [673, 318],
    ]),
    sketchLine(
      [
        [304, 223],
        [345, 262],
        [390, 213],
        [478, 305],
      ],
      15,
    ),
    sketchLine(
      [
        [368, 154],
        [409, 139],
        [435, 162],
        [458, 143],
        [490, 159],
      ],
      12,
    ),
    sketchLine([
      [614, 259],
      [659, 229],
      [681, 248],
      [736, 204],
      [855, 311],
    ]),
  ]
}

export function createInkSample() {
  return [
    sketchSun(),
    ...sketchRidges(),
    sketchLine(
      [
        [90, 324],
        [359, 319],
        [547, 328],
        [865, 321],
      ],
      19,
      'var(--reference)',
    ),
    sketchLine(
      [
        [245, 357],
        [685, 352],
        [521, 373],
        [349, 378],
      ],
      19,
      'var(--reference)',
    ),
    sketchLine(
      [
        [410, 406],
        [589, 401],
        [487, 428],
      ],
      19,
      'var(--reference)',
    ),
  ]
}
