import type { MiniGameTarget } from 'one-touch/miniprogram'
import { createGameCanvas, mountGameGestures } from './game.ts'
import type { GameCanvas } from './game.ts'

declare const tt: MiniGameTarget & {
  getSystemInfoSync(): {
    pixelRatio: number
    windowWidth: number
    windowHeight: number
  }
  createCanvas(): GameCanvas
  onHide(listener: () => void): void
  onShow(listener: () => void): void
}

const canvas = tt.createCanvas()
let game: ReturnType<typeof mountGameGestures> | undefined

function mountGameIfNeeded() {
  if (game) {
    return
  }

  const { pixelRatio, context, prepareFrame } = createGameCanvas(
    {
      createCanvas: () => canvas,
    },
    tt.getSystemInfoSync(),
  )

  function drawGameStatus(message: string) {
    prepareFrame()
    context.fillText(message, 20 * pixelRatio, 100 * pixelRatio)
  }

  drawGameStatus('Tap, hold or drag')
  game = mountGameGestures(tt, pixelRatio, drawGameStatus)
}

tt.onHide(() => {
  const current = game

  game = undefined
  current?.dispose()
})
tt.onShow(mountGameIfNeeded)
mountGameIfNeeded()
