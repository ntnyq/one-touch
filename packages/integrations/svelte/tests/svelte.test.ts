// @vitest-environment happy-dom
/// <reference lib="dom" />
import { createDOMDriver } from '@one-touch/test-utils/dom'
import { createLongPress, createTap } from 'one-touch/recognizers'
import { expect, it, vi } from 'vitest'
import { gesture, pluginGesture } from '../src/index.ts'

it('updates actions during a press and remounts without stale listeners', () => {
  const el = document.createElement('div')
  const driver = createDOMDriver(el)
  const old = vi.fn<() => void>()
  const next = vi.fn<() => void>()
  const action = gesture(el, {
    onTap: old,
  })

  const once = vi.fn<() => void>()

  action.gesture.once('tap', once)
  driver.press()
  action.update({
    onTap: next,
  })
  driver.release()
  action.update(undefined)
  driver.tap()
  expect(action.gesture.getDependencyGraph()?.nodes).toContain('pan')
  action.destroy()
  expect(action.gesture.getPlugins()).toBeUndefined()
  driver.tap()
  const plugin = pluginGesture(el, {
    plugins: [createTap()],
    onTap: next,
  })

  const onTap = vi.fn<() => void>()

  plugin.gesture.subscribe('tap', onTap)
  expect(plugin.gesture.extensions.tap?.hasPendingTap()).toBe(false)
  driver.tap()
  expect(plugin.gesture.getDependencyGraph()?.nodes).toStrictEqual(['tap'])
  plugin.destroy()
  expect(plugin.gesture.getPluginOptions('tap')).toBeUndefined()
  expect(plugin.gesture.extensions.tap).toBeUndefined()
  expect(once).toHaveBeenCalledOnce()
  expect(onTap).toHaveBeenCalledOnce()
  driver.destroy()
  expect(old).not.toHaveBeenCalled()
  expect(next).toHaveBeenCalledTimes(2)
})

it('retains DOM input, timing and subscriptions when a replacement cannot bind', () => {
  const el = document.createElement('div')
  const driver = createDOMDriver(el)
  const { clock } = driver
  const called = vi.fn<() => void>()
  const cancelled = vi.fn<() => void>()
  const action = pluginGesture(el, {
    plugins: [createLongPress()],
    options: {
      longPress: {
        delay: 300,
      },
    },
    touchAction: 'pan-y',
    clock,
  })
  const hold = action.gesture.extensions.longPress
  const stop = action.gesture.subscribe('longPress', cancelled)

  action.gesture.once('longPress', called)
  driver.press()
  driver.advance(200)
  expect(() =>
    action.update({
      plugins: [createLongPress()],
      clock,
      touchAction: 'none',
      preventClick: true,
    }),
  ).toThrow('panEnd')
  expect(action.gesture.extensions.longPress).toBe(hold)
  expect(el.style.touchAction).toBe('pan-y')
  stop()
  driver.advance(100)
  expect(called).toHaveBeenCalledOnce()
  expect(cancelled).not.toHaveBeenCalled()
  driver.release()
  expect(action.gesture.getState()).toBeUndefined()
  action.update({
    plugins: [
      createLongPress({
        delay: 50,
      }),
    ],
    clock,
    touchAction: 'none',
    onLongPress: called,
  })
  expect(el.style.touchAction).toBe('none')
  driver.press()
  driver.advance(50)
  expect(called).toHaveBeenCalledTimes(2)
  action.destroy()
  expect(el.style.touchAction).not.toBe('pan-y')
  driver.destroy()
})

it('starts without action parameters and releases its host when destroyed mid-press', () => {
  const el = document.createElement('div')
  const action = gesture(el)
  const driver = createDOMDriver(el)
  const tap = vi.fn<() => void>()

  action.gesture.subscribe('tap', tap)
  driver.tap()
  driver.press()
  action.destroy()
  driver.release()
  driver.tap()
  expect(tap).toHaveBeenCalledOnce()
  expect(action.gesture.getState()).toBeUndefined()
  driver.destroy()
})

it('keeps a tap subscription across removal and reinstallation of its provider', () => {
  const el = document.createElement('div')
  const driver = createDOMDriver(el)
  const tap = vi.fn<() => void>()
  const action = gesture(el)
  const stop = action.gesture.subscribe('tap', tap)

  action.update({
    only: ['pan'],
    touchAction: 'compute',
  })
  expect(el.style.touchAction).toBe('pinch-zoom')
  driver.tap()
  expect(tap).not.toHaveBeenCalled()
  action.update({
    only: ['tap'],
    touchAction: 'compute',
  })
  expect(el.style.touchAction).toBe('manipulation')
  driver.tap()
  expect(tap).toHaveBeenCalledOnce()
  stop()
  action.destroy()
  expect(el.style.touchAction).toBe('')
  driver.destroy()
})
