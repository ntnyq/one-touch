import { createGesture } from 'one-touch'
import { createGestureProfiler } from 'one-touch/devtools'
import { createTouchHandlers } from 'one-touch/miniprogram'
import {
  createGestureSample,
  getDeviceMetadata,
  Series,
  serializeDeviceSample,
  summarizeSample,
} from './sampling.ts'
import type { SeriesState } from './sampling.ts'

function createGestureProbe(
  report: (name: 'tap' | 'hold') => void,
  progress: (state: SeriesState) => void,
  render: (offset: number, done: () => void) => void,
) {
  const profile = createGestureProfiler({
    now: Date.now,
  })
  const probe = {
    profile,
    recording: false,
    sample: createGestureSample(),
    series: new Series(progress),
    previousX: 0,
    since: undefined as number | undefined,
  }
  const options = {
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
    onPan({ movement }: { movement: { x: number } }) {
      const sample = probe.sample

      sample.distanceX += Math.abs(movement.x - probe.previousX)
      probe.previousX = movement.x
      sample.updates++
      const before = Date.now()

      render(Math.round(movement.x), () => {
        sample.callbacks.push(Date.now() - before)
        probe.series.saveRoundIfReady(sample)
      })
    },
  }

  function finishSample() {
    if (probe.since !== undefined) {
      probe.sample.elapsedMs += Date.now() - probe.since
      probe.since = undefined
      probe.series.finishRound(probe.sample)
    }
  }

  return Object.assign(probe, createProbeInput(options, probe), {
    finishSample,
  })
}

function createProbeInput(
  options: Parameters<typeof createGesture>[0],
  probe: {
    profile: ReturnType<typeof createGestureProfiler>
    recording: boolean
  },
) {
  const { profile } = probe
  const gesture = createGesture(options)
  const measured = createGesture({
    ...options,
    trace: entry => profile.trace(entry),
    onInput: frame => profile.onInput(frame),
  })
  const handlers = createTouchHandlers(gesture)
  const measuredHandlers = createTouchHandlers(measured)

  return {
    gesture,
    measured,
    getHandlers: () => (probe.recording ? measuredHandlers : handlers),
    cancel() {
      gesture.cancel()
      measured.cancel()
    },
  }
}

const probes = new WeakMap<object, ReturnType<typeof createGestureProbe>>()

function getActiveProbe(owner: object) {
  const probe = probes.get(owner)

  return probe?.series.enabled === true && probe.since === undefined
    ? undefined
    : probe
}

Component({
  properties: {
    armed: Boolean,
  },
  data: {
    offset: 0,
    recording: false,
    summary: '',
    collecting: false,
    rounds: 0,
    hint: '',
  },
  lifetimes: {
    attached() {
      probes.set(
        this,
        createGestureProbe(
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
      probe?.measured.destroy()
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

      probe.series.interruptRound()
      probe.sample.hide++
      probe.cancel()
      probe.finishSample()
    },
  },
  methods: {
    start(event: WechatMiniprogram.Touch) {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      if (probe.since === undefined && probe.series.enabled) {
        if (!probe.series.beginRound()) {
          return
        }

        const sample = createGestureSample()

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

      probe.getHandlers().onTouchStart(event)

      if (this.data.armed) {
        this.triggerEvent('remove')
      }
    },
    move(event: WechatMiniprogram.Touch) {
      const probe = getActiveProbe(this)

      if (!probe) {
        return
      }

      probe.sample.move++
      const before = Date.now()

      probe.getHandlers().onTouchMove(event)
      probe.sample.feedMs += Date.now() - before
    },
    end(event: WechatMiniprogram.Touch) {
      const probe = getActiveProbe(this)

      if (!probe) {
        return
      }

      probe.sample.end++
      probe.getHandlers().onTouchEnd(event)

      if (!event.touches.length) {
        probe.finishSample()
      }
    },
    cancel(event: WechatMiniprogram.Touch) {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      probe.series.interruptRound()
      probe.sample.cancel++
      probe.getHandlers().onTouchCancel(event)
      probe.finishSample()
    },
    scroll(event: WechatMiniprogram.ScrollViewScroll) {
      const sample = probes.get(this)?.sample

      if (!sample) {
        return
      }

      sample.scrollTop = event.detail.scrollTop
      sample.maxScroll = Math.max(sample.maxScroll, sample.scrollTop)
    },
    toggleTrace() {
      const probe = probes.get(this)

      if (!probe || probe.series.enabled) {
        return
      }

      if (probe.recording) {
        probe.cancel()
        probe.finishSample()
        probe.recording = false
        const { frames, metrics } = probe.profile.stop()

        this.setData({
          recording: false,
          summary: JSON.stringify({
            frames: frames.length,
            ...metrics,
          }),
        })
      } else {
        this.reset()
        probe.profile.start()
        probe.recording = true
        this.setData({
          recording: true,
          summary: '正在录制触点与耗时，停止后可复制 JSON',
        })
      }
    },
    async copyTrace() {
      const probe = probes.get(this)

      if (!probe || probe.recording) {
        return
      }

      const result = probe.profile.stop()

      if (!result.frames.length) {
        this.setData({
          summary: '请先录制手势',
        })

        return
      }

      const device = getDeviceMetadata()

      await wx.setClipboardData({
        data: JSON.stringify({
          ...result,
          device,
        }),
      })
    },
    beginSeries() {
      const probe = probes.get(this)

      if (
        !probe
        || probe.recording
        || this.data.armed
        || probe.series.enabled
      ) {
        return
      }

      this.reset()
      probe.series.enableSampling()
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
      const data = probes.get(this)?.series.exportSeriesJsonl()

      if (data !== undefined && data.length > 0) {
        await wx.setClipboardData({
          data,
        })
      }
    },
    async exportFile() {
      const data = probes.get(this)?.series.exportSeriesJsonl()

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

      probe.cancel()
      probe.series.interruptRound()
      probe.since = undefined
      const top = probe.sample.scrollTop

      probe.sample = createGestureSample()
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
        summary: JSON.stringify(summarizeSample(probe.sample)),
      })
    },
    async copy() {
      const probe = probes.get(this)

      if (!probe) {
        return
      }

      await wx.setClipboardData({
        data: serializeDeviceSample(probe.sample),
      })
    },
  },
})
