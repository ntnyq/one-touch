import { expect, it, vi } from 'vitest'
import { createLogicalClock } from '../src/index.ts'

it('orders ties by registration, including nested zero-delay tasks', () => {
  const { clock, advanceTo } = createLogicalClock()
  const log: string[] = []

  clock.schedule(8, () => log.push('last'))
  clock.schedule(5, () => {
    log.push('first')
    clock.schedule(0, () => log.push('nested'))
  })
  clock.schedule(5, () => log.push('second'))
  expect(Array.from(advanceTo(10))).toStrictEqual([5, 0, 0, 3, 2])
  expect(log).toStrictEqual(['first', 'second', 'nested', 'last'])
  expect(clock.getTime()).toBe(10)
})

it('honors cancellation while waiting and unlocks on iterator return', () => {
  const { clock, advanceTo, getPendingCount, clear } = createLogicalClock()
  const run = vi.fn<() => void>()
  const cancel = clock.schedule(2, run)
  const steps = advanceTo(10)

  expect(steps.next().value).toBe(2)
  expect(() => Array.from(advanceTo())).toThrow(RangeError)
  cancel()
  cancel()
  expect(steps.next().value).toBe(8)
  steps.return()
  expect(clock.getTime()).toBe(2)
  clock.schedule(1, run)
  clear()
  expect(getPendingCount()).toBe(0)
  expect(Array.from(advanceTo(5))).toStrictEqual([3])
  expect(run).not.toHaveBeenCalled()
})

it('keeps logical deadlines ordered when work arrives during a wait', () => {
  const { clock, advanceTo, getPendingCount } = createLogicalClock()
  const times: number[] = []
  const recordClockTime = () => times.push(clock.getTime())
  const steps = advanceTo(10)

  clock.schedule(8, recordClockTime)
  expect(steps.next().value).toBe(8)
  clock.schedule(3, recordClockTime)
  expect(Array.from(steps)).toStrictEqual([0, 2])
  expect(times).toStrictEqual([3, 8])
  expect(getPendingCount()).toBe(0)
})

it('rejects invalid delays, overflow and backwards targets without changing time', () => {
  const { clock, advanceTo, getPendingCount } = createLogicalClock()

  Array.from(advanceTo(Number.MAX_VALUE))

  for (const delay of [-1, Number.NaN, Infinity, -Infinity, Number.MAX_VALUE]) {
    expect(() => clock.schedule(delay, () => {})).toThrow(RangeError)
  }

  for (const target of [0, Number.NaN, -Infinity]) {
    expect(() => Array.from(advanceTo(target))).toThrow(RangeError)
  }

  expect(getPendingCount()).toBe(0)
  expect(clock.getTime()).toBe(Number.MAX_VALUE)
})

it('resumes remaining tasks after a callback throws', () => {
  const { clock, advanceTo, getPendingCount } = createLogicalClock()
  const error = new Error('callback')
  const run = vi.fn<() => void>()

  clock.schedule(3, () => {
    throw error
  })
  clock.schedule(3, run)
  expect(() => Array.from(advanceTo(5))).toThrow(error)
  expect(clock.getTime()).toBe(3)
  expect(getPendingCount()).toBe(1)
  expect(Array.from(advanceTo())).toStrictEqual([0])
  expect(run).toHaveBeenCalledOnce()
})

it('limits recursive callbacks per advance and retains the next task', () => {
  const { clock, advanceTo, getPendingCount } = createLogicalClock()
  const repeat = vi.fn<() => void>(() => {
    clock.schedule(0, repeat)
  })

  clock.schedule(0, repeat)
  expect(() => Array.from(advanceTo())).toThrow('Logical timer limit exceeded')
  expect(repeat).toHaveBeenCalledTimes(10000)
  expect(getPendingCount()).toBe(1)
  repeat.mockImplementationOnce(() => {})
  Array.from(advanceTo())
  expect(repeat).toHaveBeenCalledTimes(10001)
  expect(getPendingCount()).toBe(0)
})
