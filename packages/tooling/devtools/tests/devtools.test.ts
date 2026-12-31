import { createGesture } from '@one-touch/core'
import { createManager } from '@one-touch/manager'
import { expect, it, vi } from 'vitest'
import {
  createDebugger,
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

it('isolates repeated captures, strips native data and waits for a complete start', () => {
  const recorder = createRecorder()
  const gesture = createGesture({
    onInput: recorder.onInput,
  })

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
    createGesture({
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
  const factory = vi.fn<() => ReturnType<typeof createGesture>>(() =>
    createGesture(),
  )

  for (const data of [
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
  const recorder = createRecorder()
  const session = createGesture({
    mapPoint({ x, y }) {
      return {
        x: x * 2,
        y,
      }
    },
    onInput: recorder.onInput,
  })

  recorder.start()
  session.feed(start)
  session.feed(end)
  const values: number[] = []

  await replay(recorder.stop(), () =>
    createGesture({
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
    createGesture({
      onInput: frame => markers.push(frame.isHandoff === true),
    }),
  )
  expect(markers).toStrictEqual([true, false])
  session.destroy()
})

it('isolates pen metadata and rejects malformed pen recordings', async () => {
  const recorder = createRecorder()
  const gesture = createGesture({
    onInput: recorder.onInput,
  })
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
    createGesture({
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
      () => createGesture(),
    ),
  ).rejects.toThrow(RangeError)
})

it('validates the entire recording before creating an inspection session', () => {
  const create = vi.fn<() => ReturnType<typeof createGesture>>(() =>
    createGesture(),
  )

  expect(() => inspectRecording('{', create)).toThrow(SyntaxError)
  expect(() =>
    inspectRecording(
      {
        version: 1,
        frames: [start, end, start],
      },
      create,
    ),
  ).toThrow(RangeError)
  expect(create).not.toHaveBeenCalled()
})

it('indexes timers before the next input and drains only complete recordings', () => {
  const destroy = vi.fn<() => void>()
  const create: Parameters<typeof inspectRecording>[1] = ({ clock, trace }) => {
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
  const steps = inspectRecording(JSON.stringify(recording), create)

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
    create,
  )

  expect(partial[0]?.entries.map(entry => entry.kind)).toStrictEqual(['input'])
  expect(
    inspectRecording(
      {
        version: 1,
        frames: [],
      },
      create,
    ),
  ).toStrictEqual([])
  expect(destroy).toHaveBeenCalledTimes(3)
})

it('preserves timer errors when inspection or replay also fails to destroy', async () => {
  const error = new Error('timer')
  const destroy = vi.fn<() => void>(() => {
    throw new Error('destroy')
  })
  const create: Parameters<typeof replay>[1] = clock => {
    clock.schedule(10, () => {
      throw error
    })

    return {
      ...createGesture(),
      destroy,
    }
  }

  expect(() =>
    inspectRecording(recording, ({ clock }) => create(clock)),
  ).toThrow(error)
  await expect(replay(recording, create)).rejects.toBe(error)
  expect(destroy).toHaveBeenCalledTimes(2)
})

it('reports teardown errors after successful inspection and replay', async () => {
  const error = new Error('destroy')
  const create = () => ({
    ...createGesture(),
    destroy() {
      throw error
    },
  })

  expect(() => inspectRecording(recording, create)).toThrow(error)
  await expect(replay(recording, create)).rejects.toBe(error)
})
