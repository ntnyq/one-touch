import type {
  HandoffDetail,
  ScrollCoordinatorInstance,
} from '@one-touch/wechat'

function isScrollCoordinator(
  value: unknown,
): value is ScrollCoordinatorInstance {
  return (
    typeof value === 'object'
    && value !== null
    && 'consume' in value
    && typeof value.consume === 'function'
    && 'interrupt' in value
    && typeof value.interrupt === 'function'
    && 'refresh' in value
    && typeof value.refresh === 'function'
  )
}

Page({
  data: {
    status: '在蓝色区域快速滑动或长按',
    policies: ['race', 'exclusive', 'simultaneous'],
    policy: 0,
    gestures: ['longPress', 'swipe', 'pan'],
    stops: [-88, 0],
    deleted: false,
    layers: [0, 0],
    extents: [80, 40],
    inertiaOptions: {
      maxVelocity: 4,
      velocityWindow: 100,
      deceleration: 0.998,
    },
    position: 0,
    rows: Array.from(
      {
        length: 16,
      },
      (_, i) => i + 1,
    ),
  },
  changePolicy() {
    this.setData({
      policy: (this.data.policy + 1) % this.data.policies.length,
      status: '等待手势',
    })
  },
  report(event: WechatMiniprogram.CustomEvent<{ reason?: string }>) {
    this.setData({
      status: `${this.data.status.slice(-38)} · ${event.type} ${event.detail.reason ?? ''}`,
    })
  },
  toggleRow() {
    this.setData({
      deleted: !this.data.deleted,
    })
  },
  forward(event: WechatMiniprogram.CustomEvent<HandoffDetail>) {
    const list = this.selectComponent('#list')

    if (isScrollCoordinator(list)) {
      list.consume(event.detail)
    }
  },
  interruptList() {
    const list = this.selectComponent('#list')

    if (isScrollCoordinator(list)) {
      list.interrupt()
    }
  },
  onChange(
    event: WechatMiniprogram.CustomEvent<{
      layers: number[]
      position: number
    }>,
  ) {
    this.setData({
      layers: event.detail.layers.map(Math.round),
      position: Math.round(event.detail.position),
    })
  },
})
