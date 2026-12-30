import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { beforeAll, beforeEach, test } from 'vitest'
import { readRuns } from './device.ts'
import { computeWechatBuildId } from './wechatBuildId.ts'

const base = '.artifacts/release/wechat-projects'
const timers = new Set<() => void>()
const runtime = {
  setTimeout(callback: () => void) {
    timers.add(callback)

    return callback
  },
  clearTimeout(callback: () => void) {
    timers.delete(callback)
  },
}
const point = {
  identifier: 1,
  clientX: 80,
  clientY: 180,
}
const start = {
  currentTarget: {
    id: 'locked',
  },
  timeStamp: 1,
  touches: [point],
  changedTouches: [point],
}
const end = {
  ...start,
  timeStamp: 40,
  touches: [],
}
const getAppBaseInfo = () => ({
  SDKVersion: 'test',
  version: 'test',
})

function getWindowInfo() {
  return {
    pixelRatio: 3,
    windowWidth: 390,
    windowHeight: 844,
  }
}

beforeAll(() => {
  execFileSync(process.execPath, ['examples/buildWechat.ts', '--packed'], {
    stdio: 'inherit',
  })
})

beforeEach(() => {
  timers.clear()
})

type Surface = {
  data: { taps: number; holds: number; result: string }
  onLoad(): void
  onHide(): void
  onUnload(): void
  start(event: typeof start): void
  end(event: typeof end): void
}

test('remounts the mini program page', checkPage)

function checkPage() {
  const template = readFileSync(`${base}/miniprogram/index.wxml`, 'utf8')

  assert.doesNotThrow(() =>
    JSON.parse(readFileSync(`${base}/miniprogram/index.json`, 'utf8')),
  )
  let isRegistered = false

  runInNewContext(readFileSync(`${base}/miniprogram/index.js`, 'utf8'), {
    ...runtime,
    wx: {
      getAppBaseInfo,
    },
    Page(config: Surface) {
      isRegistered = true

      for (const phase of ['start', 'move', 'end', 'cancel']) {
        assert.ok(template.includes(`bindtouch${phase}="${phase}"`))
        assert.ok(Object.hasOwn(config, phase))
      }

      for (let i = 0; i < 3; i++) {
        const page = {
          ...config,
          data: {
            ...config.data,
          },
          setData(patch: Partial<Surface['data']>) {
            Object.assign(this.data, patch)
          },
        }

        page.onLoad()
        page.start(start)
        assert.ok(timers.size > 0)
        page.onHide()
        assert.equal(timers.size, 0)
        page.end(end)
        assert.equal(page.data.taps, 0)
        page.start(start)
        page.end(end)
        assert.equal(page.data.taps, 1)
        page.start(start)
        page.onUnload()
        assert.equal(timers.size, 0)
        page.end(end)
        assert.equal(page.data.taps, 1)
      }
    },
  })

  assert.equal(isRegistered, true)
}

test('cleans up game listeners, timers and frames', checkGame)

