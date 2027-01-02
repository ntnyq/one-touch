// @vitest-environment happy-dom
/// <reference lib="dom" />
import { createTestClock } from '@one-touch/test-utils'
import { createDOMDriver } from '@one-touch/test-utils/dom'
import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
import type { Window as HappyWindow } from 'happy-dom'
import { definePlugin } from 'one-touch/plugin'
import { createTap } from 'one-touch/recognizers'
import { act, createElement, StrictMode, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { assert, expect, it, vi } from 'vitest'
import { usePluginGesture, useGesture } from '../src/index.ts'
import type { GestureBinding } from '../src/index.ts'

declare const happyDOM: HappyWindow['happyDOM']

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

it('keeps callback and handler identities separate under StrictMode', () => {
  const clock = createTestClock()
  const root = createRoot(document.createElement('div'))
  const calls: string[] = []
  const bindings: GestureBinding[] = []

  function Surface({ label }: { label: string }) {
    const binding = useGesture({
      clock,
      onSingleTap: () => calls.push(label),
      tap: {
        tolerance: 4,
      },
    })

    bindings.push(binding)

    return null
  }

  function renderSurface(label: string) {
    flushSync(() =>
      root.render(
        createElement(
          StrictMode,
          null,
          createElement(Surface, {
            label,
          }),
        ),
      ),
    )

    return bindings.at(-1)
  }

  const first = renderSurface('first')

  assert.isDefined(first)
  const driver = createMiniProgramDriver(first.handlers, clock)
  const point = {
    id: 0,
    x: 4,
    y: 7,
  }

  driver.press(point)
  expect(renderSurface('second')).toBe(first)
  driver.advance(20)
  driver.release(0)
  renderSurface('third')
  driver.advance(300)
  expect(calls).toStrictEqual(['third'])
  driver.tap({
    ...point,
    duration: 20,
  })
  root.unmount()
  expect(clock.getPendingCount()).toBe(0)
  driver.advance(300)
  driver.destroy()
  expect(calls).toStrictEqual(['third'])
  expect(first.handlers.onTouchStart(start)).toBeUndefined()
})

it('binds a replacement browser node and restores both scrolling policies', () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const tap = vi.fn<() => void>()

  function Surface({ id }: { id: number }) {
    const { ref } = useGesture({
      touchAction: 'none',
      onTap: tap,
    })

    return createElement('div', {
      key: id,
      ref,
      style: {
        touchAction: 'pan-y',
      },
    })
  }

  function mountSurface(id: number) {
    flushSync(() =>
      root.render(
        createElement(Surface, {
          id,
        }),
      ),
    )

    return container.querySelectorAll('div').item(0)
  }

  const first = mountSurface(1)

  expect(first.style.touchAction).toBe('none')
  const second = mountSurface(2)

  expect(first.style.touchAction).toBe('pan-y')

  for (const element of [first, second]) {
    const driver = createDOMDriver(element)

    driver.tap()
    driver.destroy()
  }

  expect(tap).toHaveBeenCalledOnce()
  root.unmount()
  expect(second.style.touchAction).toBe('pan-y')
})

it('finishes the trace on unmount and ignores stale component handlers', () => {
  const root = createRoot(document.createElement('div'))
  const log: string[] = []
  let binding: GestureBinding | undefined

  function Surface() {
    binding = useGesture({
      trace(entry) {
        log.push(entry.kind)
      },
    })

    return null
  }

  flushSync(() => root.render(createElement(Surface)))
  assert.isDefined(binding)
  const driver = createMiniProgramDriver(binding.handlers)

  driver.press({
    id: 0,
    x: 4,
    y: 7,
  })
  expect(binding.gesture.getDependencyGraph()?.nodes).toContain('pan')
  root.unmount()
  expect(binding.gesture.getPlugins()).toBeUndefined()
  driver.advance(20)
  driver.release(0)
  driver.destroy()
  expect(log.filter(kind => ['input', 'destroy'].includes(kind))).toStrictEqual(
    ['input', 'destroy'],
  )
})

it('maps framework touches before notifying React callbacks', () => {
  const root = createRoot(document.createElement('div'))
  const bindings: GestureBinding[] = []

  function Surface() {
    bindings.push(
      useGesture({
        mapPoint({ x, y }) {
          return {
            x: x * 2,
            y: y * 2,
          }
        },
      }),
    )

    return null
  }

  flushSync(() => root.render(createElement(Surface)))
  expect(bindings.at(-1)?.handlers.onTouchStart(start)?.center).toStrictEqual({
    x: 8,
    y: 14,
  })
  flushSync(() => root.unmount())
  expect(bindings.at(-1)?.handlers.onTouchStart(start)).toBeUndefined()
})

