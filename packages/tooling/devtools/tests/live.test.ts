import { createGesture } from 'one-touch'
import { createRaceRule } from 'one-touch/manager'
import { expect, it, vi } from 'vitest'
import { createLiveDebugger } from '../src/index.ts'

it('tracks motion, arbitration and failure frames without raw events', () => {
  const notify = vi.fn<() => void>()
  const live = createLiveDebugger(notify)
  const gesture = createGesture({
    ...live,
    rules: [createRaceRule('pan', 'swipe')],
  })
  const point = {
    id: 1,
    x: 0,
    y: 0,
  }
  const moved = {
    ...point,
    x: 40,
  }

  gesture.feed({
    type: 'start',
    timeStamp: 0,
    points: [point],
    changedPoints: [point],
    rawEvent: {
      secret: true,
    },
  })
  gesture.feed({
    type: 'move',
    timeStamp: 20,
    points: [moved],
    changedPoints: [moved],
  })
  const state = live.getState()

  expect(notify).toHaveBeenCalledTimes(2)
  expect(state.sample).toMatchObject({
    speed: 2,
    direction: 'right',
  })
  expect(state.sample).not.toHaveProperty('rawEvent')
  expect(state.decisions).toContainEqual(
    expect.objectContaining({
      plugin: 'swipe',
      reason: 'Lost competition',
      frameIndex: 1,
    }),
  )
  expect(state.decisions).toContainEqual(
    expect.objectContaining({
      plugin: 'pan',
      kind: 'event',
    }),
  )
  gesture.feed({
    type: 'start',
    timeStamp: 25,
    points: [
      moved,
      {
        ...point,
        id: 2,
      },
    ],
    changedPoints: [
      {
        ...point,
        id: 2,
      },
    ],
  })
  expect(live.getState().sample?.speed).toBe(0)
  gesture.reset()
  expect(live.getState().decisions).toStrictEqual([])
  expect(state.decisions.length).toBeGreaterThan(0)
  gesture.destroy()
})

it('reports direction on simultaneous samples without dividing by zero', () => {
  const live = createLiveDebugger()
  const gesture = createGesture({
    ...live,
  })

  function send(
    type: 'start' | 'move',
    timeStamp: number,
    x: number,
    y: number,
  ) {
    const point = {
      id: 1,
      x,
      y,
    }

    gesture.feed({
      type,
      timeStamp,
      points: [point],
      changedPoints: [point],
    })

    return live.getState().sample
  }

  send('start', 0, 0, 0)
  expect(send('move', 0, -4, 4)).toMatchObject({
    direction: 'left',
    speed: 0,
  })
  expect(send('move', 5, -4, -6)).toMatchObject({
    direction: 'up',
    speed: 2,
  })
  expect(send('move', 10, -4, 9)).toMatchObject({
    direction: 'down',
    speed: 3,
  })
  expect(send('move', 15, -4, 9)).toMatchObject({
    direction: 'none',
    speed: 0,
  })
  gesture.destroy()
})
