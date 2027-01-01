import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { beforeAll, beforeEach, test } from 'vitest'
import { computeWechatBuildId } from '../../../../scripts/wechatBuildId.ts'
import { parseDeviceRuns } from './device/device.ts'
import { resolveWechatCompiler } from './wechat/compiler.ts'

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
    env: {
      ...process.env,
      WECHAT_WEBVIEW_URL: 'https://example.org/gestures/',
    },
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

function readProjectFile(file: string) {
  return readFileSync(`${base}/${file}`, 'utf8')
}

test('builds a standalone H5 surface and binds the configured WebView URL', () => {
  const html = readProjectFile('webview/index.html')

  assert.match(html, /src="\.\/index\.js"/)
  assert.doesNotMatch(html, /\.ts"|<nav>/)
  assert.ok(readProjectFile('webview/index.js').length > 0)
  assert.match(readProjectFile('miniprogram/app.json'), /"webview"/)
  assert.match(readProjectFile('miniprogram/index.wxml'), /url="\/webview"/)
  assert.match(
    readProjectFile('miniprogram/webview.wxml'),
    /src="{{url}}" binderror="loadFailed"/,
  )
  let registered = false

  runInNewContext(readProjectFile('miniprogram/webview.js'), {
    Page(page: { data: { url: string; failed: boolean }; loadFailed(): void }) {
      registered = true
      assert.equal(page.data.url, 'https://example.org/gestures/')
      assert.equal(page.data.failed, false)
      page.loadFailed.call({
        setData(patch: { failed: boolean }) {
          Object.assign(page.data, patch)
        },
      })
      assert.equal(page.data.failed, true)
    },
  })
  assert.ok(registered)
})

test('remounts the mini program page', verifyPageRemount)

function verifyPageRemount() {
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

test('cleans up game listeners, timers and frames', verifyGameCleanup)

function verifyGameCleanup() {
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
    const dispatchGameEvent = (key: string, event = start) => {
      const listener = listeners.get(key)

      assert.ok(listener)
      listener(event)
    }

    dispatchGameEvent('TouchStart')
    dispatchGameEvent('Hide')
    dispatchGameEvent('TouchEnd', end)
    assert.equal(timers.size, 0)
    assert.equal(frames.size, 0)
    dispatchGameEvent('TouchStart')
    dispatchGameEvent('TouchEnd', end)
    frames.get(0)?.()
    frames.clear()
    assert.equal(calls.at(-1), 'tap 240, 540')
    assert.match(calls[1] ?? '', /Taps 1$/)
    dispatchGameEvent('TouchStart')
    const moved = {
      ...point,
      clientX: 150,
      clientY: 230,
    }

    dispatchGameEvent('TouchMove', {
      ...start,
      timeStamp: 15,
      touches: [moved],
      changedTouches: [moved],
    })
    assert.equal(frames.size, 1)
    frames.get(0)?.()
    frames.clear()
    assert.equal(calls.at(-1), 'pan 210, 150')
    dispatchGameEvent('TouchCancel', end)
    dispatchGameEvent('TouchStart')
    dispatchGameEvent('TouchEnd', end)
    assert.equal(frames.size, 1)
    assert.ok(game.unload)
    game.unload()
    assert.equal(frames.size, 0)
    assert.equal(timers.size, 0)
    assert.equal(listeners.size, 0)
  }
}

test('binds both scroll modes and the device probe', verifyProbeBindings)

function verifyProbeBindings() {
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
    toggleTrace(): void
    copyTrace(): Promise<void>
    beginSeries(): void
    exportSeries(): Promise<void>
    exportFile(): Promise<void>
    stopSeries(): Promise<void>
  }
}

function createProbeInstance<Data extends object>(
  config: Probe,
  data: Data,
  triggerEvent: (name: string, detail: { name: string }) => void,
) {
  const callbacks: Array<() => void> = []
  const instance = {
    ...config.methods,
    ...config.lifetimes,
    ...config.pageLifetimes,
    data,
    triggerEvent,
    setData(patch: object, done?: () => void) {
      Object.assign(this.data, patch)

      if (done) {
        callbacks.push(done)
      }
    },
  }

  return {
    instance,
    callbacks,
  }
}