it('keeps one pan across twenty state updates with reordered settings', () => {
  const root = createRoot(document.createElement('div'))
  const log: string[] = []
  let binding: GestureBinding | undefined

  function Surface() {
    const [count, setCount] = useState(0)

    binding = useGesture({
      ...createOrderedSettings(count),
      onPanStart: () => log.push('start'),
      onPan: () => setCount(count + 1),
      onPanEnd: () => log.push(`end ${String(count)}`),
      onPanCancel: () => log.push('cancel'),
    })

    return null
  }

  flushSync(() =>
    root.render(createElement(StrictMode, null, createElement(Surface))),
  )
  assert.isDefined(binding)
  const { handlers } = binding

  handlers.onTouchStart(start)

  for (let i = 1; i <= 20; i++) {
    const point = {
      ...touch,
      clientX: 20 + i,
    }

    flushSync(() =>
      handlers.onTouchMove({
        timeStamp: i,
        touches: [point],
        changedTouches: [point],
      }),
    )
  }

  handlers.onTouchEnd({
    timeStamp: 21,
    touches: [],
    changedTouches: [
      {
        ...touch,
        clientX: 40,
      },
    ],
  })
  expect(log).toStrictEqual(['start', 'end 20'])
  root.unmount()
})

function createOrderedSettings(count: number) {
  const tap = {
    tolerance: 10,
  }
  const pan =
    count % 2
      ? {
          threshold: 4,
          shouldLockAxis: true,
        }
      : {
          shouldLockAxis: true,
          threshold: 4,
        }

  return count % 2
    ? {
        tap,
        pan,
      }
    : {
        pan,
        tap,
      }
}

it('keeps a Tap-only press through StrictMode callback replacement', () => {
  const root = createRoot(document.createElement('div'))
  const plugin = createTap()
  const calls: number[] = []
  const bindings: GestureBinding[] = []

  function Surface({ value }: { value: number }) {
    const binding = usePluginGesture({
      plugins: [plugin],
      options: {
        tap: {
          tolerance: 7,
        },
      },
      onTap: event => calls.push(event.center.x + value),
    })

    bindings.push(binding)

    return null
  }

  function renderSurface(value: number) {
    flushSync(() =>
      root.render(
        createElement(
          StrictMode,
          null,
          createElement(Surface, {
            value,
          }),
        ),
      ),
    )
  }

  renderSurface(1)
  const binding = bindings.at(-1)

  assert.isDefined(binding)
  binding.handlers.onTouchStart(start)
  renderSurface(2)
  binding.handlers.onTouchEnd({
    ...start,
    timeStamp: 10,
    touches: [],
  })
  expect(calls).toStrictEqual([6])
  root.unmount()
  expect(binding.handlers.onTouchStart(start)).toBeUndefined()
})

it('cancels active holds across StrictMode ref replacement and unmount', () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const clock = createTestClock()
  const onLongPress = vi.fn<() => void>()

  function Surface({ id }: { id: number }) {
    const { ref } = useGesture({
      clock,
      onLongPress,
    })

    return createElement('div', {
      key: id,
      ref,
    })
  }

  function mountSurface(id: number) {
    flushSync(() =>
      root.render(
        createElement(
          StrictMode,
          null,
          createElement(Surface, {
            id,
          }),
        ),
      ),
    )

    return createDOMDriver(container.querySelectorAll('div').item(0), clock)
  }

  const first = mountSurface(1)

  first.press()
  expect(clock.getPendingCount()).toBeGreaterThan(0)
  const second = mountSurface(2)

  expect(clock.getPendingCount()).toBe(0)
  first.advance(500)
  first.release()
  expect(onLongPress).not.toHaveBeenCalled()
  second.press()
  second.advance(500)
  expect(onLongPress).toHaveBeenCalledOnce()
  second.release()
  second.press()
  root.unmount()
  expect(clock.getPendingCount()).toBe(0)
  first.destroy()
  second.destroy()
})

