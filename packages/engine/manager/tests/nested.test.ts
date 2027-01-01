import { createSession } from '@one-touch/core'
import { createGestureDriver } from '@one-touch/test-utils'
import { expect, it } from 'vitest'
import { createNestedGesture } from '../src/index.ts'

it('hands off once at the boundary and leaves vertical input to native scrolling', () => {
  const log: string[] = []
  const createLoggingGesture = (name: string) =>
    createSession({
      onInput: f => log.push(`${name} ${f.type} ${f.center.x}`),
    })
  const child = createLoggingGesture('child')
  const parent = createLoggingGesture('parent')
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
    {
      native: (_, d) => Math.abs(d.y) > Math.abs(d.x),
    },
  )

  function sendNestedInput(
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

  sendNestedInput('start', 20)
  sendNestedInput('move', 10)
  sendNestedInput('move', 12)
  sendNestedInput('move', 5)
  sendNestedInput('end', 5, 0, false)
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
  sendNestedInput('start', 0)
  sendNestedInput('move', 0, 20)
  sendNestedInput('move', 50, 20)
  sendNestedInput('end', 50, 0, false)
  expect(log).toStrictEqual(['child start 0', 'child cancel 0'])
  sendNestedInput('start', 2)
  expect(log.at(-1)).toBe('child start 2')
  nested.destroy()
  expect(child.getState()).toBeUndefined()
  expect(parent.getState()).toBeUndefined()
})

it('rejects oversized and reversed segments and can resume after disabling', () => {
  const child = createSession()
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

  function feedHorizontalInput(type: 'start' | 'move', x: number) {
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

  feedHorizontalInput('start', 0)
  expect(() => feedHorizontalInput('move', 10)).toThrow(RangeError)
  nested.disable()
  expect(child.getState()).toBeUndefined()
  nested.enable()
  feedHorizontalInput('start', 10)
  expect(() => feedHorizontalInput('move', -10)).toThrow(RangeError)
  nested.cancel()
  nested.destroy()
})

it('keeps native ownership through reversals when reselection is enabled', () => {
  const child = createSession()
  const driver = createGestureDriver(() =>
    createNestedGesture(
      [
        {
          gesture: child,
        },
      ],
      {
        native: (_, delta) => delta.x > 0,
        reselectOnDirectionChange: true,
      },
    ),
  )

  driver.press()
  driver.move({
    x: 10,
  })
  driver.move({
    x: -10,
  })
  expect(child.getState()).toBeUndefined()
  driver.release()
  driver.press()
  expect(child.getState()?.isFirst).toBe(true)
  driver.destroy()
  child.destroy()
})