function checkGame() {
  const listeners = new Map<string, (event: typeof start) => void>()
  const calls: string[] = []
  const frames = new Map<number, () => void>()
  const game: { unload?: () => void } = {}
  const wx: Record<string, unknown> = {
    getAppBaseInfo,
    getWindowInfo,
    createCanvas() {
      return {
        getContext() {
          return {
            font: '',
            fillStyle: '',
            fillRect() {
              calls.length = 0
            },
            fillText(text: string) {
              calls.push(text)
            },
          }
        },
      }
    },
  }

  for (const key of [
    'TouchStart',
    'TouchMove',
    'TouchEnd',
    'TouchCancel',
    'Hide',
  ]) {
    wx[`on${key}`] = (fn: (event: typeof start) => void) => {
      assert.ok(!listeners.has(key))
      listeners.set(key, fn)
    }
    wx[`off${key}`] = (fn: unknown) => {
      assert.equal(listeners.get(key), fn)
      listeners.delete(key)
    }
  }

  for (let i = 0; i < 3; i++) {
    runInNewContext(readFileSync(`${base}/game/game.js`, 'utf8'), {
      ...runtime,
      wx,
      exports: game,
      requestAnimationFrame(fn: () => void) {
        frames.set(0, fn)

        return 0
      },
      cancelAnimationFrame: frames.delete.bind(frames),
    })
    assert.equal(listeners.size, 5)
    const send = (key: string, event = start) => {
      const listener = listeners.get(key)

      assert.ok(listener)
      listener(event)
    }

    send('TouchStart')
    send('Hide')
    send('TouchEnd', end)
    assert.equal(timers.size, 0)
    assert.equal(frames.size, 0)
    send('TouchStart')
    send('TouchEnd', end)
    frames.get(0)?.()
    frames.clear()
    assert.equal(calls.at(-1), 'tap 240, 540')
    assert.match(calls[1] ?? '', /Taps 1$/)
    send('TouchStart')
    const moved = {
      ...point,
      clientX: 150,
      clientY: 230,
    }

    send('TouchMove', {
      ...start,
      timeStamp: 15,
      touches: [moved],
      changedTouches: [moved],
    })
    assert.equal(frames.size, 1)
    frames.get(0)?.()
    frames.clear()
    assert.equal(calls.at(-1), 'pan 210, 150')
    send('TouchCancel', end)
    send('TouchStart')
    send('TouchEnd', end)
    assert.equal(frames.size, 1)
    assert.ok(game.unload)
    game.unload()
    assert.equal(frames.size, 0)
    assert.equal(timers.size, 0)
    assert.equal(listeners.size, 0)
  }
}

test('binds both scroll modes and the device probe', checkTemplate)

function checkTemplate() {
  const probeTemplate = readFileSync(`${base}/miniprogram/probe.wxml`, 'utf8')

  assert.match(probeTemplate, /id="free"[^>]+bindtouchmove="move"/)
  assert.match(probeTemplate, /id="locked"[^>]+catchtouchmove="move"/)
  assert.match(
    readFileSync(`${base}/miniprogram/device.wxml`, 'utf8'),
    /<probe wx:if=/,
  )
}

type Probe = {
  lifetimes: { attached(): void; detached(): void }
  pageLifetimes: { hide(): void }
  methods: {
    start(event: typeof start): void
    move(event: typeof start): void
    end(event: typeof start): void
    cancel(event: typeof start): void
    scroll(event: { detail: { scrollTop: number } }): void
    reset(): void
    snapshot(): void
    copy(): Promise<void>
    beginSeries(): void
    exportSeries(): Promise<void>
    exportFile(): Promise<void>
    stopSeries(): Promise<void>
  }
}

test('isolates probe callbacks and exports complete sample series', checkProbe)

