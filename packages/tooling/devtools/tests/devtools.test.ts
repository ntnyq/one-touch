import { createSession } from '@one-touch/core'
import type { CoreGestureOptions } from '@one-touch/core'
import { createManager } from '@one-touch/manager'
import { definePlugin } from '@one-touch/plugin'
import { expect, it, vi } from 'vitest'
import {
  createDebugger,
  createLiveDebugger,
  createGestureProfiler,
  createRecorder,
  inspectRecording,
  replay,
} from '../src/index.ts'
import type { Recording } from '../src/index.ts'

const point = {
  id: 0,
  x: 4,
  y: -2,
  pressure: 0,
}
const start = {
  type: 'start',
  points: [point],
  changedPoints: [point],
  timeStamp: 0,
} as const
const end = {
  type: 'end',
  points: [],
  changedPoints: [point],
  timeStamp: 20,
} as const
const recording: Recording = {
  version: 1,
  frames: [start, end],
}

function createRecordingFixture(
  options: Pick<CoreGestureOptions, 'mapPoint'> = {},
) {
  const recorder = createRecorder()
  const gesture = createSession({
    ...options,
    onInput: recorder.onInput,
  })

  return {
    recorder,
    gesture,
  }
}

it('isolates repeated captures, strips native data and waits for a complete start', () => {
  const { recorder, gesture } = createRecordingFixture()

  gesture.feed(start)
  recorder.start()
  gesture.feed(end)
  const contact = {
    ...point,
    extra: 'private',
  }
  const rawEvent = {
    node: 1n,
  }

  gesture.feed({
    ...start,
    points: [contact],
    changedPoints: [contact],
    rawEvent,
    timeStamp: 100,
  })
  contact.x = 80
  gesture.feed({
    ...end,
    timeStamp: 120,
  })
  const first = recorder.stop()

  expect(JSON.parse(JSON.stringify(first))).toStrictEqual(recording)
  gesture.feed(start)
  gesture.cancel()
  recorder.start()
  gesture.feed(start)
  gesture.cancel()
  expect(recorder.stop().frames.map(frame => frame.type)).toStrictEqual([
    'start',
    'cancel',
  ])
  expect(first.frames).toStrictEqual(recording.frames)
})

function replayTimers(log: string[]) {
  return replay(recording, clock =>
    createSession({
      onInput(frame) {
        log.push(frame.type)

        if (frame.isFirst) {
          const stop = clock.schedule(1, () => log.push('cancelled'))

          stop()
          stop()
          clock.schedule(10, () => {
            log.push('first')
            clock.schedule(10, () => log.push('nested'))
          })
          clock.schedule(20, () => log.push('second'))
        } else {
          clock.schedule(5, () => log.push(String(clock.getTime())))
        }
      },
    }),
  )
}

it('executes nested timers in order, honoring cancellation and ties before input', async () => {
  const log: string[] = []

  await replayTimers(log)
  expect(log).toStrictEqual(['start', 'first', 'second', 'nested', 'end', '25'])
})

it('rejects invalid captures before creating a session', async () => {
  const factory = vi.fn<() => ReturnType<typeof createSession>>(() =>
    createSession(),
  )

  for (const data of [
    {
      ...recording,
      frames: [
        {
          ...start,
          points: [null],
        },
      ],
    },
    {
      ...recording,
      frames: [
        {
          ...start,
          changedPoints: [
            {
              ...point,
              pen: null,
            },
          ],
        },
      ],
    },
    {
      ...recording,
      version: 2,
    },
    {
      ...recording,
      frames: [start, end, start],
    },
    {
      ...recording,
      frames: [end],
    },
    {
      ...recording,
      frames: [
        {
          ...start,
          type: 'unknown',
        },
      ],
    },
    {
      ...recording,
      frames: [
        {
          ...start,
          points: [
            {
              ...point,
              x: Infinity,
            },
          ],
        },
      ],
    },
  ]) {
    // @ts-expect-error Exercise malformed JSON at the runtime boundary.
    await expect(replay(data, factory)).rejects.toThrow(RangeError)
  }

  for (const speed of [0, -1, Infinity, NaN]) {
    await expect(
      replay(recording, factory, {
        speed,
      }),
    ).rejects.toThrow(RangeError)
  }

  expect(factory).not.toHaveBeenCalled()
})

it('destroys a failed playback and propagates the callback error', async () => {
  const error = new Error('callback')
  const inspector = createDebugger()

  await expect(
    replay(recording, clock =>
      createManager({
        plugins: [],
        clock,
        trace: inspector.trace,
        onInput() {
          throw error
        },
      }),
    ),
  ).rejects.toBe(error)
  expect(inspector.getState().isDestroyed).toBe(true)
})

