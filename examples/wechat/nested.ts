import { createPanTrace } from './panTrace.ts'

type Transfer = {
  axis: 'x' | 'y'
  delta: number
  reason: 'direction' | 'edge'
}

type Frame = {
  timeStamp: number
  view?: { x: number; y: number }
  handoff?: Transfer
}

function hasReplay(child: unknown): child is {
  replayPan(trace: ReturnType<typeof createPanTrace>): Frame[]
} {
  return (
    typeof child === 'object'
    && child !== null
    && 'replayPan' in child
    && typeof child.replayPan === 'function'
  )
}

Page({
  data: {
    horizontal: false,
    js: false,
    top: 0,
    status: '等待拖动',
    rows: [] as string[],
  },
  toggleAxis() {
    this.setData({
      horizontal: !this.data.horizontal,
      rows: [],
    })
  },
  toggleMode() {
    this.setData({
      js: !this.data.js,
      rows: [],
    })
  },
  onHandoff(event: WechatMiniprogram.CustomEvent<Transfer>) {
    const { axis, delta, reason } = event.detail
    const top = axis === 'y' ? this.data.top - delta : this.data.top

    this.setData({
      top: Math.min(240, Math.max(0, top)),
      status: `${reason === 'edge' ? '到达边界' : '方向移交'} · ${axis} ${delta.toFixed(1)} px`,
    })
  },
  onScroll(event: WechatMiniprogram.ScrollViewScroll) {
    this.data.top = event.detail.scrollTop
  },
  replay() {
    const child = this.selectComponent('#child')

    if (!hasReplay(child)) {
      return
    }

    const results = child.replayPan(createPanTrace())

    this.setData({
      rows: results.map(({ timeStamp, view, handoff }) => {
        const position = view ? `(${view.x}, ${view.y})` : '—'
        const delta = handoff ? `${handoff.axis} ${handoff.delta}` : '—'

        return `${timeStamp} ms · 子位置 ${position} · 移交 ${delta}`
      }),
    })
  },
})
