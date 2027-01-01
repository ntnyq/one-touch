declare const WECHAT_BUILD_ID: string

export function createGestureSample() {
  return {
    startedAt: 0,
    surface: '',
    distanceX: 0,
    tap: 0,
    hold: 0,
    start: 0,
    move: 0,
    end: 0,
    cancel: 0,
    hide: 0,
    scrollTop: 0,
    maxScroll: 0,
    updates: 0,
    elapsedMs: 0,
    feedMs: 0,
    callbacks: [] as number[],
  }
}

export function summarizeSample(
  sample: ReturnType<typeof createGestureSample>,
) {
  const { callbacks, ...counts } = sample
  // oxlint-disable-next-line unicorn/no-array-sort -- ES2018 WeChat runtime
  const sorted = [...callbacks].sort((a, b) => a - b)

  return {
    ...counts,
    updatesPerSecond: counts.elapsedMs
      ? Math.round((1000 * counts.updates) / counts.elapsedMs)
      : null,
    completed: sorted.length,
    callbackP95Ms: sorted[Math.ceil(sorted.length * 0.95) - 1] ?? null,
  }
}

type Sample = ReturnType<typeof createGestureSample>
export interface SeriesState {
  collecting: boolean
  rounds: number
  hint: string
}

export function getDeviceMetadata() {
  const { platform, model, system } = wx.getDeviceInfo()
  const { SDKVersion, version } = wx.getAppBaseInfo()

  return {
    build: WECHAT_BUILD_ID,
    platform,
    model,
    system,
    SDKVersion,
    version,
    pixelRatio: wx.getWindowInfo().pixelRatio,
  }
}

export function serializeDeviceSample(sample: Sample) {
  return JSON.stringify({
    ...getDeviceMetadata(),
    ...summarizeSample(sample),
  })
}

function getSampleError(sample: Sample) {
  if (
    sample.surface !== 'locked'
    || sample.scrollTop !== 0
    || sample.maxScroll !== 0
  ) {
    return '请回到列表顶部，在 B 区横拖'
  }

  return getMotionError(sample)
}

function getMotionError(sample: Sample) {
  if (
    sample.start !== 1
    || sample.end !== 1
    || sample.tap + sample.hold + sample.cancel + sample.hide > 0
  ) {
    return '请单指连续拖动，避免点击或长按'
  }

  if (Math.abs(sample.elapsedMs - 10000) > 1000) {
    return `本轮 ${sample.elapsedMs} ms，请拖动 9 至 11 秒`
  }

  if (
    !sample.move
    || !sample.updates
    || !sample.distanceX
    || sample.feedMs > sample.elapsedMs
  ) {
    return '缺少有效的横向移动，请重试'
  }

  return ''
}

export class Series {
  readonly lines: string[] = []
  enabled = false
  active = false
  pending: Sample | undefined
  timer: ReturnType<typeof setTimeout> | undefined
  readonly progress: (state: SeriesState) => void

  constructor(progress: (state: SeriesState) => void) {
    this.progress = progress
  }

  reportProgress(hint: string) {
    this.progress({
      collecting: this.enabled,
      rounds: this.lines.length,
      hint,
    })
  }

  clearRoundState() {
    if (this.timer !== undefined) {
      clearTimeout(this.timer)
      this.timer = undefined
    }

    this.active = false
    this.pending = undefined
  }

  enableSampling() {
    this.enabled = true
    this.reportProgress('在 B 区单指左右拖动，看到提示后松手')
  }

  beginRound() {
    if (this.lines.length === 3 || this.pending) {
      return false
    }

    this.active = true
    this.reportProgress('持续横拖 10 秒')
    this.timer = setTimeout(
      () => this.reportProgress('已到 10 秒，请松手'),
      10000,
    )

    return true
  }

  finishRound(sample: Sample) {
    if (!this.active) {
      return
    }

    this.clearRoundState()
    const reason = getSampleError(sample)

    if (reason) {
      this.reportProgress(reason)

      return
    }

    this.pending = sample

    if (sample.callbacks.length !== sample.updates) {
      this.reportProgress('等待本轮更新完成')
      this.timer = setTimeout(() => {
        this.clearRoundState()
        this.reportProgress('更新超时，请重试本轮')
      }, 3000)
    }

    this.saveRoundIfReady(sample)
  }

  saveRoundIfReady(sample: Sample) {
    if (this.pending !== sample || sample.callbacks.length !== sample.updates) {
      return
    }

    this.clearRoundState()
    this.lines.push(serializeDeviceSample(sample))
    this.reportProgress(
      this.lines.length === 3
        ? '采样完成，可导出三行 JSONL'
        : '本轮已保存，请在 B 区开始下一轮',
    )
  }

  interruptRound() {
    if (this.active || this.pending) {
      this.clearRoundState()
      this.reportProgress('本轮中断，请在 B 区重试')
    }
  }

  exportSeriesJsonl() {
    return this.lines.length === 3 ? this.lines.join('\n') : ''
  }

  dispose() {
    this.clearRoundState()
    this.enabled = false
    this.lines.length = 0
  }
}