it('retains current state across history clearing without keeping native events', () => {
  const inspector = createDebugger()
  const gesture = createManager({
    plugins: [],
    trace: inspector.trace,
  })

  gesture.feed({
    ...start,
    rawEvent: 1n,
  })
  const state = inspector.getState()

  inspector.clear()
  expect(inspector.getState()).toMatchObject({
    contacts: 1,
    timeline: [],
  })
  expect(state.timeline).toStrictEqual([
    {
      kind: 'input',
      type: 'start',
      contacts: 1,
      timeStamp: 0,
      isFirst: true,
    },
  ])
  gesture.cancel()
  expect(inspector.getState().contacts).toBe(0)
  gesture.destroy()
  expect(inspector.getState().timeline.map(entry => entry.kind)).toStrictEqual([
    'input',
    'reset',
    'destroy',
  ])
})

it('replays recorded scene coordinates without the original viewport transform', async () => {
  const { recorder, gesture: session } = createRecordingFixture({
    mapPoint({ x, y }) {
      return {
        x: x * 2,
        y,
      }
    },
  })

  recorder.start()
  session.feed(start)
  session.feed(end)
  const values: number[] = []

  await replay(recorder.stop(), () =>
    createSession({
      onInput: frame => values.push(frame.center.x),
    }),
  )
  expect(values).toStrictEqual([8, 8])
  recorder.start()
  session.feed({
    ...start,
    isHandoff: true,
  })
  session.feed(end)
  const markers: boolean[] = []

  await replay(JSON.stringify(recorder.stop()), () =>
    createSession({
      onInput: frame => markers.push(frame.isHandoff === true),
    }),
  )
  expect(markers).toStrictEqual([true, false])
  session.destroy()
})

it('isolates pen metadata and rejects malformed pen recordings', async () => {
  const { recorder, gesture } = createRecordingFixture()
  const pen = {
    tiltX: 0,
    tiltY: -5,
    twist: 20,
    tangentialPressure: 0,
  }
  const sample = {
    ...point,
    pen,
  }

  recorder.start()
  gesture.feed({
    ...start,
    points: [sample],
    changedPoints: [sample],
  })
  gesture.feed({
    ...end,
    changedPoints: [sample],
  })
  pen.twist = 90
  const data = recorder.stop()
  const twists: (number | undefined)[] = []

  await replay(data, () =>
    createSession({
      onInput: frame => twists.push(frame.changedPoints[0]?.pen?.twist),
    }),
  )
  expect(twists).toStrictEqual([20, 20])
  await expect(
    replay(
      {
        version: 1,
        frames: [
          {
            ...start,
            points: [
              {
                ...point,
                pen: {
                  ...pen,
                  tiltX: Infinity,
                },
              },
            ],
          },
        ],
      },
      () => createSession(),
    ),
  ).rejects.toThrow(RangeError)
})

it('validates the entire recording before creating an inspection session', () => {
  const createSessionSpy = vi.fn<() => ReturnType<typeof createSession>>(() =>
    createSession(),
  )

  expect(() => inspectRecording('{', createSessionSpy)).toThrow(SyntaxError)
  expect(() =>
    inspectRecording(
      {
        version: 1,
        frames: [start, end, start],
      },
      createSessionSpy,
    ),
  ).toThrow(RangeError)
  expect(createSessionSpy).not.toHaveBeenCalled()
})

it('indexes timers before the next input and drains only complete recordings', () => {
  const destroy = vi.fn<() => void>()
  const createTracingManager: Parameters<typeof inspectRecording>[1] = ({
    clock,
    trace,
  }) => {
    const gesture = createManager({
      plugins: [],
      clock,
      trace,
      onInput() {
        clock.schedule(20, () =>
          trace({
            kind: 'reset',
            timeStamp: clock.getTime(),
          }),
        )
      },
    })

    return {
      ...gesture,
      destroy() {
        destroy()
        gesture.destroy()
      },
    }
  }
  const steps = inspectRecording(
    JSON.stringify(recording),
    createTracingManager,
  )

  expect(
    steps.map(step => step.entries.map(entry => [entry.kind, entry.timeStamp])),
  ).toStrictEqual([
    [['input', 0]],
    [
      ['reset', 20],
      ['input', 20],
      ['reset', 40],
    ],
  ])
  const partial = inspectRecording(
    {
      version: 1,
      frames: [start],
    },
    createTracingManager,
  )

  expect(partial[0]?.entries.map(entry => entry.kind)).toStrictEqual(['input'])
  expect(
    inspectRecording(
      {
        version: 1,
        frames: [],
      },
      createTracingManager,
    ),
  ).toStrictEqual([])
  expect(destroy).toHaveBeenCalledTimes(3)
})

it('preserves timer errors when inspection or replay also fails to destroy', async () => {
  const error = new Error('timer')
  const destroy = vi.fn<() => void>(() => {
    throw new Error('destroy')
  })
  const createGestureWithFailingTimer: Parameters<typeof replay>[1] = clock => {
    clock.schedule(10, () => {
      throw error
    })

    return {
      ...createSession(),
      destroy,
    }
  }

  expect(() =>
    inspectRecording(recording, ({ clock }) =>
      createGestureWithFailingTimer(clock),
    ),
  ).toThrow(error)
  await expect(replay(recording, createGestureWithFailingTimer)).rejects.toBe(
    error,
  )
  expect(destroy).toHaveBeenCalledTimes(2)
})

