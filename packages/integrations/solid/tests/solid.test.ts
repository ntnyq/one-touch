// @vitest-environment happy-dom
/// <reference lib="dom" />
import { createDOMDriver } from '@one-touch/test-utils/dom'
import { createTap } from 'one-touch/recognizers'
import { createRoot, createSignal } from 'solid-js'
import { expect, it, vi } from 'vitest'
import { createGesture, createPluginGesture } from '../src/index.ts'

vi.mock('solid-js', () => vi.importActual('solid-js/dist/solid.js'))

it('updates a live gesture and cleans up each Solid owner', () => {
  const el = document.createElement('div')
  const driver = createDOMDriver(el)
  const calls: string[] = []
  const [label, setLabel] = createSignal('old')
  const { dispose, gesture } = createRoot(stop => {
    const binding = createGesture(() => {
      const text = label()

      return {
        onTap: () => calls.push(text),
        touchAction: 'none',
      }
    })

    binding.ref(el)

    return {
      dispose: stop,
      gesture: binding.gesture,
    }
  })

  driver.press()
  setLabel('new')
  driver.release()
  expect(gesture.getPluginOptions('tap')).toBeDefined()
  dispose()
  expect(gesture.getPluginOptions('tap')).toBeUndefined()
  driver.tap()
  const cleanup = createRoot(stop => {
    createPluginGesture({
      plugins: [createTap()],
      options: {
        tap: {
          tolerance: 7,
        },
      },
      onTap: () => calls.push('again'),
    }).ref(el)

    return stop
  })

  driver.tap()
  cleanup()
  driver.destroy()
  expect(calls).toStrictEqual(['new', 'again'])
})

it('releases an optionless binding when its owner is disposed during a press', () => {
  const el = document.createElement('div')
  const driver = createDOMDriver(el)
  const { gesture, dispose } = createRoot(stop => {
    const binding = createGesture()

    binding.ref(el)

    return {
      gesture: binding.gesture,
      dispose: stop,
    }
  })

  driver.press()
  expect(gesture.getState()).toBeDefined()
  dispose()
  driver.release()
  driver.press()
  expect(gesture.getState()).toBeUndefined()
  expect(gesture.getPlugins()).toBeUndefined()
  driver.destroy()
})

it('recomputes the host policy when a signal changes the preset', () => {
  const el = document.createElement('div')
  const [names, setNames] = createSignal<('tap' | 'pan')[]>(['pan'])

  el.style.touchAction = 'pan-x'
  const dispose = createRoot(stop => {
    createGesture(() => ({
      only: names(),
      touchAction: 'compute',
    })).ref(el)

    return stop
  })

  expect(el.style.touchAction).toBe('pinch-zoom')
  setNames(['tap'])
  expect(el.style.touchAction).toBe('manipulation')
  setNames([])
  expect(el.style.touchAction).toBe('auto')
  dispose()
  expect(el.style.touchAction).toBe('pan-x')
})
