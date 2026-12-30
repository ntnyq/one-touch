// @vitest-environment happy-dom
/// <reference lib="dom" />
import { createTestClock } from '@one-touch/test-utils'
import { createDOMDriver } from '@one-touch/test-utils/dom'
import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
import { createElement, StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { assert, expect, it, vi } from 'vitest'
import { useGesture } from '../src/index.ts'
import type { GestureBinding } from '../src/index.ts'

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

  function render(label: string) {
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

  const first = render('first')

  assert.isDefined(first)
  const driver = createMiniProgramDriver(first.handlers, clock)
  const point = {
    id: 0,
    x: 4,
    y: 7,
  }

  driver.press(point)
  expect(render('second')).toBe(first)
  driver.advance(20)
  driver.release(0)
  render('third')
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

  function mount(id: number) {
    flushSync(() =>
      root.render(
        createElement(Surface, {
          id,
        }),
      ),
    )

    return container.querySelectorAll('div').item(0)
  }

  const first = mount(1)

  expect(first.style.touchAction).toBe('none')
  const second = mount(2)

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
  root.unmount()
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
