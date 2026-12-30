import { createRaceRule } from '@one-touch/manager'
import { definePlugin } from '@one-touch/plugin'
import { createTestClock } from '@one-touch/test-utils'
import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
import { expect, it, vi } from 'vitest'
import { createBinding } from '../src/index.ts'

const touch = {
  identifier: 0,
  clientX: 4,
  clientY: 7,
}
const start = {
  timeStamp: 0,
  touches: [touch],
  changedTouches: [touch],
}
const end = {
  ...start,
  timeStamp: 20,
  touches: [],
}

it('keeps live sessions across callback and equivalent rule updates', () => {
  const clock = createTestClock()
  const controller = createBinding()
  const { handlers, gesture } = controller.binding
  const first = vi.fn<() => void>()
  const second = vi.fn<() => void>()

  controller.update({
    clock,
    onLongPress: first,
    rules: [createRaceRule('longPress', 'pan')],
  })
  const driver = createMiniProgramDriver(handlers, clock)

  driver.press({
    id: 0,
    x: 4,
    y: 7,
  })
  const frame = gesture.getState()

  controller.update({
    clock,
    onLongPress: second,
    rules: [createRaceRule('longPress', 'pan')],
  })
  expect(gesture.getState()).toBe(frame)
  driver.advance(500)
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledOnce()
  controller.dispose()
  driver.destroy()
  expect(handlers.onTouchStart(start)).toBeUndefined()
})

it('resets on threshold changes, supports a fresh mount and honors permanent destruction', () => {
  const controller = createBinding()
  const { gesture, handlers } = controller.binding
  const tap = vi.fn<() => void>()
  const options = {
    tap: {
      maxDuration: 10,
    },
    onTap: tap,
  }

  controller.update(options)
  handlers.onTouchStart(start)
  options.tap.maxDuration = 30
  controller.update(options)
  expect(handlers.onTouchEnd(end)).toBeUndefined()
  controller.dispose()
  controller.update(options)
  handlers.onTouchStart(start)
  handlers.onTouchEnd(end)
  expect(tap).toHaveBeenCalledOnce()
  gesture.destroy()
  controller.update(options)
  expect(handlers.onTouchStart(start)).toBeUndefined()
})

it('initializes custom plugins on commit and releases them once per mount', () => {
  const destroy = vi.fn<() => void>()
  const setup = vi.fn<() => { onFrame: () => void; destroy: () => void }>(
    () => ({
      onFrame() {},
      destroy,
    }),
  )
  const plugin = definePlugin({
    name: 'trace',
    events: [],
    setup,
  })
  const controller = createBinding<unknown, readonly [typeof plugin]>()

  expect(setup).not.toHaveBeenCalled()
  controller.update({
    plugins: [plugin],
  })
  controller.update({
    plugins: [plugin],
  })
  expect(setup).toHaveBeenCalledOnce()
  controller.dispose()
  controller.dispose()
  expect(destroy).toHaveBeenCalledOnce()
})

it('preserves disabled input across changes to recognizer settings', () => {
  const controller = createBinding()
  const { gesture, handlers } = controller.binding

  controller.update({})
  gesture.disable()
  controller.update({
    pan: {
      threshold: 12,
    },
  })
  expect(handlers.onTouchStart(start)).toBeUndefined()
  gesture.enable()
  expect(handlers.onTouchStart(start)?.isFirst).toBe(true)
  controller.dispose()
})

declare module '@one-touch/plugin' {
  interface GestureOptionsMap {
    sensitivity: number
  }
}

it('passes top-level plugin values and reinstalls only on changes', () => {
  const values: (number | undefined)[] = []
  const plugin = definePlugin({
    name: 'sensitivity',
    events: [],
    setup({ options }) {
      values.push(options)

      return {
        onFrame() {},
      }
    },
  })
  const plugins = [plugin] as const
  const controller = createBinding<unknown, typeof plugins>()

  controller.update({
    plugins,
    sensitivity: 0,
  })
  controller.update({
    plugins,
    sensitivity: 0,
  })
  controller.update({
    plugins,
    sensitivity: 3,
  })
  controller.dispose()
  expect(values).toStrictEqual([0, 3])
})

it('updates trace callbacks while keeping the current gesture and injected timer', () => {
  const controller = createBinding()
  const cancel = vi.fn<() => void>()
  const clock = {
    getTime: () => 0,
    schedule: () => cancel,
  }
  const first: string[] = []
  const second: string[] = []
  const onLongPress = vi.fn<() => void>()

  controller.update({
    clock,
    onLongPress,
    trace: entry => first.push(entry.kind),
  })
  const driver = createMiniProgramDriver(controller.binding.handlers)

  driver.press({
    id: 0,
    x: 4,
    y: 7,
  })
  controller.update({
    clock,
    onLongPress,
    trace: entry => second.push(entry.kind),
  })
  driver.advance(20)
  driver.release(0)
  driver.destroy()
  controller.dispose()
  expect(first).toStrictEqual(['input', 'event'])
  expect(second[0]).toBe('input')
  expect(second.at(-1)).toBe('destroy')
  expect(cancel).toHaveBeenCalledOnce()
})

it('retains contacts for a stable mapper and resets on coordinate changes', () => {
  const controller = createBinding()
  const { handlers, gesture } = controller.binding
  const mapPoint = vi.fn<() => { x: number; y: number }>().mockReturnValue({
    x: 10,
    y: 30,
  })

  controller.update({
    mapPoint,
  })
  handlers.onTouchStart(start)
  controller.update({
    mapPoint,
    onTap: () => {},
  })
  expect(gesture.getState()?.center).toStrictEqual({
    x: 10,
    y: 30,
  })
  controller.update({
    mapPoint() {
      return {
        x: 20,
        y: 40,
      }
    },
  })
  expect(gesture.getState()).toBeUndefined()
  expect(handlers.onTouchStart(start)?.center.x).toBe(20)
  controller.dispose()
})
