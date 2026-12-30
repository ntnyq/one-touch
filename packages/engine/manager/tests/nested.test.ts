import { createGesture } from '@one-touch/core'
import { expect, it } from 'vitest'
import { createNestedGesture } from '../src/index.ts'

it('hands off once at the boundary and leaves vertical input to native scrolling', () => {
  const log: string[] = []
  const make = (name: string) =>
    createGesture({
      onInput: f => log.push(`${name} ${f.type} ${f.center.x}`),
    })
  const child = make('child')
  const parent = make('parent')
  const nested = createNestedGesture(
    [
      {
        gesture: child,
        accepts: (_, d) => d.x <= 0,
      },
      {
        gesture: parent,
      },
    ],
    (_, d) => Math.abs(d.y) > Math.abs(d.x),
  )

  function send(
    type: 'start' | 'move' | 'end',
    x: number,
    y = 0,
    active = true,
  ) {
    const points = [
      {
        id: 1,
        x,
        y,
      },
    ]

    nested.feed({
      type,
      timeStamp: log.length,
      points: points.slice(0, Number(active)),
      changedPoints: points,
    })
  }

  send('start', 20)
  send('move', 10)
  send('move', 12)
  send('move', 5)
  send('end', 5, 0, false)
  expect(log).toStrictEqual([
    'child start 20',
    'child move 10',
    'child cancel 10',
    'parent start 10',
    'parent move 12',
    'parent move 5',
    'parent end 5',
  ])
  log.length = 0
  send('start', 0)
  send('move', 0, 20)
  send('move', 50, 20)
  send('end', 50, 0, false)
  expect(log).toStrictEqual(['child start 0', 'child cancel 0'])
  send('start', 2)
  nested.destroy()
  expect(child.getState()).toBeUndefined()
  expect(parent.getState()).toBeUndefined()
})

it('rejects oversized and reversed segments and can resume after disabling', () => {
  const child = createGesture()
  const nested = createNestedGesture([
    {
      gesture: child,
      accepts(_, d) {
        return {
          x: d.x * 2,
          y: d.y,
        }
      },
    },
  ])

  function feed(type: 'start' | 'move', x: number) {
    const points = [
      {
        id: 0,
        x,
        y: 0,
      },
    ]

    nested.feed({
      type,
      points,
      changedPoints: points,
      timeStamp: 10,
    })
  }

  feed('start', 0)
  expect(() => feed('move', 10)).toThrow(RangeError)
  nested.disable()
  expect(child.getState()).toBeUndefined()
  nested.enable()
  feed('start', 10)
  expect(() => feed('move', -10)).toThrow(RangeError)
  nested.cancel()
  nested.destroy()
})
