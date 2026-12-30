import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import { createGesture, normalizeTouch } from 'one-touch'
import type { InputType } from 'one-touch/core'
import { expect, it, vi } from 'vitest'

function point(identifier: number, clientX: number, clientY = 0) {
  return {
    identifier,
    clientX,
    clientY,
  }
}

it('recognizes native UTS input without a WebView and cleans up timers', () => {
  vi.useFakeTimers()

  try {
    const source = readFileSync(
      'packages/platforms/miniprogram/native.uts',
      'utf8',
    ).replaceAll('export ', '')
    const results: {
      name: string
      scale: number
      rotation: number
      x: number
    }[] = []
    const gesture = {
      feed(_phase: string, _event: unknown) {},
      cancel() {},
      destroy() {},
    }
    const context = {
      gesture,
      results,
      setTimeout,
      clearTimeout,
    }

    runInNewContext(
      `${stripTypeScriptTypes(source)}\ngesture=new NativeGesture(m=>results.push(m))`,
      context,
    )
    const send = (
      phase: string,
      timeStamp: number,
      ...touches: ReturnType<typeof point>[]
    ) =>
      context.gesture.feed(phase, {
        timeStamp,
        touches,
        changedTouches: [],
      })

    send('start', 0, point(1, 0))
    send('end', 40)
    send('start', 50, point(1, 0))
    send('move', 80, point(1, 50))
    send('end', 110)
    send('start', 200, point(1, 0))
    vi.advanceTimersByTime(500)
    send('end', 800)
    expect(results.map(r => r.name)).toStrictEqual([
      'tap',
      'pan',
      'swipe',
      'longPress',
      'longPressEnd',
    ])
    send('start', 900, point(1, 0), point(2, 10))
    send('move', 920, point(2, 0, 20), point(1, 0))
    send('end', 930, point(2, 0, 20))
    send('move', 940, point(2, 10, 20))
    send('end', 950)
    expect(results.at(-1)).toMatchObject({
      name: 'transformEnd',
      scale: 2,
      rotation: 90,
      x: 5,
    })
    send('start', 960, point(1, 0))
    vi.advanceTimersByTime(500)
    send('start', 1460, point(1, 0), point(2, 10))
    send('move', 1470, point(3, 100), point(1, 0))
    expect(results.at(-1)).toMatchObject({
      name: 'transform',
      x: 0,
      scale: 1,
    })
    send('start', 1480, point(1, 0), point(3, 100), point(4, 30))
    send('end', 1490)
    expect(results.slice(-4).map(r => r.name)).toStrictEqual([
      'longPress',
      'transform',
      'transform',
      'cancel',
    ])
    send('start', 1500, point(1, 0))
    context.gesture.cancel()
    context.gesture.destroy()
    send('start', 1600, point(1, 0))
    vi.advanceTimersByTime(1000)
    expect(results.at(-1)?.name).toBe('cancel')
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    vi.useRealTimers()
  }
})

it('uses lifted coordinates to classify a fast swipe', () => {
  const source = readFileSync(
    'packages/platforms/miniprogram/native.uts',
    'utf8',
  ).replaceAll('export ', '')
  const results: unknown[] = []

  runInNewContext(
    `${stripTypeScriptTypes(source)}
const g=new NativeGesture(m=>results.push(m))
g.feed('start',{touches:[start],timeStamp:0})
g.feed('end',{touches:[],changedTouches:[end],timeStamp:100})
`,
    {
      results,
      start: point(1, 0),
      end: point(1, 60),
      setTimeout,
      clearTimeout,
    },
  )
  expect(results).toMatchObject([
    {
      name: 'swipe',
      x: 60,
    },
  ])
})

