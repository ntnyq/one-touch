import { definePlugin } from '@one-touch/plugin'
import { createLongPress } from '@one-touch/recognizers'
import { createTestClock } from '@one-touch/test-utils'
import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
import { expect, it, vi } from 'vitest'
import { createPluginBinding } from '../src/index.ts'

it('separates browser buttons from plugin settings across policy changes and removal', () => {
  const buttons = definePlugin({
    name: 'buttons',
    defaults: {
      enabled: true,
    },
    events: [],
    setup({ options }) {
      return {
        extension: {
          enabled: options.enabled,
        },
        onFrame() {},
      }
    },
  })
  const plugins = [buttons] as const
  const controller = createPluginBinding<typeof plugins>()
  const { gesture } = controller.binding

  controller.update({
    plugins,
    buttons: 1,
  })
  expect(gesture.getPluginOptions('buttons')?.overrides).toBeUndefined()
  const first = gesture.extensions.buttons

  controller.update({
    plugins,
    buttons: 2,
  })
  expect(gesture.extensions.buttons).toBe(first)
  controller.update({
    plugins,
    buttons: 2,
    options: {
      buttons: {
        enabled: false,
      },
    },
  })
  expect(gesture.extensions.buttons?.enabled).toBe(false)
  const second = gesture.extensions.buttons

  controller.update({
    plugins,
    buttons: 1,
    options: {
      buttons: {
        enabled: false,
      },
    },
  })
  expect(gesture.extensions.buttons).toBe(second)
  controller.update({
    plugins,
    buttons: 1,
  })
  expect(gesture.extensions.buttons?.enabled).toBe(true)
  expect(gesture.getPluginOptions('buttons')?.overrides).toBeUndefined()
  controller.dispose()
})

it('retains callbacks, subscriptions and timers when a nested override is rejected', () => {
  const plugins = [createLongPress()] as const
  const controller = createPluginBinding<typeof plugins>()
  const { gesture, handlers } = controller.binding
  const clock = createTestClock()
  const driver = createMiniProgramDriver(handlers, clock)
  const original = vi.fn<() => void>()
  const latest = vi.fn<() => void>()
  const once = vi.fn<() => void>()
  const update = (delay: number, onLongPress: () => void) =>
    controller.update({
      plugins,
      clock,
      options: {
        longPress: {
          delay,
        },
      },
      onLongPress,
    })

  update(300, original)
  gesture.once('longPress', once)
  driver.press()
  driver.advance(200)
  const frame = gesture.getState()
  const settings = gesture.getPluginOptions('longPress')

  update(300, latest)
  expect(() => update(-1, original)).toThrow(RangeError)
  expect(gesture.getState()).toBe(frame)
  expect(gesture.getPluginOptions('longPress')).toStrictEqual(settings)
  expect(clock.getPendingCount()).toBe(1)
  driver.advance(100)
  expect(original).not.toHaveBeenCalled()
  expect(latest).toHaveBeenCalledOnce()
  expect(once).toHaveBeenCalledOnce()
  controller.dispose()
  driver.destroy()
})

it('validates the override map before comparing it with the current binding', () => {
  const plugins = [createLongPress()] as const
  const controller = createPluginBinding<typeof plugins>()
  const config = {
    plugins,
  }

  Object.setPrototypeOf(config, {
    options: {
      longPress: {
        delay: 8,
      },
    },
  })
  controller.update(config)
  const { gesture } = controller.binding
  const installed = gesture.extensions.longPress

  expect(gesture.getPluginOptions('longPress')?.overrides).toBeUndefined()

  for (const options of [false, 0, '', [], null]) {
    const malformed = {
      plugins,
      options,
    }

    // @ts-expect-error Invalid JavaScript inputs cannot replace the installation.
    expect(() => controller.update(malformed)).toThrow(TypeError)
  }

  expect(gesture.extensions.longPress).toBe(installed)
  controller.dispose()
})

it('keeps the hold deadline when a reactive update adds an undefined field', () => {
  const plugins = [createLongPress()] as const
  const controller = createPluginBinding<typeof plugins>()
  const clock = createTestClock()
  const onLongPress = vi.fn<() => void>()
  const driver = createMiniProgramDriver(controller.binding.handlers, clock)
  const config = {
    plugins,
    clock,
    onLongPress,
  }

  controller.update({
    ...config,
    options: {
      longPress: {
        delay: 100,
      },
    },
  })
  driver.press()
  driver.advance(70)
  controller.update({
    ...config,
    options: {
      // @ts-expect-error JavaScript bindings can supply explicit undefined values.
      longPress: {
        delay: 100,
        tolerance: undefined,
      },
    },
  })
  driver.advance(30)
  expect(onLongPress).toHaveBeenCalledOnce()
  controller.dispose()
  driver.destroy()
})
