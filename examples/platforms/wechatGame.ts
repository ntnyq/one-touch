import { mountGame } from './game.ts'

const { pixelRatio, windowWidth, windowHeight } = wx.getWindowInfo()
const canvas = wx.createCanvas()

canvas.width = windowWidth * pixelRatio
canvas.height = windowHeight * pixelRatio

type DrawingContext = {
  fillStyle: string
  font: string
  fillRect(x: number, y: number, width: number, height: number): void
  fillText(text: string, x: number, y: number): void
}

function isContext(value: unknown): value is DrawingContext {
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

const drawing: unknown = canvas.getContext('2d')

if (!isContext(drawing)) {
  throw new Error('Canvas 2D unavailable')
}

const context = drawing
const sdk = wx.getAppBaseInfo().SDKVersion
let taps = 0

let pending: number | undefined
let message = 'Tap, hold or drag'

function report(label: string) {
  message = label

  if (label.startsWith('tap ')) {
    taps++
  }

  pending ??= requestAnimationFrame(draw)
}

function draw() {
  pending = undefined
  context.fillStyle = '#e2f7f3'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#19334b'
  context.font = `${18 * pixelRatio}px sans-serif`
  context.fillText('OneTouch · Mini Game', 24 * pixelRatio, 100 * pixelRatio)
  context.fillText(
    `SDK ${sdk} · DPR ${pixelRatio} · Taps ${taps}`,
    24 * pixelRatio,
    144 * pixelRatio,
  )
  context.fillText(message, 24 * pixelRatio, 200 * pixelRatio)
}

draw()
const surface = mountGame(wx, pixelRatio, report)

wx.onHide(surface.hide)

export function unload() {
  if (pending !== undefined) {
    cancelAnimationFrame(pending)
    pending = undefined
  }

  wx.offHide(surface.hide)
  surface.dispose()
}
