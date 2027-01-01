import { createGesture } from 'one-touch'
import type { TouchEventLike } from 'one-touch'
import { createTouchHandlers } from 'one-touch/miniprogram'

interface Sample extends TouchEventLike {
  type: string
  wxs?: boolean
  offset?: number
}

function createDragSession() {
  const gesture = createGesture()

  return {
    gesture,
    handlers: createTouchHandlers(gesture),
    start(event: Sample, origin: number, base: number) {
      this.active = true
      this.origin = origin
      this.started = event.timeStamp
      this.moves = 0
      this.base = base
      this.handlers.onTouchStart(event)
    },
    move(event: Sample) {
      this.handlers.onTouchMove(event)
      this.moves++
    },
    stop() {
      this.active = false
    },
    active: false,
    base: 0,
    origin: 0,
    moves: 0,
    started: 0,
  }
}

Page({
  data: {
    visible: true,
    baseline: 0,
    previewX: 0,
    result: '',
    view: {
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
    },
  },
  nativeDrag: undefined as ReturnType<typeof createDragSession> | undefined,
  previewDrag: undefined as ReturnType<typeof createDragSession> | undefined,
  commitTransform({
    x,
    y,
    scale,
    rotation,
  }: {
    x: number
    y: number
    scale: number
    rotation: number
  }) {
    if (this.data.visible) {
      this.setData({
        view: {
          x,
          y,
          scale,
          rotation,
        },
      })
    }
  },
  onLoad() {
    this.nativeDrag = createDragSession()
    this.previewDrag = createDragSession()
  },
  sample(event: Sample) {
    const drag = event.wxs === true ? this.previewDrag : this.nativeDrag

    if (!drag || !this.data.visible) {
      return
    }

    this.trackDrag(drag, event, event.wxs === true)
  },
  trackDrag(
    drag: ReturnType<typeof createDragSession>,
    event: Sample,
    wxs: boolean,
  ) {
    const touch = event.touches[0]

    if (event.type === 'touchstart' && touch && event.touches.length === 1) {
      drag.start(
        event,
        touch.clientX,
        wxs ? this.data.previewX : this.data.baseline,
      )

      return
    }

    if (!drag.active) {
      return
    }

    if (event.type === 'touchmove' && touch && event.touches.length === 1) {
      drag.move(event)

      if (!wxs) {
        this.setData({
          baseline: drag.base + touch.clientX - drag.origin,
        })
      }

      return
    }

    this.finishDrag(drag, event, wxs)
  },
  finishDrag(
    drag: ReturnType<typeof createDragSession>,
    event: Sample,
    wxs: boolean,
  ) {
    drag.stop()
    const ended = event.type === 'touchend' && event.touches.length === 0

    if (ended) {
      drag.handlers.onTouchEnd(event)
    } else {
      drag.handlers.onTouchCancel(event)
    }

    const writes = wxs ? 1 : drag.moves + 1
    const result = `${wxs ? 'WXS' : 'setData'} · move ${drag.moves} · setData ${writes} · ${event.timeStamp - drag.started} ms`

    if (wxs) {
      this.setData({
        previewX: ended ? (event.offset ?? drag.base) : drag.base,
        result,
      })
    } else {
      this.setData({
        baseline: ended ? this.data.baseline : drag.base,
        result,
      })
    }
  },
  onHide() {
    const baseline =
      this.nativeDrag?.active === true
        ? this.nativeDrag.base
        : this.data.baseline

    for (const drag of [this.nativeDrag, this.previewDrag]) {
      if (drag) {
        drag.active = false
        drag.gesture.cancel()
      }
    }

    this.setData({
      visible: false,
      baseline,
    })
  },
  onShow() {
    if (!this.data.visible) {
      this.setData({
        visible: true,
      })
    }
  },
  onUnload() {
    this.nativeDrag?.gesture.destroy()
    this.previewDrag?.gesture.destroy()
  },
})
