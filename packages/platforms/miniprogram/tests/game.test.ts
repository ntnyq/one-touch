import { createSession } from '@one-touch/core'
import type { TouchEventLike } from '@one-touch/core'
import { it, expect, vi } from 'vitest'
import { bindMiniGame } from '../src/index.ts'

function createChannel() {
  const listeners = new Set<(event: TouchEventLike) => void>()

  return {
    listeners,
    add: vi.fn<(listener: (event: TouchEventLike) => void) => void>(
      (listener: (event: TouchEventLike) => void) => {
        listeners.add(listener)
      },
    ),
    remove: vi.fn<(listener: (event: TouchEventLike) => void) => void>(
      (listener: (event: TouchEventLike) => void) => {
        listeners.delete(listener)
      },
    ),
    send(event: TouchEventLike) {
      listeners.forEach(listener => listener(event))
    },
  }
}

function createGame() {
  const [start, move, end, cancel] = [
    createChannel(),
    createChannel(),
    createChannel(),
    createChannel(),
  ] as const

  return {
    start,
    move,
    end,
    cancel,
    target: {
      onTouchStart: start.add,
      offTouchStart: start.remove,
      onTouchMove: move.add,
      offTouchMove: move.remove,
      onTouchEnd: end.add,
      offTouchEnd: end.remove,
      onTouchCancel: cancel.add,
      offTouchCancel: cancel.remove,
    },
  }
}

const touch = {
  identifier: 1,
  clientX: 10,
  clientY: 20,
}
const event = {
  timeStamp: 0,
  touches: [touch],
  changedTouches: [touch],
}

it('removes only its own listeners and discards queued events after unbinding', () => {
  const { target, start, move, end, cancel } = createGame()
  const calls: string[] = []
  const gesture = createSession({
    onInput: frame => calls.push(frame.type),
  })
  const stop = bindMiniGame(target, gesture)
  const other = createSession()
  const finish = bindMiniGame(target, other)
  const [queued] = start.listeners

  start.send(event)
  move.send(event)
  end.send({
    ...event,
    touches: [],
  })
  start.send(event)
  cancel.send(event)
  start.send(event)
  stop()
  stop()
  queued?.(event)
  expect(calls).toStrictEqual([
    'start',
    'move',
    'end',
    'start',
    'cancel',
    'start',
    'cancel',
  ])
  expect(other.getState()?.rawEvent).toBe(event)
  finish()

  for (const entry of [start, move, end, cancel]) {
    expect(entry.listeners.size).toBe(0)
    expect(entry.remove).toHaveBeenCalledTimes(2)
  }
})

it('rolls back previous subscriptions when registration fails', () => {
  const { target, start, move, end } = createGame()
  const error = new Error('unavailable')

  end.add.mockImplementation(() => {
    throw error
  })
  expect(() => bindMiniGame(target, createSession())).toThrow(error)
  expect(start.listeners.size + move.listeners.size).toBe(0)
})

it('cancels and finishes cleanup even if a removal throws', () => {
  const { target, start, cancel } = createGame()
  const gesture = createSession()
  const stop = bindMiniGame(target, gesture)

  start.send(event)
  cancel.remove.mockImplementation(() => {
    throw new Error('detached')
  })
  expect(stop).toThrow('detached')
  expect(start.listeners.size).toBe(0)
  expect(gesture.getState()).toBeUndefined()
  stop()
})

it('reserves each game and session pair only until cleanup or rollback', () => {
  const { target, start, end } = createGame()
  const gesture = createSession()
  const error = new Error('host')

  end.add.mockImplementationOnce(listener => {
    end.listeners.add(listener)

    throw error
  })
  expect(() => bindMiniGame(target, gesture)).toThrow(error)
  expect(end.listeners.size).toBe(0)
  const stop = bindMiniGame(target, gesture)

  expect(() => bindMiniGame(target, gesture)).toThrow('already bound')
  expect(start.listeners.size).toBe(1)
  end.remove.mockImplementationOnce(() => {
    throw error
  })
  expect(stop).toThrow(error)
  const release = bindMiniGame(target, gesture)

  stop()
  expect(() => bindMiniGame(target, gesture)).toThrow('already bound')
  release()
})
