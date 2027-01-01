import { snapToAnchors, snapToGuides } from 'one-touch/constraints'
import { createMove, createResize, createRotate } from 'one-touch/interactions'
import {
  composeTransform,
  containsPoint,
  getDistance,
  invertMatrix,
  transformPoint,
  transformRect,
} from 'one-touch/math'
import type { Point, Matrix } from 'one-touch/math'
import { clamp } from 'one-touch/physics'

/**
 * Four registration marks around the center guides, in canvas units.
 */
export const ANCHORS = [
  {
    x: 180,
    y: 170,
  },
  {
    x: 620,
    y: 170,
  },
  {
    x: 180,
    y: 390,
  },
  {
    x: 620,
    y: 390,
  },
]
/**
 * Initial image geometry in local coordinates and its placement on the canvas.
 */
export const INITIAL = {
  width: 320,
  height: 200,
  angle: 0,
  matrix: [1, 0, 0, 1, 240, 180] as Matrix,
  pivot: {
    x: 0.5,
    y: 0.5,
  },
}
/**
 * Corner and side handles as fractions of the local image size.
 */
const HANDLES = [
  [0, 0],
  [0.5, 0],
  [1, 0],
  [1, 0.5],
  [1, 1],
  [0.5, 1],
  [0, 1],
  [0, 0.5],
] as const
const move = createMove()
const snapAnchor = snapToAnchors(ANCHORS, 23)
const snapGuides = snapToGuides(
  {
    x: [400],
    y: [280],
  },
  14,
)

type Card = typeof INITIAL

function translate(card: Card, x: number, y: number): Card {
  const [a, b, c, d, e, f] = card.matrix

  return {
    ...card,
    matrix: [a, b, c, d, e + x, f + y],
  }
}

export function geometry(card: Card) {
  const { width, height, pivot, matrix } = card
  const rect = {
    x: 0,
    y: 0,
    width,
    height,
  }
  const handles = HANDLES.map(([u, v]) => ({
    x: u * width,
    y: v * height,
    edges: {
      left: u === 0,
      right: u === 1,
      top: v === 0,
      bottom: v === 1,
    },
  }))
  const center = {
    x: width / 2,
    y: height / 2,
  }
  const pin = {
    x: pivot.x * width,
    y: pivot.y * height,
  }

  return {
    rect,
    handles,
    pin,
    center: transformPoint(matrix, center),
    knob: {
      x: width / 2,
      y: -54,
    },
    bounds: transformRect(matrix, rect),
  }
}

function contain(card: Card) {
  const { bounds, knob } = geometry(card)
  const head = transformPoint(card.matrix, knob)
  const left = Math.min(bounds.x, head.x)
  const top = Math.min(bounds.y, head.y)
  const right = Math.max(bounds.x + bounds.width, head.x)
  const bottom = Math.max(bounds.y + bounds.height, head.y)

  return translate(
    card,
    clamp(0, 24 - left, 776 - right),
    clamp(0, 24 - top, 536 - bottom),
  )
}

export function moveCard(card: Card, delta: Point, snap: boolean) {
  const { rect, center } = geometry(card)
  const offset = move(rect, delta).rect
  const next = {
    x: center.x + offset.x,
    y: center.y + offset.y,
  }
  const point = snap ? snapGuides(snapAnchor(next)) : next

  return contain(translate(card, point.x - center.x, point.y - center.y))
}
export function rotateCard(card: Card, degrees: number) {
  const pivot = transformPoint(card.matrix, geometry(card).pin)
  const matrix = composeTransform(card.matrix, pivot, pivot, {
    deltaScale: 1,
    deltaRotation: degrees,
  })

  return contain({
    ...card,
    matrix,
    angle: card.angle + degrees,
  })
}
export function resizeCard(
  card: Card,
  delta: Point,
  lock: boolean,
  edges = {
    left: false,
    right: true,
    top: false,
    bottom: true,
  },
) {
  const resize = createResize({
    edges,
    minSize: {
      width: 132,
      height: 104,
    },
    maxSize: {
      width: 376,
      height: 260,
    },
    ...(lock
      ? {
          aspectRatio: card.width / card.height,
        }
      : {}),
  })
  const { rect } = resize(geometry(card).rect, delta)
  const origin = transformPoint(card.matrix, rect)
  const [a, b, c, d] = card.matrix

  return contain({
    ...card,
    width: rect.width,
    height: rect.height,
    matrix: [a, b, c, d, origin.x, origin.y],
  })
}

function beginRotation(card: Card, point: Point, pin: Point, snap: boolean) {
  const rotate = createRotate({
    center: transformPoint(card.matrix, pin),
    snapAngles: snap ? [0, 90, 180, 270] : [],
  })
  let previous = point
  let raw = card.angle

  return (next: Point) => {
    const result = rotate(previous, next, raw)

    previous = next
    raw = result.rawRotation

    return rotateCard(card, result.rotation - card.angle)
  }
}

export function beginEdit(
  card: Card,
  point: Point,
  lock: boolean,
  snap: boolean,
) {
  const { pin, handles, knob, rect } = geometry(card)
  const inverse = invertMatrix(card.matrix)
  const start = transformPoint(inverse, point)
  const hit = handles.find(handle => getDistance(handle, start) < 26)

  if (hit) {
    return (next: Point) => {
      const local = transformPoint(inverse, next)

      return resizeCard(
        card,
        {
          x: local.x - start.x,
          y: local.y - start.y,
        },
        lock,
        hit.edges,
      )
    }
  }

  if (getDistance(start, knob) < 26) {
    return beginRotation(card, point, pin, snap)
  }

  if (getDistance(start, pin) < 22) {
    return (next: Point) => {
      const p = transformPoint(inverse, next)

      return {
        ...card,
        pivot: {
          x: clamp(p.x / card.width, 0.15, 0.85),
          y: clamp(p.y / card.height, 0.15, 0.85),
        },
      }
    }
  }

  if (containsPoint(rect, start)) {
    return (next: Point) =>
      moveCard(
        card,
        {
          x: next.x - point.x,
          y: next.y - point.y,
        },
        snap,
      )
  }

  return undefined
}
