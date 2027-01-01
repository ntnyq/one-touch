import { isTransformInstance } from '@one-touch/wechat'
import type { ScenarioStep } from '@one-touch/wechat'

const point = {
  identifier: 1,
  clientX: 0,
  clientY: 0,
}
const end = {
  ...point,
  clientX: 70,
}
const steps: ScenarioStep[] = [
  {
    type: 'command',
    name: 'reset',
  },
  {
    type: 'command',
    name: 'animateTo',
    view: {
      x: 90,
    },
    options: {
      duration: 200,
    },
  },
  {
    type: 'wait',
    duration: 100,
  },
  {
    type: 'touch',
    frames: [
      {
        type: 'touchstart',
        timeStamp: 0,
        touches: [point],
        changedTouches: [point],
      },
      {
        type: 'touchend',
        timeStamp: 60,
        touches: [],
        changedTouches: [end],
      },
    ],
  },
  {
    type: 'wait',
    duration: 700,
  },
  {
    type: 'hide',
  },
  {
    type: 'show',
  },
]

Page({
  data: {
    mode: 'wxs',
    recording: false,
    summary: '',
    rows: [] as string[],
  },
  track() {
    const surface = this.selectComponent('#track')

    if (!isTransformInstance(surface)) {
      throw new Error('Missing scenario track')
    }

    return surface
  },
  toggle() {
    this.setData({
      mode: this.data.mode === 'js' ? 'wxs' : 'js',
      summary: '',
    })
  },
  capture() {
    const surface = this.track()

    if (!this.data.recording) {
      surface.startProfile()
      this.setData({
        recording: true,
        summary: '统计中',
      })

      return
    }

    const report = surface.stopProfile()

    this.setData({
      recording: false,
      summary: report
        ? `${report.duration} ms · setData ${report.setData} 次 · WXS 调用 ${report.bridgeCalls} 次 · JS 动画间隔 P95 ${report.frameMs.p95 ?? '—'} ms`
        : '暂无数据',
    })
  },
  replay() {
    const samples = this.track().replayScenario(steps, {
      frameInterval: 100,
    })

    this.setData({
      rows: samples.map(
        sample =>
          `${sample.timeStamp} ms · ${sample.type} · ${Math.round(sample.views['self']?.x ?? 0)} px`,
      ),
    })
  },
})