async function checkProbe() {
  let registeredProbe: Probe | undefined
  let now = 0
  const exported = new Map<string, string>()
  let shared: string | undefined
  let copied = ''
  const copies: Promise<void>[] = []

  runInNewContext(readFileSync(`${base}/miniprogram/probe.js`, 'utf8'), {
    ...runtime,
    wx: {
      getAppBaseInfo,
      getDeviceInfo() {
        return {
          platform: 'ios',
          model: 'fixture',
          system: 'fixture',
        }
      },
      getWindowInfo,
      env: {
        USER_DATA_PATH: '/test',
      },
      getFileSystemManager() {
        return {
          writeFileSync(path: string, data: string) {
            exported.set(path, data)
          },
          unlinkSync(path: string) {
            exported.delete(path)
          },
        }
      },
      shareFileMessage({ filePath }: { filePath: string }) {
        assert.match(filePath, /ios-\d+\.jsonl$/)
        shared = exported.get(filePath)
      },
      showModal() {
        return {
          confirm: true,
        }
      },
      setClipboardData({ data }: { data: string }) {
        copied = data
      },
    },
    Date: {
      now: () => now,
    },
    Component(config: Probe) {
      registeredProbe = config

      for (let i = 0; i < 3; i++) {
        const counts: string[] = []
        const callbacks: Array<() => void> = []
        const instance = {
          ...config.methods,
          ...config.lifetimes,
          ...config.pageLifetimes,
          data: {
            armed: false,
            summary: '',
          },
          triggerEvent(name: string, detail: { name: string }) {
            assert.equal(name, 'count')
            counts.push(detail.name)
          },
          setData(patch: object, done?: () => void) {
            Object.assign(this.data, patch)

            if (done) {
              callbacks.push(done)
            }
          },
        }

        instance.attached()
        instance.start(start)
        assert.ok(timers.size > 0)
        instance.hide()
        assert.equal(timers.size, 0)
        instance.end(end)
        instance.start(start)
        instance.cancel(end)
        assert.equal(timers.size, 0)
        instance.start(start)
        instance.end(end)
        assert.deepEqual(counts, ['tap'])
        instance.scroll({
          detail: {
            scrollTop: 80,
          },
        })
        instance.scroll({
          detail: {
            scrollTop: 0,
          },
        })
        instance.start(start)
        const moved = {
          ...point,
          clientX: 180,
        }

        instance.move({
          ...start,
          timeStamp: 20,
          touches: [moved],
          changedTouches: [moved],
        })
        instance.end({
          ...end,
          changedTouches: [moved],
        })
        assert.ok(callbacks.length > 0)
        instance.snapshot()
        assert.partialDeepStrictEqual(JSON.parse(instance.data.summary), {
          surface: 'locked',
          distanceX: 100,
          hide: 1,
          cancel: 1,
          maxScroll: 80,
          scrollTop: 0,
          move: 1,
          completed: 0,
          updates: callbacks.length,
        })

        if (i === 0) {
          now += 17

          for (const done of callbacks) {
            done()
          }

          instance.snapshot()
          assert.partialDeepStrictEqual(JSON.parse(instance.data.summary), {
            completed: callbacks.length,
            callbackP95Ms: 17,
          })
          copies.push(instance.copy())
          callbacks.length = 0
        }

        instance.reset()

        for (const done of callbacks) {
          done()
        }

        instance.snapshot()
        assert.partialDeepStrictEqual(JSON.parse(instance.data.summary), {
          start: 0,
          move: 0,
          updates: 0,
          completed: 0,
          callbackP95Ms: null,
        })
        instance.start(start)
        assert.notEqual(timers.size, 0)
        instance.detached()
        assert.equal(timers.size, 0)
        assert.deepEqual(counts, ['tap'])
      }
    },
  })

  await Promise.all(copies)
  assert.partialDeepStrictEqual(JSON.parse(copied), {
    build: computeWechatBuildId(),
    platform: 'ios',
    surface: 'locked',
    callbackP95Ms: 17,
  })

  assert.ok(registeredProbe)
  const callbacks: Array<() => void> = []
  const batch = {
    ...registeredProbe.methods,
    ...registeredProbe.lifetimes,
    ...registeredProbe.pageLifetimes,
    data: {
      armed: false,
      rounds: 0,
      collecting: false,
      hint: '',
    },
    setData(patch: object, done?: () => void) {
      Object.assign(this.data, patch)

      if (done) {
        callbacks.push(done)
      }
    },
    triggerEvent(name: string) {
      assert.equal(name, 'sampling')
    },
  }

  function drag(duration: number) {
    const moved = {
      ...point,
      clientX: 180,
    }

    batch.start(start)
    batch.move({
      ...start,
      timeStamp: 20,
      touches: [moved],
      changedTouches: [moved],
    })
    now += duration
    batch.end({
      ...end,
      timeStamp: duration,
      changedTouches: [moved],
    })
  }

  function flush() {
    for (const done of callbacks.splice(0)) {
      done()
    }
  }

  batch.attached()
  batch.beginSeries()
  copied = ''
  await batch.exportSeries()
  assert.equal(copied, '')
  drag(5000)
  flush()
  assert.equal(batch.data.rounds, 0)
  drag(10000)
  assert.match(batch.data.hint, /等待/)
  flush()
  assert.equal(batch.data.rounds, 1)
  batch.start(start)
  batch.cancel(end)
  batch.start(start)
  batch.hide()
  assert.equal(timers.size, 0)
  drag(10000)
  batch.hide()
  flush()
  drag(10000)
  assert.equal(timers.size, 1)

  for (const callback of timers) {
    timers.delete(callback)
    callback()
  }

  assert.match(batch.data.hint, /超时/)
  flush()
  assert.equal(batch.data.rounds, 1)
  drag(10000)
  flush()
  await batch.exportSeries()
  assert.equal(copied, '')
  drag(10000)
  flush()
  assert.equal(batch.data.rounds, 3)
  await batch.exportSeries()
  const { samples } = readRuns(copied)

  assert.deepEqual(
    samples.map(row => row['surface']),
    ['locked', 'locked', 'locked'],
  )
  assert.equal(new Set(samples.map(row => row['startedAt'])).size, 3)
  assert.ok(samples.every(row => row['build'] === computeWechatBuildId()))
  await batch.exportFile()
  assert.equal(shared, copied)
  assert.equal(exported.size, 0)
  const previous = copied

  drag(10000)
  await batch.exportSeries()
  assert.equal(copied, previous)
  await batch.stopSeries()
  assert.equal(batch.data.collecting, false)
  batch.beginSeries()
  batch.start(start)
  batch.detached()
  assert.equal(timers.size, 0)
}

