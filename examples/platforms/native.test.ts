import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import { createGesture, normalizeTouch } from 'one-touch'
import type { InputType } from 'one-touch/core'
import { expect, it, vi } from 'vitest'
import { createTouchPoint } from '../../tests/shared/touch.ts'
import { createTransformFixture } from '../../tests/shared/transformFixture.ts'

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
    const dispatchTouchEvent = (
      phase: string,
      timeStamp: number,
      ...touches: ReturnType<typeof createTouchPoint>[]
    ) =>
      context.gesture.feed(phase, {
        timeStamp,
        touches,
        changedTouches: [],
      })

    dispatchTouchEvent('start', 0, createTouchPoint(1, 0))
    dispatchTouchEvent('end', 40)
    dispatchTouchEvent('start', 50, createTouchPoint(1, 0))
    dispatchTouchEvent('move', 80, createTouchPoint(1, 50))
    dispatchTouchEvent('end', 110)
    dispatchTouchEvent('start', 200, createTouchPoint(1, 0))
    vi.advanceTimersByTime(500)
    dispatchTouchEvent('end', 800)
    expect(results.map(r => r.name)).toStrictEqual([
      'tap',
      'pan',
      'swipe',
      'longPress',
      'longPressEnd',
    ])
    dispatchTouchEvent(
      'start',
      900,
      createTouchPoint(1, 0),
      createTouchPoint(2, 10),
    )
    dispatchTouchEvent(
      'move',
      920,
      createTouchPoint(2, 0, 20),
      createTouchPoint(1, 0),
    )
    dispatchTouchEvent('end', 930, createTouchPoint(2, 0, 20))
    dispatchTouchEvent('move', 940, createTouchPoint(2, 10, 20))
    dispatchTouchEvent('end', 950)
    expect(results.at(-1)).toMatchObject({
      name: 'transformEnd',
      scale: 2,
      rotation: 90,
      x: 5,
    })
    dispatchTouchEvent('start', 960, createTouchPoint(1, 0))
    vi.advanceTimersByTime(500)
    dispatchTouchEvent(
      'start',
      1460,
      createTouchPoint(1, 0),
      createTouchPoint(2, 10),
    )
    dispatchTouchEvent(
      'move',
      1470,
      createTouchPoint(3, 100),
      createTouchPoint(1, 0),
    )
    expect(results.at(-1)).toMatchObject({
      name: 'transform',
      x: 0,
      scale: 1,
    })
    dispatchTouchEvent(
      'start',
      1480,
      createTouchPoint(1, 0),
      createTouchPoint(3, 100),
      createTouchPoint(4, 30),
    )
    dispatchTouchEvent('end', 1490)
    expect(results.slice(-4).map(r => r.name)).toStrictEqual([
      'longPress',
      'transform',
      'transform',
      'cancel',
    ])
    dispatchTouchEvent('start', 1500, createTouchPoint(1, 0))
    context.gesture.cancel()
    context.gesture.destroy()
    dispatchTouchEvent('start', 1600, createTouchPoint(1, 0))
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
      start: createTouchPoint(1, 0),
      end: createTouchPoint(1, 60),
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
function simulateSwipe(){
g.feed('start',{touches:[start],timeStamp:0})
g.feed('end',{touches:[],changedTouches:[end],timeStamp:100})
}
simulateSwipe()
options.swipeDistance=50
simulateSwipe()
`,
      {
        results,
        start: createTouchPoint(1, 0),
        end: createTouchPoint(1, distance),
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
  touches: ReturnType<typeof createTouchPoint>[]
  lifted?: ReturnType<typeof createTouchPoint>[]
}
const pair: Sample = {
  type: 'start',
  touches: [createTouchPoint(1, 0), createTouchPoint(2, 10)],
}
const trajectories: { name: string; frames: Sample[]; expected: number[] }[] = [
  {
    name: 'partial lift and continued drag',
    frames: [
      {
        type: 'start',
        touches: [createTouchPoint(1, 0), createTouchPoint(2, 10)],
      },
      {
        type: 'move',
        touches: [createTouchPoint(2, 10, 20), createTouchPoint(1, 10)],
      },
      {
        type: 'end',
        touches: [createTouchPoint(1, 10)],
      },
      {
        type: 'move',
        touches: [createTouchPoint(1, 30)],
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
        lifted: [createTouchPoint(2, 30), createTouchPoint(1, 0)],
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
        touches: [createTouchPoint(1, 10)],
        lifted: [createTouchPoint(2, 10, 20)],
      },
      {
        type: 'end',
        touches: [],
        lifted: [createTouchPoint(1, 30)],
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
        touches: [createTouchPoint(1, 0), createTouchPoint(2, 20)],
      },
      {
        type: 'end',
        touches: [],
        lifted: [createTouchPoint(1, 0), createTouchPoint(2, 0, 30)],
      },
    ],
    expected: [-5, 15, 3, 90],
  },
  {
    name: 'near overlap',
    frames: [
      {
        type: 'start',
        touches: [createTouchPoint(1, 0), createTouchPoint(2, 1e-8)],
      },
      {
        type: 'end',
        touches: [],
        lifted: [createTouchPoint(1, 0), createTouchPoint(2, 0, 20)],
      },
    ],
    expected: [-5e-9, 10, 1, 0],
  },
  {
    name: 'single contact',
    frames: [
      {
        type: 'start',
        touches: [createTouchPoint(1, 0)],
      },
      {
        type: 'end',
        touches: [],
        lifted: [createTouchPoint(1, 60)],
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
    const { instance, dispatchTransform } = createTransformFixture(
      {},
      (_, transform) => {
        traces.push(transform)
      },
    )
    const samples = []

    for (const [i, { type, touches, lifted }] of frames.entries()) {
      const changedTouches = getChangedTouches(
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

      dispatchTransform(event)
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

function getChangedTouches(
  type: InputType,
  touches: ReturnType<typeof createTouchPoint>[],
  before: ReturnType<typeof createTouchPoint>[] | undefined,
  lifted?: ReturnType<typeof createTouchPoint>[],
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
        start: createTouchPoint(1, 0),
        lift: createTouchPoint(1, x),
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
