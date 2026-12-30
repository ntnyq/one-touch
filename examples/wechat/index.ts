import { createGesture } from 'one-touch'
import { createTouchHandlers } from 'one-touch/miniprogram'

function createSurface(report: (result: string) => void) {
  const gesture = createGesture({
    onTap: () => report('tap'),
    onLongPress: () => report('longPress'),
    onTransform({ matrix }) {
      report(matrix.map(value => value.toFixed(2)).join(' '))
    },
  })

  return {
    gesture,
    handlers: createTouchHandlers(gesture),
  }
}

Page({
  data: {
    result: 'Ready',
    sdk: '',
    taps: 0,
    holds: 0,
  },
  surface: undefined as ReturnType<typeof createSurface> | undefined,
  onLoad() {
    this.setData({
      sdk: wx.getAppBaseInfo().SDKVersion,
    })
    this.surface = createSurface(result => {
      this.setData({
        result,
        taps: this.data.taps + Number(result === 'tap'),
        holds: this.data.holds + Number(result === 'longPress'),
      })
    })
  },
  start(event: WechatMiniprogram.Touch) {
    this.surface?.handlers.onTouchStart(event)
  },
  move(event: WechatMiniprogram.Touch) {
    this.surface?.handlers.onTouchMove(event)
  },
  end(event: WechatMiniprogram.Touch) {
    this.surface?.handlers.onTouchEnd(event)
  },
  cancel(event: WechatMiniprogram.Touch) {
    this.surface?.handlers.onTouchCancel(event)
  },
  onHide() {
    this.surface?.gesture.cancel()
  },
  onUnload() {
    this.surface?.gesture.destroy()
  },
})
