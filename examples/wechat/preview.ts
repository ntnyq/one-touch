import { isTransformInstance } from '@one-touch/wechat'
import type { TransformInstance, TransformState } from '@one-touch/wechat'

Page({
  data: {
    js: false,
    photos: ['lake', 'coast', 'night'],
    current: 0,
    spring: {
      stiffness: 180,
      damping: 24,
      mass: 1,
      duration: 450,
    },
    limit: 4,
    enabled: true,
    status: '等待图片加载',
  },
  photo(): TransformInstance {
    const component = this.selectComponent('#photo')

    if (!isTransformInstance(component)) {
      throw new Error('Missing photo component')
    }

    return component
  },
  onReady() {
    this.inspect()
  },
  inspect() {
    const { enabled, renderer, animating, active, transform } =
      this.photo().getState()
    const { x, y, scale, rotation } = transform
    const motion = animating ? '动画中' : '静止'

    this.setData({
      enabled,
      status: `${renderer} · ${active ? '触摸中' : motion} · (${Math.round(x)}, ${Math.round(y)}) · ${scale.toFixed(2)}× · ${Math.round(rotation)}°`,
    })
  },
  zoom() {
    const photo = this.photo()

    if (!photo.getState().enabled) {
      return
    }

    const scale = photo.getTransform().scale > 1 ? 1 : this.data.limit

    photo.zoomTo(scale)
    this.inspect()
  },
  rotate() {
    const photo = this.photo()

    photo.rotateTo(photo.getTransform().rotation + 90)
    this.inspect()
  },
  stop() {
    this.photo().stop()
    this.inspect()
  },
  cancel() {
    this.photo().cancel()
    this.inspect()
  },
  reset() {
    this.photo().fitToView()
    this.inspect()
  },
  toggle() {
    const photo = this.photo()

    if (photo.getState().enabled) {
      photo.disable()
    } else {
      photo.enable()
    }

    this.inspect()
  },
  resize() {
    this.setData(
      {
        limit: this.data.limit === 4 ? 2 : 4,
      },
      () => this.inspect(),
    )
  },
  changePhoto(
    event: WechatMiniprogram.CustomEvent<
      TransformState & { cancelled: boolean }
    >,
  ) {
    const { x, cancelled } = event.detail

    if (cancelled || Math.abs(x) < 48) {
      return
    }

    const { photos, current } = this.data

    this.setData({
      current: (current + (x < 0 ? 1 : -1) + photos.length) % photos.length,
    })
  },
  switchMode() {
    this.setData(
      {
        js: !this.data.js,
      },
      () => this.inspect(),
    )
  },
})
