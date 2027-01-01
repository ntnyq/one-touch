import { createGameCanvas, mountGameGestures } from './game.ts'

const windowInfo = wx.getWindowInfo()
const { pixelRatio, context, prepareFrame } = createGameCanvas(wx, windowInfo)
const sdk = wx.getAppBaseInfo().SDKVersion
let taps = 0

let pending: number | undefined
let message = 'Tap, hold or drag'

function reportGesture(label: string) {
  message = label

  if (label.startsWith('tap ')) {
    taps++
  }

  pending ??= requestAnimationFrame(drawGameStatus)
}

function drawGameStatus() {
  pending = undefined
  prepareFrame()
  context.fillText('OneTouch · Mini Game', 24 * pixelRatio, 100 * pixelRatio)
  context.fillText(
    `SDK ${sdk} · DPR ${pixelRatio} · Taps ${taps}`,
    24 * pixelRatio,
    144 * pixelRatio,
  )
  context.fillText(message, 24 * pixelRatio, 200 * pixelRatio)
}

drawGameStatus()
const surface = mountGameGestures(wx, pixelRatio, reportGesture)

wx.onHide(surface.hide)

export function unload() {
  if (pending !== undefined) {
    cancelAnimationFrame(pending)
    pending = undefined
  }

  wx.offHide(surface.hide)
  surface.dispose()
}
