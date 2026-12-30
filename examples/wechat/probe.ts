import { createGesture } from 'one-touch'
import { createTouchHandlers } from 'one-touch/miniprogram'
import { createSample, Series, serialize, summarize } from './sampling.ts'
import type { SeriesState } from './sampling.ts'

function createProbe(
  report: (name: 'tap' | 'hold') => void,
  progress: (state: SeriesState) => void,
  render: (offset: number, done: () => void) => void,
) {
  const probe = {
    sample: createSample(),
    series: new Series(progress),
    previousX: 0,
    since: undefined as number | undefined,
  }
  const gesture = createGesture({
    longPress: {
      delay: 2000,
    },
    onTap() {
      probe.sample.tap++
      report('tap')
    },
    onLongPress() {
      probe.sample.hold++
      report('hold')
    },
    onPan({ movement }) {
      const sample = probe.sample

      sample.distanceX += Math.abs(movement.x - probe.previousX)
      probe.previousX = movement.x
      sample.updates++
      const before = Date.now()

      render(Math.round(movement.x), () => {
        sample.callbacks.push(Date.now() - before)
        probe.series.complete(sample)
      })
    },
  })
  const handlers = createTouchHandlers(gesture)

  function finish() {
    if (probe.since !== undefined) {
      probe.sample.elapsedMs += Date.now() - probe.since
      probe.since = undefined
      probe.series.finish(probe.sample)
    }
  }

  return Object.assign(probe, {
    gesture,
    handlers,
    finish,
  })
}

const probes = new WeakMap<object, ReturnType<typeof createProbe>>()

Component({
  properties: {
    armed: Boolean,
  },
  data: {
    offset: 0,
    summary: '',
    collecting: false,
    rounds: 0,
    hint: '',
  },
  lifetimes: {
    attached() {
      probes.set(
        this,
        createProbe(
          name =>
            this.triggerEvent('count', {
              name,
            }),
          state => this.setData(state),
          (offset, done) =>
            this.setData(
              {
                offset,
              },
              done,
            ),
        ),
      )
    },
    detached() {
      const probe = probes.get(this)

      probe?.series.dispose()
      probe?.gesture.destroy()
      probes.delete(this)
    },
  },
  pageLifetimes: {
    hide() {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      probe.series.interrupt()
      probe.sample.hide++
      probe.gesture.cancel()
      probe.finish()
    },
  },
  methods: {
    start(event: WechatMiniprogram.Touch) {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      if (probe.since === undefined && probe.series.enabled) {
        if (!probe.series.begin()) {
          return
        }

        const sample = createSample()

        sample.scrollTop = probe.sample.scrollTop
        sample.maxScroll = Math.abs(sample.scrollTop)
        probe.sample = sample
      }

      probe.sample.start++

      if (probe.since === undefined) {
        probe.previousX = 0
        probe.since = Date.now()
        probe.sample.startedAt = probe.since
        probe.sample.surface = event.currentTarget.id
      }

      probe.handlers.onTouchStart(event)

      if (this.data.armed) {
        this.triggerEvent('remove')
      }
    },
    move(event: WechatMiniprogram.Touch) {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      if (probe.series.enabled && probe.since === undefined) {
        return
      }

      probe.sample.move++
      const before = Date.now()

      probe.handlers.onTouchMove(event)
      probe.sample.feedMs += Date.now() - before
    },
    end(event: WechatMiniprogram.Touch) {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      if (probe.series.enabled && probe.since === undefined) {
        return
      }

      probe.sample.end++
      probe.handlers.onTouchEnd(event)

      if (!event.touches.length) {
        probe.finish()
      }
    },
    cancel(event: WechatMiniprogram.Touch) {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      probe.series.interrupt()
      probe.sample.cancel++
      probe.handlers.onTouchCancel(event)
      probe.finish()
    },
    scroll(event: WechatMiniprogram.ScrollViewScroll) {
      const sample = probes.get(this)?.sample

      if (!sample) {
        return
      }

      sample.scrollTop = event.detail.scrollTop
      sample.maxScroll = Math.max(sample.maxScroll, sample.scrollTop)
    },
    beginSeries() {
      const probe = probes.get(this)

      if (!probe || this.data.armed || probe.series.enabled) {
        return
      }

      this.reset()
      probe.series.enable()
      this.triggerEvent('sampling', {
        active: true,
      })
    },
    async stopSeries() {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      const result = await wx.showModal({
        title: '退出连续采样',
        content: '退出会清除本组记录，请先导出。',
      })

      if (result.confirm && probes.get(this) === probe) {
        probe.series.dispose()
        this.triggerEvent('sampling', {
          active: false,
        })
        this.setData({
          collecting: false,
          rounds: 0,
          hint: '',
        })
        this.reset()
      }
    },
    async exportSeries() {
      const data = probes.get(this)?.series.exportLines()

      if (data !== undefined && data.length > 0) {
        await wx.setClipboardData({
          data,
        })
      }
    },
    async exportFile() {
      const data = probes.get(this)?.series.exportLines()

      if (data === undefined || data.length === 0) {
        return
      }

      try {
        const fs = wx.getFileSystemManager()
        const filePath = `${wx.env.USER_DATA_PATH}/one-touch-${wx.getDeviceInfo().platform}-${Date.now()}.jsonl`

        fs.writeFileSync(filePath, data, 'utf8')

        try {
          await wx.shareFileMessage({
            filePath,
          })
        } finally {
          fs.unlinkSync(filePath)
        }
      } catch {
        this.setData({
          hint: '文件未导出，可重试或复制 JSONL',
        })
      }
    },
    reset() {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      probe.gesture.cancel()
      probe.series.interrupt()
      probe.since = undefined
      const top = probe.sample.scrollTop

      probe.sample = createSample()
      probe.sample.scrollTop = top
      this.setData({
        summary: '',
        offset: 0,
      })
    },
    snapshot() {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      this.setData({
        summary: JSON.stringify(summarize(probe.sample)),
      })
    },
    async copy() {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      await wx.setClipboardData({
        data: serialize(probe.sample),
      })
    },
  },
})
