import { readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import { createRecorder, createDebugger, replay } from '../../src/devtools.ts'
import { createGesture } from '../../src/index.ts'
import { createManager, createRaceRule } from '../../src/manager.ts'
import { createTouchHandlers } from '../../src/miniprogram.ts'
import { createLongPress, createTap } from '../../src/recognizers.ts'

afterEach(() => {
  vi.useRealTimers()
})

function createRecordingFixture() {
  const recorder = createRecorder()
  const gesture = createGesture({
    onInput: recorder.onInput,
  })
  const handlers = createTouchHandlers(gesture)
  const point = {
    identifier: 1,
    clientX: 100,
    clientY: 200,
    force: 0,
  }

  recorder.start()

  for (const [begin, finish] of [
    [0, 500],
    [600, 640],
    [700, 740],
    [1200, 1240],
  ] as const) {
    handlers.onTouchStart({
      touches: [point],
      changedTouches: [point],
      timeStamp: 9000 + begin,
    })
    handlers.onTouchEnd({
      touches: [],
      changedTouches: [point],
      timeStamp: 9000 + finish,
    })
  }

  gesture.destroy()

  return recorder.stop()
}

it.each([
  [{}, 0],
  [
    {
      speed: 0.5,
    },
    3080,
  ],
  [
    {
      speed: 1,
    },
    1540,
  ],
  [
    {
      speed: 4,
    },
    385,
  ],
] as const)(
  'reproduces holds, pairs and trailing singles at speed %s',
  async (options, elapsed) => {
    vi.useFakeTimers()
    const data = JSON.stringify(createRecordingFixture())
    const events: string[] = []
    const inspector = createDebugger()
    const before = Date.now()
    const done = replay(
      data,
      clock =>
        createGesture({
          clock,
          trace: inspector.trace,
          onTap: () => events.push('tap'),
          onSingleTap: () => events.push('singleTap'),
          onDoubleTap: () => events.push('doubleTap'),
          onLongPress: () => events.push('longPress'),
        }),
      options,
    )

    await vi.runAllTimersAsync()
    await done
    expect(Date.now() - before).toBe(elapsed)
    expect(events).toStrictEqual([
      'longPress',
      'tap',
      'tap',
      'doubleTap',
      'tap',
      'singleTap',
    ])
    expect(
      inspector
        .getState()
        .timeline.filter(entry => entry.kind === 'event')
        .filter(entry => entry.plugin !== 'transform')
        .map(entry => entry.timeStamp),
    ).toStrictEqual([500, 640, 740, 740, 1240, 1540])
    expect(vi.getTimerCount()).toBe(0)
  },
)

it('reports the eliminated recognizer without leaking native payloads', async () => {
  const inspector = createDebugger()

  await replay(createRecordingFixture(), clock =>
    createManager({
      clock,
      trace: inspector.trace,
      plugins: [createLongPress(), createTap()],
      rules: [createRaceRule('longPress', 'tap')],
    }),
  )
  expect(inspector.getState().failures[0]).toMatchObject({
    plugin: 'tap',
    reason: 'Lost competition',
    timeStamp: 500,
  })
})

it('does not extend incomplete holds or cancelled sessions', async () => {
  const recorder = createRecorder()
  const gesture = createGesture({
    onInput: recorder.onInput,
  })
  const onLongPress = vi.fn<() => void>()

  recorder.start()
  const input = {
    type: 'start',
    points: [
      {
        id: 1,
        x: 0,
        y: 0,
      },
    ],
    changedPoints: [],
    timeStamp: 0,
  } as const

  gesture.feed(input)
  gesture.cancel()
  gesture.feed({
    ...input,
    timeStamp: 1000,
  })
  await replay(recorder.stop(), clock =>
    createGesture({
      clock,
      onLongPress,
    }),
  )
  expect(onLongPress).not.toHaveBeenCalled()
  gesture.destroy()
})

it('recognizes a 600 ms hold', async () => {
  const json = readFileSync(
    new URL('../../../../docs/public/hold.json', import.meta.url),
    'utf8',
  )
  const inspector = createDebugger()
  const events: string[] = []

  await replay(json, clock =>
    createGesture({
      clock,
      trace: inspector.trace,
      onLongPress: () => events.push('longPress'),
      onTap: () => events.push('tap'),
    }),
  )
  expect(events).toStrictEqual(['longPress'])
  expect(inspector.getState().timeline).toContainEqual({
    kind: 'event',
    plugin: 'longPress',
    event: 'longPress',
    timeStamp: 500,
  })
})