it('matches preset swipe thresholds and allows per-instance overrides', () => {
  const source = readFileSync(
    'packages/platforms/miniprogram/native.uts',
    'utf8',
  ).replaceAll('export ', '')
  const results: { name: string }[] = []
  const expected: string[] = []

  for (const distance of [29, 30, 42, 60]) {
    const gesture = createGesture({
      onSwipe: () => expected.push('swipe'),
    })
    const start = {
      id: 1,
      x: 0,
      y: 0,
    }

    gesture.feed({
      type: 'start',
      points: [start],
      changedPoints: [start],
      timeStamp: 0,
    })
    gesture.feed({
      type: 'end',
      points: [],
      changedPoints: [
        {
          ...start,
          x: distance,
        },
      ],
      timeStamp: 100,
    })
    gesture.destroy()
    runInNewContext(
      `${stripTypeScriptTypes(source)}
const options=new NativeOptions()
const g=new NativeGesture(m=>results.push(m), options)
function swipe(){
g.feed('start',{touches:[start],timeStamp:0})
g.feed('end',{touches:[],changedTouches:[end],timeStamp:100})
}
swipe()
options.swipeDistance=50
swipe()
`,
      {
        results,
        start: point(1, 0),
        end: point(1, distance),
        setTimeout,
        clearTimeout,
      },
    )
  }

  expect(results.filter((_, i) => i % 2 === 0).map(r => r.name)).toStrictEqual([
    'panEnd',
    ...expected,
  ])
  expect(results.filter((_, i) => i % 2 === 1).map(r => r.name)).toStrictEqual([
    'panEnd',
    'panEnd',
    'panEnd',
    'swipe',
  ])
})

type Sample = {
  type: InputType
  touches: ReturnType<typeof point>[]
  lifted?: ReturnType<typeof point>[]
}
const pair: Sample = {
  type: 'start',
  touches: [point(1, 0), point(2, 10)],
}
const trajectories: { name: string; frames: Sample[]; expected: number[] }[] = [
  {
    name: 'partial lift and continued drag',
    frames: [
      {
        type: 'start',
        touches: [point(1, 0), point(2, 10)],
      },
      {
        type: 'move',
        touches: [point(2, 10, 20), point(1, 10)],
      },
      {
        type: 'end',
        touches: [point(1, 10)],
      },
      {
        type: 'move',
        touches: [point(1, 30)],
      },
      {
        type: 'end',
        touches: [],
      },
    ],
    expected: [25, 10, 2, 90],
  },
  {
    name: 'simultaneous reversed lift',
    frames: [
      pair,
      {
        type: 'end',
        touches: [],
        lifted: [point(2, 30), point(1, 0)],
      },
    ],
    expected: [10, 0, 3, 0],
  },
  {
    name: 'moving survivor and final lift',
    frames: [
      pair,
      {
        type: 'end',
        touches: [point(1, 10)],
        lifted: [point(2, 10, 20)],
      },
      {
        type: 'end',
        touches: [],
        lifted: [point(1, 30)],
      },
    ],
    expected: [25, 10, 2, 90],
  },
  {
    name: 'updated angle on release',
    frames: [
      pair,
      {
        type: 'move',
        touches: [point(1, 0), point(2, 20)],
      },
      {
        type: 'end',
        touches: [],
        lifted: [point(1, 0), point(2, 0, 30)],
      },
    ],
    expected: [-5, 15, 3, 90],
  },
  {
    name: 'near overlap',
    frames: [
      {
        type: 'start',
        touches: [point(1, 0), point(2, 1e-8)],
      },
      {
        type: 'end',
        touches: [],
        lifted: [point(1, 0), point(2, 0, 20)],
      },
    ],
    expected: [-5e-9, 10, 1, 0],
  },
  {
    name: 'single contact',
    frames: [
      {
        type: 'start',
        touches: [point(1, 0)],
      },
      {
        type: 'end',
        touches: [],
        lifted: [point(1, 60)],
      },
    ],
    expected: [60, 0, 1, 0],
  },
]