it('disposes installed plugins when the first browser binding fails', () => {
  const clock = createTestClock()
  const root = createRoot(document.createElement('div'))
  const dispose = vi.fn<() => void>()
  const pending = vi.fn<() => void>()
  const probe = definePlugin({
    name: 'probe',
    events: [],
    setup({ schedule, onDispose }) {
      schedule(10, pending)
      onDispose(dispose)

      return {
        onFrame() {},
      }
    },
  })

  function Surface() {
    const { ref } = usePluginGesture({
      plugins: [probe],
      clock,
      preventClick: true,
    })

    return createElement('div', {
      ref,
    })
  }

  const settings: { disableErrorCapturing: boolean } = happyDOM.settings
  const { disableErrorCapturing } = settings

  try {
    // React 18 relies on the window error event to recover from commit errors.
    settings.disableErrorCapturing = false
    expect(() => act(() => root.render(createElement(Surface)))).toThrow(
      'Unknown gesture event: panEnd',
    )
  } finally {
    settings.disableErrorCapturing = disableErrorCapturing
    root.unmount()
  }

  expect(dispose).toHaveBeenCalledOnce()
  expect(clock.getPendingCount()).toBe(0)
  clock.advance(10)
  expect(pending).not.toHaveBeenCalled()
})

it('detaches an optionless hook when its host unmounts during a press', () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const bindings: GestureBinding[] = []

  function Surface() {
    const binding = useGesture()

    bindings.push(binding)

    return createElement('button', {
      ref: binding.ref,
    })
  }

  flushSync(() => root.render(createElement(Surface)))
  const binding = bindings.at(-1)
  const button = container.querySelector('button')

  assert.isDefined(binding)
  assert.isNotNull(button)
  const driver = createDOMDriver(button)

  driver.press()
  expect(binding.gesture.getState()).toBeDefined()
  root.unmount()
  driver.release()
  driver.press()
  expect(binding.gesture.getState()).toBeUndefined()
  expect(binding.gesture.getPlugins()).toBeUndefined()
  driver.destroy()
})

function mapIdentity(point: { x: number; y: number }) {
  return point
}

it('updates pan callbacks in place and silently resets when mapPoint changes identity', () => {
  const root = createRoot(document.createElement('div'))
  const log: string[] = []
  let binding: GestureBinding | undefined

  function Surface({
    label,
    mapPoint,
  }: {
    label: string
    mapPoint: typeof mapIdentity
  }) {
    binding = useGesture({
      mapPoint,
      onPanStart: () => log.push('start'),
      onPan: event => log.push(label + String(event.movement.x)),
      onPanCancel: () => log.push('cancel'),
    })

    return null
  }

  function renderSurface(label: string, mapPoint = mapIdentity) {
    flushSync(() =>
      root.render(
        createElement(Surface, {
          label,
          mapPoint,
        }),
      ),
    )
    assert.isDefined(binding)

    return binding
  }

  function move(clientX: number) {
    const point = {
      ...touch,
      clientX,
    }

    return binding?.handlers.onTouchMove({
      timeStamp: clientX,
      touches: [point],
      changedTouches: [point],
    })
  }

  const first = renderSurface('a')

  first.handlers.onTouchStart(start)
  move(24)
  expect(renderSurface('b')).toBe(first)
  move(34)
  const next = renderSurface('c', point => mapIdentity(point))

  expect(next.handlers).toBe(first.handlers)
  expect(next.gesture.getState()).toBeUndefined()
  move(44)
  next.handlers.onTouchStart(start)
  move(24)
  expect(log).toStrictEqual(['start', 'a20', 'b30', 'start', 'c20'])
  root.unmount()
})

it('keeps a pending tap across equivalent selections and drops it when tap is removed', () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const clock = createTestClock()
  const log: string[] = []

  function Surface({
    label,
    only,
  }: {
    label: string
    only: readonly ('tap' | 'pan')[]
  }) {
    const { handlers } = useGesture({
      only,
      clock,
      onSingleTap: () => log.push(label),
    })

    return createElement('button', {
      onClick() {
        handlers.onTouchStart(start)
        handlers.onTouchEnd({
          ...start,
          touches: [],
          timeStamp: 10,
        })
      },
    })
  }

  function renderSurface(label: string, only: readonly ('tap' | 'pan')[]) {
    flushSync(() =>
      root.render(
        createElement(Surface, {
          label,
          only,
        }),
      ),
    )
  }

  renderSurface('first', ['tap', 'pan'])
  const button = container.querySelector('button')

  assert.isNotNull(button)
  button.click()
  renderSurface('updated', ['pan', 'tap'])
  clock.advance(301)
  expect(log).toStrictEqual(['updated'])
  button.click()
  expect(clock.getPendingCount()).toBeGreaterThan(0)
  renderSurface('removed', ['pan'])
  expect(clock.getPendingCount()).toBe(0)
  root.unmount()
})