test(
  'isolates probe callbacks and exports complete sample series',
  verifyProbeSampling,
)

async function verifyProbeSampling() {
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
        const { instance, callbacks } = createProbeInstance(
          config,
          {
            armed: false,
            summary: '',
          },
          (name, detail) => {
            assert.equal(name, 'count')
            counts.push(detail.name)
          },
        )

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
  const { instance: batch, callbacks } = createProbeInstance(
    registeredProbe,
    {
      armed: false,
      rounds: 0,
      collecting: false,
      hint: '',
    },
    name => assert.equal(name, 'sampling'),
  )

  function simulateProbeDrag(duration: number) {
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

  function flushSetDataCallbacks() {
    for (const done of callbacks.splice(0)) {
      done()
    }
  }

  batch.attached()
  batch.toggleTrace()
  simulateProbeDrag(100)
  flushSetDataCallbacks()
  batch.toggleTrace()
  await batch.copyTrace()
  assert.partialDeepStrictEqual(JSON.parse(copied), {
    version: 1,
    device: {
      platform: 'ios',
      build: computeWechatBuildId(),
    },
    frames: [
      {
        type: 'start',
        timeStamp: 0,
      },
      {
        type: 'move',
        timeStamp: 19,
      },
      {
        type: 'end',
        timeStamp: 99,
      },
    ],
    metrics: {
      recognitionMs: {
        count: 3,
      },
      inputLatencyMs: {
        count: 0,
      },
      events: {
        pan: 1,
      },
    },
  })
  batch.beginSeries()
  copied = ''
  await batch.exportSeries()
  assert.equal(copied, '')
  simulateProbeDrag(5000)
  flushSetDataCallbacks()
  assert.equal(batch.data.rounds, 0)
  simulateProbeDrag(10000)
  assert.match(batch.data.hint, /等待/)
  flushSetDataCallbacks()
  assert.equal(batch.data.rounds, 1)
  batch.start(start)
  batch.cancel(end)
  batch.start(start)
  batch.hide()
  assert.equal(timers.size, 0)
  simulateProbeDrag(10000)
  batch.hide()
  flushSetDataCallbacks()
  simulateProbeDrag(10000)
  assert.equal(timers.size, 1)

  for (const callback of timers) {
    timers.delete(callback)
    callback()
  }

  assert.match(batch.data.hint, /超时/)
  flushSetDataCallbacks()
  assert.equal(batch.data.rounds, 1)
  simulateProbeDrag(10000)
  flushSetDataCallbacks()
  await batch.exportSeries()
  assert.equal(copied, '')
  simulateProbeDrag(10000)
  flushSetDataCallbacks()
  assert.equal(batch.data.rounds, 3)
  await batch.exportSeries()
  const { samples } = parseDeviceRuns(copied)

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

  simulateProbeDrag(10000)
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
  compareDragRenderers,
)

function compareDragRenderers() {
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

    function replayDragTrace(wxs: boolean, finish: string) {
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
    replayDragTrace(false, 'touchend')
    assert.equal(writes.length, 61)
    assert.equal(data.baseline, 60)
    replayDragTrace(true, 'touchend')
    assert.equal(writes.length, 1)
    assert.equal(data.previewX, 60)
    replayDragTrace(true, 'touchcancel')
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

test('resolves every native component registered on the example page', () => {
  const dir = `${base}/miniprogram`
  const template = readFileSync(`${dir}/components.wxml`, 'utf8')
  const config: unknown = JSON.parse(
    readFileSync(`${dir}/components.json`, 'utf8'),
  )
  const usingComponents: Record<string, string> = {}

  for (const name of ['gesture', 'draggable', 'transform']) {
    const path = `@one-touch/wechat/${name}`

    usingComponents[`ot-${name}`] = path
    assert.ok(template.includes(`<ot-${name} `))
    assert.ok(
      readFileSync(`${dir}/miniprogram_npm/${path}.wxml`, 'utf8').includes(
        '<slot',
      ),
    )
  }

  assert.deepEqual(config, {
    navigationBarTitleText: '原生手势组件',
    usingComponents,
  })
  assert.equal(
    readFileSync(
      `${dir}/miniprogram_npm/@one-touch/wechat/transform.wxs`,
      'utf8',
    ),
    readFileSync(`${dir}/transform.wxs`, 'utf8'),
  )
})

test('enables Worklet compilation without replacing local settings', () => {
  const path = `${base}/miniprogram/project.config.json`
  const original = readFileSync(path, 'utf8')
  const env = {
    ...process.env,
  }

  delete env['WECHAT_APP_ID']

  try {
    writeFileSync(
      path,
      JSON.stringify({
        appid: 'local-test',
        setting: {
          compileWorklet: false,
          minified: true,
        },
      }),
    )
    execFileSync(process.execPath, ['examples/buildWechat.ts', '--packed'], {
      env,
    })
    assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), {
      appid: 'local-test',
      setting: {
        compileWorklet: true,
        minified: true,
      },
    })
  } finally {
    writeFileSync(path, original)
  }
})

test('packages the Skyline page and preserves Worklet directives', () => {
  const dir = `${base}/miniprogram`
  const components = `${dir}/miniprogram_npm/@one-touch/wechat`
  const read = (path: string) => readFileSync(`${dir}/${path}`, 'utf8')

  assert.partialDeepStrictEqual(JSON.parse(read('project.config.json')), {
    setting: {
      compileWorklet: true,
    },
  })
  assert.partialDeepStrictEqual(JSON.parse(read('app.json')), {
    lazyCodeLoading: 'requiredComponents',
  })
  assert.partialDeepStrictEqual(JSON.parse(read('skyline.json')), {
    renderer: 'skyline',
    componentFramework: 'glass-easel',
  })
  assert.equal(read('skyline.js'), read('components.js'))
  assert.match(read('skyline.wxml'), /bind:settle="report"/)
  assert.match(
    readFileSync(`${components}/motion.js`, 'utf8'),
    /["']worklet["'];/,
  )
  assert.equal(
    readFileSync(`${components}/engine.js`, 'utf8'),
    read('transform.wxs'),
  )
})

test('ships the controller and replay pages with their local image', () => {
  const app = readProjectFile('miniprogram/app.json')

  for (const name of ['preview', 'trace', 'scenario']) {
    assert.ok(app.includes(JSON.stringify(name)))
    assert.match(
      readProjectFile('miniprogram/index.wxml'),
      new RegExp(`/${name}`),
    )
    assert.match(
      readProjectFile(`miniprogram/${name}.json`),
      /@one-touch\/wechat\/transform/,
    )
    assert.match(readProjectFile(`miniprogram/${name}.js`), /selectComponent/)
  }

  assert.match(readProjectFile('miniprogram/preview.wxml'), /sync-state=/)
  assert.match(readProjectFile('miniprogram/preview.wxml'), /auto-bounds=/)
  assert.match(
    readProjectFile('miniprogram/preview.json'),
    /@one-touch\/wechat\/gesture-group/,
  )
  assert.match(
    readProjectFile('miniprogram/coordination.wxml'),
    /handoff-mode="momentum"/,
  )
  assert.match(
    readProjectFile('miniprogram/trace.wxml'),
    /composition="exclusive"/,
  )
  assert.match(readProjectFile('miniprogram/lake.svg'), /<svg/)
})

test('replays the packaged nested page against the shipped drag engine', () => {
  const dir = 'miniprogram/miniprogram_npm/@one-touch/wechat'
  const motion = {}
  const engine = {
    exports: {},
  }
  let child: object | undefined

  runInNewContext(readProjectFile(`${dir}/motion.js`), {
    exports: motion,
  })
  runInNewContext(readProjectFile(`${dir}/engine.js`), {
    module: engine,
  })
  runInNewContext(readProjectFile(`${dir}/draggable.js`), {
    require(path: string) {
      return new Map([
        ['./motion.js', motion],
        ['./engine.js', engine.exports],
      ]).get(path)
    },
    Component(options: { data: object; methods: object }) {
      child = {
        ...options.methods,
        data: {
          ...options.data,
          handoff: true,
          axis: 'y',
          axisThreshold: 8,
          minY: -64,
          maxY: 64,
        },
      }
    },
  })
  assert.ok(child)
  assert.match(readProjectFile('miniprogram/app.json'), /"nested"/)
  assert.match(
    readProjectFile('miniprogram/nested.wxml'),
    /bind:handoff="onHandoff"/,
  )
  assert.match(
    readProjectFile(`${dir}/draggable.wxml`),
    /data-axis-threshold="{{axisThreshold}}"/,
  )
  const data = {
    rows: [] as string[],
    top: 0,
  }

  runInNewContext(readProjectFile('miniprogram/nested.js'), {
    Page(options: { replay(): void; onHandoff(event: object): void }) {
      const page = {
        ...options,
        data,
        selectComponent: () => child,
        setData: (patch: object) => Object.assign(data, patch),
      }

      page.replay()
      page.onHandoff({
        detail: {
          axis: 'y',
          reason: 'edge',
          delta: -32,
        },
      })
    },
  })
  assert.equal(data.top, 32)
  assert.equal(data.rows.length, 7)
  assert.match(String(data.rows[3]), /-64.*y -32/)
  assert.match(String(data.rows[6]), /-62/)
})

test('registers the coordinated drawer and forwards activation settings in the packed templates', () => {
  const dir = 'miniprogram/miniprogram_npm/@one-touch/wechat'

  assert.match(readProjectFile('miniprogram/app.json'), /"coordination"/)
  assert.match(
    readProjectFile('miniprogram/index.wxml'),
    /url="\/coordination"/,
  )
  assert.partialDeepStrictEqual(
    JSON.parse(readProjectFile('miniprogram/coordination.json')),
    {
      usingComponents: {
        'ot-scroll-coordinator': '@one-touch/wechat/scroll-coordinator',
      },
    },
  )
  assert.match(
    readProjectFile('miniprogram/coordination.wxml'),
    /strategy="bidirectional"/,
  )
  assert.match(
    readProjectFile(`${dir}/scroll-coordinator.wxml`),
    /bindscroll="syncScroll"/,
  )

  for (const name of ['draggable', 'transform']) {
    const template = readProjectFile(`${dir}/${name}.wxml`)

    for (const option of [
      'direction',
      'max-angle',
      'min-distance',
      'min-velocity',
      'activation-delay',
      'min-pointers',
      'max-pointers',
    ]) {
      assert.ok(template.includes(`data-${option}=`))
    }
  }
})

const compiler = resolveWechatCompiler()

test.runIf(compiler.length > 0)(
  'compiles the packed WXS components with WeChat wcc',
  () => {
    const components = './miniprogram_npm/@one-touch/wechat'
    const output = execFileSync(
      compiler,
      [
        './webview.wxml',
        './components.wxml',
        './skyline.wxml',
        './nested.wxml',
        './coordination.wxml',
        './preview.wxml',
        './trace.wxml',
        './presets.wxml',
        './scenario.wxml',
        `${components}/image-preview.wxml`,
        `${components}/carousel.wxml`,
        `${components}/bottom-sheet.wxml`,
        `${components}/swipe-cell.wxml`,
        `${components}/gesture-group.wxml`,
        `${components}/scroll-coordinator.wxml`,
        `${components}/gesture.wxml`,
        `${components}/draggable.wxml`,
        `${components}/transform.wxml`,
        `${components}/transform.wxs`,
      ],
      {
        cwd: `${base}/miniprogram`,
      },
    )

    assert.ok(output.length > 0)
  },
)