test(
  'compares identical drag traces and restores WXS on interruption',
  compareDrags,
)

function compareDrags() {
  const dir = `${base}/miniprogram`
  const state = {}
  const styles: string[] = []
  const writes: object[] = []
  const node = {
    getState: () => state,
    getDataset() {
      return {
        offset: data.previewX,
      }
    },
    setStyle(style: { transform: string }) {
      styles.push(style.transform)
    },
  }
  const data = {
    visible: true,
    previewX: 0,
    baseline: 0,
  }
  const module = {
    exports: {
      drag(_event: unknown, _owner: unknown) {},
    },
  }

  runInNewContext(readFileSync(`${dir}/drag.wxs`, 'utf8'), {
    module,
  })

  function Page(config: {
    onLoad(): void
    sample(event: unknown): void
    onHide(): void
    onUnload(): void
  }) {
    const page = {
      ...config,
      data,
      setData(patch: object) {
        writes.push(patch)
        Object.assign(data, patch)
      },
    }
    const owner = {
      callMethod(name: string, event: unknown) {
        assert.equal(name, 'sample')
        page.sample(event)
      },
    }

    function trace(wxs: boolean, finish: string) {
      writes.length = 0

      for (let i = 0; i <= 61; i++) {
        const type = i === 0 ? 'touchstart' : i === 61 ? finish : 'touchmove'
        const touch = {
          ...point,
          clientX: 80 + i,
        }
        const event = {
          type,
          timeStamp: i * 16,
          touches: i === 61 ? [] : [touch],
          changedTouches: [touch],
          instance: node,
        }

        if (wxs) {
          module.exports.drag(event, owner)
        } else {
          page.sample(event)
        }
      }
    }

    page.onLoad()
    trace(false, 'touchend')
    assert.equal(writes.length, 61)
    assert.equal(data.baseline, 60)
    trace(true, 'touchend')
    assert.equal(writes.length, 1)
    assert.equal(data.previewX, 60)
    trace(true, 'touchcancel')
    assert.equal(styles.at(-1), 'translateX(60px)')
    assert.equal(data.previewX, 60)
    page.onHide()
    page.onUnload()
  }

  runInNewContext(readFileSync(`${dir}/render.js`, 'utf8'), {
    ...runtime,
    Page,
  })
  assert.ok(styles.length > 0)
}