it.each(trajectories)(
  'matches TypeScript, WXS and UTS for $name',
  ({ frames, expected }) => {
    const traces: { x: number; y: number; scale: number; rotation: number }[] =
      []
    const preset = createGesture({
      onTransformEnd(e) {
        traces.push({
          ...e.movement,
          scale: e.scale,
          rotation: e.rotation,
        })
      },
    })
    const source = readFileSync(
      'packages/platforms/miniprogram/native.uts',
      'utf8',
    ).replaceAll('export ', '')
    const module = {
      exports: {
        transform(_event: unknown, _owner: unknown) {},
      },
    }

    runInNewContext(
      readFileSync('packages/platforms/miniprogram/transform.wxs', 'utf8'),
      {
        module,
      },
    )
    const state = {}
    const instance = {
      getState: () => state,
      getDataset: () => ({}),
      setStyle() {},
    }
    const owner = {
      callMethod(_: string, v: (typeof traces)[number]) {
        traces.push(v)
      },
    }
    const samples = []

    for (const [i, { type, touches, lifted }] of frames.entries()) {
      const changedTouches = changes(
        type,
        touches,
        frames[i - 1]?.touches,
        lifted,
      )

      const event = {
        type: `touch${type}`,
        touches,
        changedTouches,
        timeStamp: i * 10,
        instance,
      }

      module.exports.transform(event, owner)
      const input = normalizeTouch(type, event)

      preset.feed(input)
      samples.push(event)
    }

    preset.destroy()
    runInNewContext(
      `${stripTypeScriptTypes(source)}
const g=new NativeGesture(m=>{if(m.name==='transformEnd'||m.name==='swipe')traces.push(m)})
for(const event of samples)g.feed(event.type.slice(5),event)
g.destroy()
`,
      {
        samples,
        traces,
        setTimeout,
        clearTimeout,
      },
    )
    expect(traces).toHaveLength(3)

    for (const trace of traces) {
      expect([trace.x, trace.y, trace.scale, trace.rotation]).toStrictEqual(
        expected,
      )
    }
  },
)

function changes(
  type: InputType,
  touches: ReturnType<typeof point>[],
  before: ReturnType<typeof point>[] | undefined,
  lifted?: ReturnType<typeof point>[],
) {
  const ids = new Set(touches.map(p => p.identifier))

  return (
    lifted
    ?? (type === 'end'
      ? (before ?? []).filter(p => !ids.has(p.identifier))
      : touches)
  )
}

const nativeSource = stripTypeScriptTypes(
  readFileSync('packages/platforms/miniprogram/native.uts', 'utf8').replaceAll(
    'export ',
    '',
  ),
)

it.each([
  'tapDuration',
  'holdDelay',
  'panThreshold',
  'swipeDistance',
  'swipeDuration',
  'swipeVelocity',
])('validates native %s', key => {
  for (const value of [-1, Number.NaN, Infinity]) {
    expect(() => {
      runInNewContext(
        `${nativeSource}
const o=new NativeOptions()
o[key]=value
new NativeGesture(()=>{},o)`,
        {
          key,
          value,
        },
      )
    }).toThrow('Invalid gesture threshold')
  }
})
it.each([
  {
    options: {
      tapDuration: 99,
    },
    x: 0,
    end: 'end',
  },
  {
    options: {
      holdDelay: 0,
    },
    x: 0,
    end: 'longPressEnd',
  },
  {
    options: {
      panThreshold: 0,
    },
    x: 0,
    end: 'panEnd',
  },
  {
    options: {
      swipeDistance: 31,
    },
    x: 30,
    end: 'panEnd',
  },
  {
    options: {
      swipeDuration: 99,
    },
    x: 30,
    end: 'panEnd',
  },
  {
    options: {
      swipeVelocity: 0.31,
    },
    x: 30,
    end: 'panEnd',
  },
  {
    options: {
      swipeDuration: 100,
      swipeVelocity: 0.3,
      swipeDistance: 30,
    },
    x: 30,
    end: 'swipe',
  },
  {
    options: {
      swipeVelocity: 0,
      swipeDistance: 0,
      panThreshold: 0,
    },
    x: 0,
    end: 'swipe',
  },
])('applies native limits $options', ({ options, x, end }) => {
  const results: string[] = []

  vi.useFakeTimers()

  try {
    runInNewContext(
      `${nativeSource}
 const g=new NativeGesture(m=>results.push(m.name),Object.assign(new NativeOptions(),options))
 g.feed('start',{timeStamp:0,touches:[start]})
 tick()
 g.feed('end',{timeStamp:100,touches:[],changedTouches:[lift]})
 g.destroy()
 `,
      {
        options,
        results,
        start: point(1, 0),
        lift: point(1, x),
        setTimeout,
        clearTimeout,
        tick: () => vi.advanceTimersByTime(100),
      },
    )
    expect(results.at(-1)).toBe(end)
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    vi.useRealTimers()
  }
})
