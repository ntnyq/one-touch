import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import type { GestureFrame } from 'one-touch'
import { beforeAll, expect, it, vi } from 'vitest'
import type * as ArkUI from './arkui.ts'
import { createGameCanvas } from './game.ts'
import type { page } from './page.ts'

const readBuiltPlatformFile = (file: string) =>
  readFileSync(`examples/platforms/dist/${file}`, 'utf8')

beforeAll(() => {
  execFileSync(process.execPath, ['examples/buildPlatforms.ts'])
})

it('runs the uni-app x snapshot bridge', verifyUtsSnapshotBridge)

function verifyUtsSnapshotBridge() {
  const touch = {
    identifier: 0,
    clientX: 30,
    clientY: 40,
    target: 'private',
  }
  const event = {
    timeStamp: 1,
    touches: [touch],
    changedTouches: [touch],
  }
  const runtime = {
    setTimeout,
    clearTimeout,
    console,
  }

  const source = readBuiltPlatformFile('uni-app-x/pages/input.uts').replace(
    'export function snapshot',
    'function snapshot',
  )
  const bridge = {
    ...runtime,
    document: {
      body: {
        textContent: '',
      },
    },
    receive(_input: unknown): GestureFrame | undefined {
      return undefined
    },
    hideSurface() {},
    disposeSurface() {},
  }

  runInNewContext(
    readBuiltPlatformFile('uni-app-x/hybrid/html/gesture.js'),
    bridge,
  )

  function sendTouchSnapshot(phase: string, input = event) {
    const json: unknown = runInNewContext(
      `${stripTypeScriptTypes(source)}\nsnapshot(phase,input)`,
      {
        phase,
        input,
      },
    )

    if (typeof json !== 'string') {
      throw new Error('Invalid UTS snapshot')
    }

    expect(json).not.toContain('private')

    return bridge.receive(JSON.parse(json))
  }

  expect(sendTouchSnapshot('start')?.points[0]?.id).toBe(0)
  expect(
    sendTouchSnapshot('move', {
      ...event,
      timeStamp: 20,
      touches: [
        {
          ...touch,
          clientX: 65,
        },
      ],
    })?.center.x,
  ).toBe(65)
  expect(JSON.parse(bridge.document.body.textContent)).toMatchObject({
    x: 35,
    y: 0,
  })
  bridge.hideSurface()
  expect(JSON.parse(bridge.document.body.textContent)).toMatchObject([
    'cancel',
    expect.anything(),
  ])
  expect(sendTouchSnapshot('move')).toBeUndefined()
  sendTouchSnapshot('start')
  expect(
    sendTouchSnapshot('end', {
      ...event,
      touches: [],
    })?.isLast,
  ).toBe(true)
  sendTouchSnapshot('start')
  expect(sendTouchSnapshot('cancel')?.isLast).toBe(true)
  bridge.disposeSurface()
  expect(sendTouchSnapshot('start')).toBeUndefined()
}

function createPageTouchEvent(timeStamp: number, clientX: number) {
  const point = {
    identifier: 1,
    clientX,
    clientY: 10,
  }

  return {
    timeStamp,
    touches: [point],
    changedTouches: [point],
  }
}

function getTouchAttribute(host: string, phase: string) {
  return host === 'alipay'
    ? `onTouch${phase.charAt(0).toUpperCase()}${phase.slice(1)}`
    : `bindtouch${phase}`
}

