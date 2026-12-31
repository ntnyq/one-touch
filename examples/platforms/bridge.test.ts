import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import type { GestureFrame } from 'one-touch'
import { beforeAll, expect, it } from 'vitest'
import type { page } from './page.ts'

const read = (file: string) =>
  readFileSync(`examples/platforms/dist/${file}`, 'utf8')

beforeAll(() => {
  execFileSync(process.execPath, ['examples/buildPlatforms.ts'])
})

it('runs the uni-app x snapshot bridge', checkBridge)

function checkBridge() {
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

  const source = read('uni-app-x/pages/input.uts').replace(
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

  runInNewContext(read('uni-app-x/hybrid/html/gesture.js'), bridge)

  function send(phase: string, input = event) {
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

  expect(send('start')?.points[0]?.id).toBe(0)
  expect(
    send('move', {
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
  expect(send('move')).toBeUndefined()
  send('start')
  expect(
    send('end', {
      ...event,
      touches: [],
    })?.isLast,
  ).toBe(true)
  send('start')
  expect(send('cancel')?.isLast).toBe(true)
  bridge.disposeSurface()
  expect(send('start')).toBeUndefined()
}

function pageInput(timeStamp: number, clientX: number) {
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

it.each([
  ['kuaishou', 'ksml'],
  ['baidu', 'swan'],
] as const)(
  'replays the generated %s page through its template bindings',
  (host, extension) => {
    const template = read(`${host}/index.${extension}`)
    const movements: unknown[] = []

    runInNewContext(read(`${host}/index.js`), {
      setTimeout,
      clearTimeout,
      console: {
        log: (value: unknown) => movements.push(value),
      },
      Page(config: typeof page) {
        for (const phase of ['start', 'move', 'end', 'cancel']) {
          expect(template).toContain(`bindtouch${phase}="${phase}"`)
        }

        const first = {}
        const second = {}

        config.onLoad.call(first)
        config.onLoad.call(second)
        config.start.call(first, pageInput(0, 5))
        config.start.call(second, pageInput(0, 20))
        config.onHide.call(first)
        expect(config.move.call(first, pageInput(30, 55))).toBeUndefined()
        config.move.call(second, pageInput(30, 55))
        expect(movements).toMatchObject([
          {
            x: 35,
            y: 0,
          },
        ])
        config.cancel.call(second, {
          ...pageInput(40, 55),
          touches: [],
        })
        expect(config.move.call(second, pageInput(50, 80))).toBeUndefined()
        config.start.call(first, pageInput(60, 5))
        expect(
          config.end.call(first, {
            ...pageInput(80, 5),
            touches: [],
          })?.isLast,
        ).toBe(true)
        config.onUnload.call(first)
        config.onUnload.call(second)
        expect(config.start.call(first, pageInput(90, 5))).toBeUndefined()
      },
    })
    expect(movements).toHaveLength(1)
  },
)
