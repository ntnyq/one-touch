import { createLongPress, createPan, createTap } from '@one-touch/recognizers'
import { expect, expectTypeOf, it } from 'vitest'
import { createPluginTester } from '../src/index.ts'

it('uses press and release for default and simultaneous contacts', () => {
  const tester = createPluginTester(createTap())

  expect(tester).not.toHaveProperty('start')
  expect(tester).not.toHaveProperty('end')

  tester.press()
  expect(tester.points.map(point => point.id)).toStrictEqual([1])
  tester.release()
  expect(tester.points).toStrictEqual([])

  tester.press([
    {
      id: 3,
    },
    {
      id: 7,
    },
    {
      id: 9,
    },
  ])
  expect(tester.points.map(point => point.id)).toStrictEqual([3, 7, 9])
  tester.release([3, 9])
  expect(tester.points.map(point => point.id)).toStrictEqual([7])
  tester.cancel()
  expect(tester.points).toStrictEqual([])
  tester.destroy()
})

it('records typed events and live contacts in delivery order', () => {
  const tester = createPluginTester(
    createPan({
      threshold: 5,
    }),
  )

  tester.press({
    x: 0,
  })
  tester.move({
    x: 10,
  })
  expect(tester.points[0]?.x).toBe(10)
  tester.release()
  expect(tester.events.map(event => event.name)).toStrictEqual([
    'panStart',
    'pan',
    'panEnd',
  ])
  expect(tester.events[1]?.payload.movement.x).toBe(10)
  expect(tester.points).toStrictEqual([])
  tester.destroy()
  expect(tester.traces.at(-1)?.kind).toBe('destroy')
  expect(() => tester.press()).toThrow('Driver destroyed')
})

it('cancels pending holds and accepts a new contact after reset', () => {
  const tester = createPluginTester(
    createLongPress({
      delay: 100,
    }),
    {
      longPress: {
        delay: 50,
      },
    },
  )

  tester.press()
  tester.advance(49)
  tester.reset()
  tester.advance(1)
  expect(tester.events).toStrictEqual([])
  tester.press()
  tester.advance(50)
  expectTypeOf(tester.events[0]!.name).toEqualTypeOf<'longPress'>()
  expect(tester.events[0]?.name).toBe('longPress')
  tester.release()
  tester.press()
  tester.destroy()
  expect(tester.clock.getPendingCount()).toBe(0)
})

it('keeps event history while clearing double tap candidates and delayed work', () => {
  const tester = createPluginTester(
    createTap({
      doubleTap: {
        interval: 200,
      },
    }),
  )

  tester.tap()
  tester.reset()
  tester.tap()
  tester.advance(200)
  expect(tester.events.map(event => event.name)).toStrictEqual([
    'tap',
    'tap',
    'singleTap',
  ])
  tester.destroy()
})