it('reports teardown errors after successful inspection and replay', async () => {
  const error = new Error('destroy')
  const createGestureWithFailingDestroy = () => ({
    ...createSession(),
    destroy() {
      throw error
    },
  })

  expect(() =>
    inspectRecording(recording, createGestureWithFailingDestroy),
  ).toThrow(error)
  await expect(replay(recording, createGestureWithFailingDestroy)).rejects.toBe(
    error,
  )
})

it('profiles accepted frames without retaining raw input or mixing clock origins', () => {
  const times = [2, 3, 25, 28]
  const profile = createGestureProfiler({
    now: () => Number(times.shift()),
    sharedTimeOrigin: true,
  })
  const gesture = createManager({
    plugins: [],
    trace: entry => profile.trace(entry),
    onInput: frame => profile.onInput(frame),
  })

  profile.start()
  gesture.feed({
    ...start,
    rawEvent: {
      private: true,
    },
  })
  gesture.feed(end)
  const result = profile.stop()

  expect(result.frames).toStrictEqual(recording.frames)
  expect(result.metrics).toStrictEqual({
    truncated: false,
    dispatches: 0,
    events: {},
    recognitionMs: {
      count: 2,
      mean: 2,
      p95: 3,
      max: 3,
    },
    inputLatencyMs: {
      count: 2,
      mean: 3.5,
      p95: 5,
      max: 5,
    },
  })
  gesture.feed(start)
  profile.start()
  gesture.feed(end)
  expect(profile.stop().frames).toStrictEqual([])
  expect(result.frames).toHaveLength(2)
  gesture.destroy()
})

it('caps capture, skips invalid timing samples and starts cleanly', () => {
  const times = [5, 4, 10, 10]
  const profile = createGestureProfiler({
    now: () => Number(times.shift()),
    maxFrames: 1,
  })
  const gesture = createManager({
    plugins: [],
    trace: entry => profile.trace(entry),
    onInput: frame => profile.onInput(frame),
  })

  profile.start()
  gesture.feed(start)
  gesture.feed(end)
  const result = profile.stop()

  expect(result.frames).toHaveLength(1)
  expect(result.metrics.truncated).toBe(true)
  expect(result.metrics.recognitionMs.p95).toBeNull()
  expect(result.metrics.inputLatencyMs.count).toBe(0)
  profile.start()
  gesture.feed(start)
  expect(profile.stop().metrics.recognitionMs.p95).toBe(0)
  gesture.destroy()
  expect(() =>
    createGestureProfiler({
      now: Date.now,
      maxFrames: 0,
    }),
  ).toThrow(RangeError)
})

it('excludes synthetic cancellation from latency but records its recognition cost', () => {
  const profile = createGestureProfiler({
    now: () => 100,
    sharedTimeOrigin: true,
  })
  const gesture = createManager({
    plugins: [],
    trace: entry => profile.trace(entry),
    onInput: frame => profile.onInput(frame),
  })

  profile.start()
  gesture.feed(start)
  gesture.cancel()
  const { metrics, frames } = profile.stop()

  expect(frames[1]?.type).toBe('cancel')
  expect(metrics.recognitionMs.count).toBe(2)
  expect(metrics.inputLatencyMs.count).toBe(1)
  gesture.destroy()
})

it('keeps diagnostics separate from decisions, event counts and timing boundaries', () => {
  const inspector = createDebugger()
  const live = createLiveDebugger()
  const profiler = createGestureProfiler({
    now: () => 1,
  })
  const observer = definePlugin({
    name: 'observer',
    events: [],
    setup({ debug, fail }) {
      return {
        onStart() {
          debug('state', 'start')
          fail('skip')
          debug('state', 'done')
        },
      }
    },
  })
  const manager = createManager({
    plugins: [observer],
    trace(entry) {
      live.trace(entry)
      profiler.trace(entry)
      inspector.trace(entry)
    },
    onInput(frame) {
      live.onInput(frame)
      profiler.onInput(frame)
    },
  })

  profiler.start()
  manager.feed(start)
  const { metrics } = profiler.stop()

  expect(metrics.dispatches).toBe(0)
  expect(metrics.recognitionMs.count).toBe(1)
  expect(inspector.getState().timeline.map(entry => entry.kind)).toStrictEqual([
    'input',
    'debug',
    'failure',
    'debug',
  ])
  expect(live.getState().decisions).toMatchObject([
    {
      kind: 'failure',
      reason: 'skip',
    },
  ])
  expect(live.getState().debug).toStrictEqual([
    {
      kind: 'debug',
      frameIndex: 0,
      label: 'state',
      plugin: 'observer',
      timeStamp: 0,
      value: 'done',
    },
  ])
  manager.destroy()
  expect(live.getState().debug).toStrictEqual([])
})

it('destroys a partially replayed session when pacing exceeds the host timer range', async () => {
  const gesture = createSession()
  const destroy = vi.spyOn(gesture, 'destroy')

  await expect(
    replay(recording, () => gesture, {
      speed: 1e-9,
    }),
  ).rejects.toThrow('Replay delay too large')
  expect(destroy).toHaveBeenCalledOnce()
  expect(gesture.getState()).toBeUndefined()
})