it.each([
  ['douyin', 'ttml'],
  ['alipay', 'axml'],
  ['kuaishou', 'ksml'],
  ['baidu', 'swan'],
] as const)(
  'replays the generated %s page through its template bindings',
  (host, extension) => {
    const template = readBuiltPlatformFile(`${host}/index.${extension}`)
    const timers = new Set<() => void>()
    const results: string[] = []
    const setData = ({ result }: { result: string }) => results.push(result)

    expect(template).toContain('{{result}}')

    expect(JSON.parse(readBuiltPlatformFile(`${host}/app.json`))).toStrictEqual(
      {
        pages: ['index'],
      },
    )
    const registerApp = vi.fn<() => void>()

    runInNewContext(readBuiltPlatformFile(`${host}/app.js`), {
      App: registerApp,
    })
    expect(registerApp).toHaveBeenCalledOnce()

    runInNewContext(readBuiltPlatformFile(`${host}/index.js`), {
      setTimeout(callback: () => void) {
        timers.add(callback)

        return callback
      },
      clearTimeout(callback: () => void) {
        timers.delete(callback)
      },
      Page(config: typeof page) {
        for (const phase of ['start', 'move', 'end', 'cancel']) {
          const attribute = getTouchAttribute(host, phase)

          expect(template).toContain(`${attribute}="${phase}"`)
        }

        const first = {
          setData,
        }
        const second = {
          setData,
        }

        config.onLoad.call(first)
        config.onLoad.call(second)
        config.start.call(first, createPageTouchEvent(0, 5))
        config.start.call(second, createPageTouchEvent(0, 20))
        config.onHide.call(first)
        expect(
          config.move.call(first, createPageTouchEvent(30, 55)),
        ).toBeUndefined()
        config.move.call(second, createPageTouchEvent(30, 55))
        expect(results).toStrictEqual(['Pan (35, 0)'])
        config.cancel.call(second, {
          ...createPageTouchEvent(40, 55),
          touches: [],
        })
        expect(
          config.move.call(second, createPageTouchEvent(50, 80)),
        ).toBeUndefined()
        config.start.call(first, createPageTouchEvent(60, 5))
        expect(
          config.end.call(first, {
            ...createPageTouchEvent(80, 5),
            touches: [],
          })?.isLast,
        ).toBe(true)
        config.onUnload.call(first)
        config.onUnload.call(second)
        expect(timers.size).toBe(0)
        config.onLoad.call(second)
        config.start.call(second, createPageTouchEvent(100, 20))
        config.onHide.call(second)
        expect(timers.size).toBe(0)
        config.start.call(second, createPageTouchEvent(150, 20))
        expect(timers.size).toBe(1)

        for (const run of timers) {
          timers.delete(run)
          run()
        }

        config.end.call(second, {
          ...createPageTouchEvent(750, 20),
          touches: [],
        })
        config.onUnload.call(second)
        expect(timers.size).toBe(0)
        expect(
          config.start.call(first, createPageTouchEvent(90, 5)),
        ).toBeUndefined()
      },
    })
    expect(results).toStrictEqual([
      'Pan (35, 0)',
      'Cancelled',
      'Tap',
      'Long press',
    ])
  },
)

it('loads the Douyin game bundle and releases global touch handlers on hide', () => {
  const handlers = new Map<
    string,
    (event: ReturnType<typeof createPageTouchEvent>) => void
  >()
  const tt: Record<string, unknown> = {}

  for (const name of [
    'TouchStart',
    'TouchMove',
    'TouchEnd',
    'TouchCancel',
    'Hide',
    'Show',
  ]) {
    tt[`on${name}`] = (
      listener: (event: ReturnType<typeof createPageTouchEvent>) => void,
    ) => {
      expect(handlers.has(name)).toBe(false)
      handlers.set(name, listener)
    }
    tt[`off${name}`] = (listener: unknown) => {
      expect(handlers.get(name)).toBe(listener)
      handlers.delete(name)
    }
  }

  const messages: string[] = []
  let pixelRatio = 2
  let canvases = 0

  runInNewContext(readBuiltPlatformFile('douyin-game/game.js'), {
    setTimeout,
    clearTimeout,
    tt: {
      ...tt,
      getSystemInfoSync() {
        return {
          pixelRatio,
          windowWidth: 360,
          windowHeight: 640,
        }
      },
      createCanvas() {
        canvases++

        return {
          getContext() {
            return {
              fillStyle: '',
              font: '',
              fillRect() {},
              fillText: (text: string) => messages.push(text),
            }
          },
        }
      },
    },
  })
  handlers.get('Show')?.(createPageTouchEvent(0, 0))
  handlers.get('TouchStart')?.(createPageTouchEvent(0, 10))
  handlers.get('TouchMove')?.(createPageTouchEvent(40, 40))
  expect(messages.at(-1)).toBe('pan 60, 0')
  const staleStart = handlers.get('TouchStart')

  handlers.get('Hide')?.(createPageTouchEvent(50, 40))
  pixelRatio = 3
  expect([...handlers.keys()]).toStrictEqual(['Hide', 'Show'])
  handlers.get('Show')?.(createPageTouchEvent(60, 0))
  expect(handlers.size).toBe(6)
  expect(canvases).toBe(1)
  staleStart?.(createPageTouchEvent(65, 10))
  handlers.get('TouchMove')?.(createPageTouchEvent(70, 40))
  expect(messages.at(-1)).toBe('Tap, hold or drag')
  handlers.get('TouchStart')?.(createPageTouchEvent(80, 10))
  handlers.get('TouchMove')?.(createPageTouchEvent(100, 40))
  expect(messages.at(-1)).toBe('pan 90, 0')
  handlers.get('Hide')?.(createPageTouchEvent(110, 0))
})

