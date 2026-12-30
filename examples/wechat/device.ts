Page({
  data: {
    sampling: false,
    mounted: true,
    armed: false,
    removals: 0,
    taps: 0,
    holds: 0,
    hides: 0,
  },
  samplingChanged(event: WechatMiniprogram.CustomEvent<{ active: boolean }>) {
    this.setData({
      sampling: event.detail.active,
    })
  },
  toggle() {
    this.setData({
      armed: this.data.mounted && !this.data.armed,
      mounted: true,
    })
  },
  remove() {
    if (this.data.armed && this.data.mounted) {
      this.setData({
        mounted: false,
        armed: false,
        removals: this.data.removals + 1,
      })
    }
  },
  count(event: WechatMiniprogram.CustomEvent<{ name: 'tap' | 'hold' }>) {
    this.setData({
      taps: this.data.taps + Number(event.detail.name === 'tap'),
      holds: this.data.holds + Number(event.detail.name === 'hold'),
    })
  },
  onHide() {
    this.setData({
      hides: this.data.hides + 1,
    })
  },
})
