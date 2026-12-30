import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import type { GestureFrame } from 'one-touch'
import { expect, it } from 'vitest'
import type { page } from './page.ts'

const read = (file: string) =>
  readFileSync(`examples/platforms/dist/${file}`, 'utf8')

it('runs the built native pages and the uni-app x snapshot bridge', checkBridge)

function checkBridge() {
  execFileSync(process.execPath, ['examples/buildPlatforms.ts'])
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

  for (const host of ['kuaishou', 'baidu']) {
    let registered = false

    runInNewContext(read(`${host}/index.js`), {
      ...runtime,
      Page(config: typeof page) {
        registered = true
        config.onLoad()
        expect(config.start(event)?.center.x).toBe(30)
        config.onUnload()
      },
    })
    expect(registered).toBe(true)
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
  bridge.hideSurface()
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
