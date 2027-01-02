import { expect, it, vi } from 'vitest'
import {
  animate,
  createTimeline,
  createAnimationController,
  delay,
  sequence,
  repeat,
  parallel,
} from '../src/index.ts'

function createFrames() {
  const frames = new Map<number, (time: number) => void>()
  let next = 0

  return {
    frames,
    request(callback: (time: number) => void) {
      const id = next++

      frames.set(id, callback)

      return id
    },
    cancel(id: number) {
      frames.delete(id)
    },
    tick(time: number) {
      const queued = Array.from(frames.values())

      frames.clear()

      for (const callback of queued) {
        callback(time)
      }
    },
  }
}

function sample(value: number) {
  return {
    value,
    isDone: value >= 20,
  }
}

it('keeps elapsed time across pauses and ignores stale frames', () => {
  const scheduler = createFrames()
  const values: number[] = []
  const onComplete = vi.fn<() => void>()
  const onCancel = vi.fn<() => void>()
  const player = animate(sample, {
    scheduler,
    onUpdate: s => values.push(s.value),
    onComplete,
    onCancel,
  })

  player.play()
  scheduler.tick(100)
  scheduler.tick(110)
  const stale = Array.from(scheduler.frames.values())

  player.pause()
  player.pause()
  expect(scheduler.frames.size).toBe(0)
  expect(player.getStatus()).toBe('paused')
  player.resume()
  player.resume()

  for (const callback of stale) {
    callback(500)
  }

  scheduler.tick(900)
  scheduler.tick(910)
  player.cancel()
  expect(values).toStrictEqual([0, 10, 10, 20])
  expect(player.getStatus()).toBe('completed')
  expect(onComplete).toHaveBeenCalledOnce()
  expect(onCancel).not.toHaveBeenCalled()
  expect(scheduler.frames.size).toBe(0)
})

it('cancels handle zero and never restarts', () => {
  const scheduler = createFrames()
  const onCancel = vi.fn<() => void>()
  const player = createAnimationController(delay(0), {
    scheduler,
    onCancel,
  })

  expect(player.getStatus()).toBe('idle')
  player.play()
  player.cancel()
  player.cancel()
  player.play()
  player.resume()
  expect(scheduler.frames.size).toBe(0)
  expect(onCancel).toHaveBeenCalledOnce()
  expect(player.getStatus()).toBe('cancelled')
})

it('skips later updates after cancellation during a group frame', () => {
  const scheduler = createFrames()
  const onComplete = vi.fn<() => void>()
  const update = vi.fn<() => void>()
  const stop = createTimeline(
    () => ({
      isDone: true,
    }),
    () => player.cancel(),
  )
  const next = createTimeline(sample, update)
  const player = createAnimationController(
    parallel(sequence(stop, next), next),
    {
      scheduler,
      onComplete,
    },
  )

  player.play()
  scheduler.tick(1)
  expect(update).not.toHaveBeenCalled()
  expect(onComplete).not.toHaveBeenCalled()
  expect(player.getStatus()).toBe('cancelled')
})

it('preserves renderer exceptions and clears frames queued during update', () => {
  const scheduler = createFrames()
  const error = new Error('render')
  const player = animate(sample, {
    scheduler,
    onUpdate() {
      player.pause()
      player.resume()

      throw error
    },
  })

  expect(() => scheduler.tick(0)).toThrow(error)
  expect(player.getStatus()).toBe('cancelled')
  expect(scheduler.frames.size).toBe(0)
})

it('stops after a failed request', () => {
  const player = createAnimationController(delay(1), {
    scheduler: {
      ...createFrames(),
      request() {
        throw new Error('host')
      },
    },
  })

  expect(() => player.play()).toThrow('host')
  expect(player.getStatus()).toBe('cancelled')
})

it('rejects decreasing timestamps', () => {
  const scheduler = createFrames()
  const player = createAnimationController(delay(1), {
    scheduler,
  })

  player.play()
  scheduler.tick(10)
  expect(() => scheduler.tick(9)).toThrow(RangeError)
  expect(player.getStatus()).toBe('cancelled')
})

it('carries delay overshoot into nested sequences and retires completed children', () => {
  const values: number[] = []
  const child = createTimeline(sample, s => values.push(s.value))
  const group = parallel(sequence(delay(5), child), delay(50))
  const run = repeat(group, 2)()

  expect(run(4)).toBeUndefined()
  expect(run(10)).toBeUndefined()
  expect(run(25)).toBeUndefined()
  expect(run(60)).toBeUndefined()
  expect(run(100)).toBe(100)
  expect(values).toStrictEqual([5, 20, 5, 45])
  expect(group()(5)).toBeUndefined()
  expect(values.at(-1)).toBe(0)
})

it('completes empty and instantaneous steps in one frame', () => {
  expect(
    sequence(parallel(), sequence(), repeat(delay(5), 0), delay(0))()(0),
  ).toBe(0)
  expect(repeat(delay(5), 3)()(17)).toBe(15)
})

it.each([-1, NaN, Infinity])('rejects invalid timing %s', value => {
  expect(() => delay(value)).toThrow(RangeError)
  expect(() => repeat(delay(0), value)).toThrow(RangeError)
})

it('rejects fractional passes', () => {
  expect(() => repeat(delay(0), 1.5)).toThrow(RangeError)
})

it('rejects incomplete host scheduling and still accepts a custom frame scheduler', () => {
  const scheduler = createFrames()
  const request = vi.fn<(tick: (time: number) => void) => number>(() => 0)

  vi.stubGlobal('requestAnimationFrame', request)
  vi.stubGlobal('cancelAnimationFrame', undefined)

  try {
    const player = createAnimationController(delay(10))

    expect(() => player.play()).toThrow('Provide a frame scheduler')
    expect(player.getStatus()).toBe('cancelled')
    expect(request).not.toHaveBeenCalled()
    const fallback = createAnimationController(delay(10), {
      scheduler,
    })

    fallback.play()
    scheduler.tick(0)
    scheduler.tick(10)
    expect(fallback.getStatus()).toBe('completed')
  } finally {
    vi.unstubAllGlobals()
  }
})

it('honors a pause during a frame and preserves completion if the callback throws', () => {
  const scheduler = createFrames()
  const onUpdate = vi.fn<() => void>()
  const error = new Error('completion')
  const player = animate(sample, {
    scheduler,
    onUpdate,
    onComplete() {
      throw error
    },
  })

  onUpdate.mockImplementationOnce(() => player.pause())
  scheduler.tick(0)
  expect(player.getStatus()).toBe('paused')
  expect(scheduler.frames.size).toBe(0)
  player.resume()
  scheduler.tick(50)
  expect(() => scheduler.tick(70)).toThrow(error)
  expect(player.getStatus()).toBe('completed')
  expect(scheduler.frames.size).toBe(0)
})