it('sizes the game canvas before rejecting an unavailable 2D context', () => {
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => null,
  }

  expect(() =>
    createGameCanvas(
      {
        createCanvas: () => canvas,
      },
      {
        pixelRatio: 2,
        windowWidth: 360,
        windowHeight: 640,
      },
    ),
  ).toThrow('Canvas 2D unavailable')
  expect(canvas.width).toBe(720)
  expect(canvas.height).toBe(1280)
})

function isArkModule(value: unknown): value is typeof ArkUI {
  return (
    typeof value === 'object'
    && value !== null
    && 'createSurface' in value
    && typeof value.createSurface === 'function'
  )
}

const arkPoint = (id: number, x: number) => ({
  id,
  x,
  y: 30,
})

async function loadArkModule() {
  const source = readBuiltPlatformFile('arkui/gesture.js')
  const api: unknown = await import(
    `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
  )

  if (!isArkModule(api)) {
    throw new Error('Invalid ArkUI bridge')
  }

  return api
}

it('runs the ArkUI ESM bridge with nanosecond timestamps and partial releases', async () => {
  const api = await loadArkModule()
  const events: [string, number, number][] = []
  const surface = api.createSurface((...args) => events.push(args))
  const a = arkPoint(0, 10)
  const b = arkPoint(2, 50)
  const moved = arkPoint(2, 90)

  surface.feed('start', 0, [a], [a])
  surface.feed('end', 80_000_000, [a], [a])
  expect(events).toStrictEqual([['tap', 10, 30]])
  surface.feed('start', 100_000_000, [a], [a])
  surface.feed('start', 110_000_000, [b, a], [b])
  surface.feed('move', 140_000_000, [a, moved], [moved])
  expect(events).toContainEqual(['pinch', 2, 0])
  surface.feed('end', 150_000_000, [a, moved], [moved])
  surface.feed('end', 160_000_000, [], [a])
  surface.feed('start', 200_000_000, [a], [a])
  const finish = arkPoint(0, 11)

  surface.feed('end', 220_000_000, [], [finish])
  expect(events.at(-1)).toStrictEqual(['tap', 11, 30])
  surface.cancel()
  surface.destroy()
  expect(readBuiltPlatformFile('arkui/Index.ets')).toContain('.onTouch(')
  expect(readBuiltPlatformFile('arkui/gesture.d.ts')).toContain(
    'interface Surface',
  )
})

it('commits ArkUI release coordinates and cancels a hidden surface once', async () => {
  const { createSurface } = await import('./arkui.ts')
  const events: [string, number, number][] = []
  const surface = createSurface((...args) => events.push(args))
  const start = [
    {
      id: 0,
      x: 5,
      y: 20,
    },
  ]
  const move = [
    {
      id: 0,
      x: 30,
      y: 20,
    },
  ]
  const end = [
    {
      id: 0,
      x: 55,
      y: 20,
    },
  ]

  surface.feed('start', 0, start, start)
  surface.feed('move', 20_000_000, move, move)
  surface.feed('end', 40_000_000, [], end)
  expect(events.at(-1)).toStrictEqual(['end', 50, 0])
  surface.feed('start', 50_000_000, start, start)
  surface.feed('move', 60_000_000, move, move)
  surface.cancel()
  surface.destroy()
  surface.feed('start', 70_000_000, start, start)
  surface.feed('end', 80_000_000, [], start)
  expect(events.at(-1)).toStrictEqual(['cancel', 0, 0])
  expect(events.filter(([name]) => name === 'cancel')).toHaveLength(1)
})

it('maps named ArkUI phases and copies only local coordinates from the page', () => {
  const source = readBuiltPlatformFile('arkui/input.ets')
    .replace(/^import type .*$/m, '')
    .replace('export function forwardTouch', 'function forwardTouch')
  const calls: unknown[][] = []
  const phases = {
    Down: 11,
    Move: 12,
    Up: 13,
    Cancel: 14,
  }
  const touch = {
    ...arkPoint(0, 21),
    windowX: 700,
    target: 'private',
  }

  for (const type of Object.values(phases)) {
    runInNewContext(
      `${stripTypeScriptTypes(source)}\nforwardTouch(surface,event)`,
      {
        TouchType: phases,
        surface: {
          feed: (...args: unknown[]) => calls.push(args),
          cancel: () => calls.push(['cancel']),
        },
        event: {
          type,
          timestamp: 9_000_000,
          touches: [touch],
          changedTouches: [touch],
        },
      },
    )
  }

  const points = [arkPoint(0, 21)]

  expect(structuredClone(calls)).toStrictEqual([
    ['start', 9_000_000, points, points],
    ['move', 9_000_000, points, points],
    ['end', 9_000_000, points, points],
    ['cancel'],
  ])
})
