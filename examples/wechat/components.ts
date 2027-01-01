function formatGestureEvent(event: WechatMiniprogram.CustomEvent) {
  return `${event.type} ${JSON.stringify(event.detail)}`
}

Page({
  data: {
    result: '等待手势',
    mounted: true,
    disabled: false,
    emitMove: false,
    modes: ['auto', 'wxs', 'js', 'worklet'],
    mode: 0,
    gestures: ['transform', 'pan', 'pinch', 'rotate', 'swipe'],
    gesture: 0,
    moves: 0,
    inertia: true,
    rebound: 36,
    snap: true,
    stops: [0, 80, 160],
    skyline: false,
  },
  onLoad() {
    if (this.route === 'skyline') {
      this.setData({
        skyline: true,
        modes: ['auto', 'worklet', 'js'],
      })
    }
  },
  toggleInertia() {
    this.setData({
      inertia: !this.data.inertia,
    })
  },
  toggleRebound() {
    this.setData({
      rebound: this.data.rebound ? 0 : 36,
    })
  },
  toggleSnap() {
    this.setData({
      snap: !this.data.snap,
    })
  },
  report(event: WechatMiniprogram.CustomEvent) {
    this.setData({
      result: formatGestureEvent(event),
    })
  },
  countMove(event: WechatMiniprogram.CustomEvent) {
    this.setData({
      moves: this.data.moves + 1,
      result: formatGestureEvent(event),
    })
  },
  cycleMode() {
    this.setData({
      mode: (this.data.mode + 1) % this.data.modes.length,
      moves: 0,
    })
  },
  cycleGesture() {
    this.setData({
      gesture: (this.data.gesture + 1) % this.data.gestures.length,
      moves: 0,
    })
  },
  toggleMoves() {
    this.setData({
      emitMove: !this.data.emitMove,
      moves: 0,
    })
  },
  toggleDisabled() {
    this.setData({
      disabled: !this.data.disabled,
    })
  },
  toggle() {
    this.setData({
      mounted: !this.data.mounted,
      moves: 0,
    })
  },
})
