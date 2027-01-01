import { createGesture } from 'one-touch'
import { createCanvasMapper } from 'one-touch/math'
import { bindMiniGame } from 'one-touch/miniprogram'
import type { MiniGameTarget } from 'one-touch/miniprogram'

type DrawingContext = {
  fillStyle: string
  font: string
  fillRect(x: number, y: number, width: number, height: number): void
  fillText(text: string, x: number, y: number): void
}

function isDrawingContext(value: unknown): value is DrawingContext {
  return (
    typeof value === 'object'
    && value !== null
    && 'fillText' in value
    && typeof value.fillText === 'function'
    && 'fillRect' in value
    && typeof value.fillRect === 'function'
    && 'fillStyle' in value
    && 'font' in value
  )
}

export interface GameCanvas {
  width: number
  height: number
  getContext(type: '2d'): unknown
}

export function createGameCanvas(
  host: { createCanvas(): GameCanvas },
  {
    pixelRatio,
    windowWidth,
    windowHeight,
  }: {
    pixelRatio: number
    windowWidth: number
    windowHeight: number
  },
) {
  const canvas = host.createCanvas()

  canvas.width = windowWidth * pixelRatio
  canvas.height = windowHeight * pixelRatio
  const drawing = canvas.getContext('2d')

  if (!isDrawingContext(drawing)) {
    throw new Error('Canvas 2D unavailable')
  }

  const context = drawing

  function prepareFrame() {
    context.fillStyle = '#e2f7f3'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = '#19334b'
    context.font = `${18 * pixelRatio}px sans-serif`
  }

  return {
    context,
    pixelRatio,
    prepareFrame,
  }
}

export function mountGameGestures(
  host: MiniGameTarget,
  pixelRatio: number,
  report: (label: string) => void = console.log,
) {
  const gesture = createGesture({
    mapPoint: createCanvasMapper({
      pixelRatio,
    }),
    onTap: ({ center }) => report(`tap ${center.x}, ${center.y}`),
    onLongPress: () => report('longPress'),
    onPan: ({ movement }) => report(`pan ${movement.x}, ${movement.y}`),
  })
  const stop = bindMiniGame(host, gesture)

  return {
    hide: gesture.cancel,
    dispose() {
      try {
        stop()
      } finally {
        gesture.destroy()
      }
    },
  }
}
