import type { TouchPoint } from 'one-touch/core'
import { INPUT_TYPE } from 'one-touch/core'
import type { Recording } from 'one-touch/devtools'
import { clamp } from 'one-touch/physics'

/**
 * Number of sample intervals in the two-second demonstration.
 */
const STEPS = 200
/**
 * Bound the interpolation cost for jumps outside the drawing area.
 */
const MAX_STAMPS = 480

export function brush(point: TouchPoint) {
  const {
    tiltX = 0,
    tiltY = 0,
    twist = 0,
    tangentialPressure = 0,
  } = point.pen ?? {}
  const size = 3 + 32 * clamp(point.pressure ?? 0.5, 0, 1)

  return {
    rx: size,
    ry: size * (0.72 - 0.56 * Math.min(1, Math.hypot(tiltX, tiltY) / 90)),
    angle: Math.atan2(tiltY, tiltX) + (twist * Math.PI) / 180,
    color: `hsl(${225 + 105 * tangentialPressure} 68% 38%)`,
  }
}
export function paint(
  context: CanvasRenderingContext2D,
  point: TouchPoint,
  previous = point,
) {
  const ctx = context
  const { rx, ry, angle, color } = brush(point)
  const dx = point.x - previous.x
  const dy = point.y - previous.y
  const count = clamp(Math.ceil((Math.hypot(dx, dy) * 2) / ry), 1, MAX_STAMPS)

  ctx.fillStyle = color
  ctx.beginPath()

  for (let i = 1; i <= count; i++) {
    const x = previous.x + (dx * i) / count
    const y = previous.y + (dy * i) / count

    ctx.moveTo(x + rx * Math.cos(angle), y + rx * Math.sin(angle))
    ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI)
  }

  ctx.fill()
}
export function penSample(): Recording['frames'] {
  return Array.from(
    {
      length: STEPS + 1,
    },
    (_, i) => {
      const progress = i / STEPS
      const phase = progress * Math.PI * 6
      const point = {
        id: 1,
        x: 86 + 788 * progress - 62 * Math.sin(phase),
        y: 250 - 132 * Math.cos(phase),
        pressure: 0.5 + 0.45 * Math.sin(phase + 1),
        pen: {
          tiltX: 48,
          tiltY: Math.round(42 * Math.cos(phase)),
          twist: Math.round(300 * progress),
          tangentialPressure: progress * 2 - 1,
        },
      }

      return {
        type: i ? INPUT_TYPE.move : INPUT_TYPE.start,
        timeStamp: i * 10,
        points: [point],
        changedPoints: [point],
      }
    },
  )
}
