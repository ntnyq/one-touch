// @vitest-environment happy-dom
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import { createTestClock } from '@one-touch/test-utils'
import { createDOMDriver } from '@one-touch/test-utils/dom'
import { expect, expectTypeOf, it, vi } from 'vitest'
import {
  createApp,
  effectScope,
  h,
  nextTick,
  shallowRef,
  withDirectives,
} from 'vue'
import type { VNodeRef } from 'vue'
import { useGesture, vGesture } from '../src/index.ts'

function tap(element: HTMLElement) {
  const driver = createDOMDriver(element)

  driver.tap()
  driver.destroy()
}

it('follows element refs and disposes a scoped composable', async () => {
  const a = document.createElement('div')
  const b = document.createElement('div')
  const target = shallowRef<HTMLElement | null>(a)
  const scope = effectScope()
  const calls = vi.fn<() => void>()

  scope.run(() =>
    useGesture(
      {
        onTap: calls,
        touchAction: 'none',
      },
      target,
    ),
  )
  tap(a)
  target.value = b
  await nextTick()
  tap(a)
  tap(b)
  expect(calls).toHaveBeenCalledTimes(2)
  scope.stop()
  tap(b)
  expect(calls).toHaveBeenCalledTimes(2)
})

it('updates directive callbacks without interrupting a contact and isolates siblings', async () => {
  const label = shallowRef('old')
  const log: string[] = []
  const app = createApp({
    setup() {
      return () =>
        h(
          'main',
          [1, 2].map(id => {
            const value = label.value

            return withDirectives(
              h('div', {
                key: id,
                style: {
                  touchAction: 'auto',
                },
              }),
              [
                [
                  vGesture,
                  {
                    touchAction: 'none',
                    onTap: () => log.push(value + String(id)),
                  },
                ],
              ],
            )
          }),
        )
    },
  })
  const container = document.createElement('div')

  app.mount(container)
  const elements = container.querySelectorAll('div')
  const a = elements.item(0)
  const b = elements.item(1)

  const driver = createDOMDriver(a)

  driver.press()
  label.value = 'new'
  await nextTick()
  tap(b)
  driver.release()
  driver.destroy()
  expect(log).toStrictEqual(['new2', 'new1'])
  app.unmount()
  expect(a.style.touchAction).toBe('auto')
  tap(a)
  expect(log).toHaveLength(2)
})

it('uses the latest getter and stops pending holds on component unmount', async () => {
  const clock = createTestClock()
  const label = shallowRef('old')
  const log: string[] = []
  const app = createApp({
    setup() {
      const surface = shallowRef<HTMLElement | null>(null)

      useGesture(() => {
        const value = label.value

        return {
          clock,
          onLongPress: () => log.push(value),
        }
      }, surface)

      return () =>
        h('div', {
          ref: surface,
        })
    },
  })
  const container = document.createElement('main')

  app.mount(container)
  const driver = createDOMDriver(
    container.querySelectorAll('div').item(0),
    clock,
  )

  driver.press()
  label.value = 'new'
  await nextTick()
  driver.advance(500)
  expect(log).toStrictEqual(['new'])
  driver.release()
  driver.press({
    id: 2,
  })
  app.unmount()
  expect(clock.getPendingCount()).toBe(0)
  driver.advance(500)
  driver.destroy()
  expect(log).toStrictEqual(['new'])
})

it('accepts callback refs in Vue templates and detaches on null', () => {
  const scope = effectScope()
  const calls = vi.fn<() => void>()
  const element = document.createElement('div')
  const binding = scope.run(() =>
    useGesture({
      onTap: calls,
    }),
  )

  expectTypeOf<NonNullable<typeof binding>['ref']>().toExtend<VNodeRef>()
  binding?.ref(element)
  tap(element)
  binding?.ref(null)
  tap(element)
  expect(calls).toHaveBeenCalledOnce()
  scope.stop()
})

it('traces pointer input and stops tracing after scope disposal', () => {
  const target = document.createElement('div')
  const scope = effectScope()
  const log: string[] = []

  scope.run(() =>
    useGesture(
      {
        trace(entry) {
          log.push(entry.kind)
        },
      },
      shallowRef(target),
    ),
  )
  tap(target)
  scope.stop()
  tap(target)
  expect(log.filter(kind => ['input', 'destroy'].includes(kind))).toStrictEqual(
    ['input', 'input', 'destroy'],
  )
})

it('passes scene coordinates to a scoped tap callback', () => {
  const scope = effectScope()
  const target = document.createElement('div')
  const values: number[] = []

  scope.run(() =>
    useGesture(
      {
        mapPoint({ x, y }) {
          return {
            x: x + 22,
            y,
          }
        },
        onTap: event => values.push(event.center.x),
      },
      shallowRef(target),
    ),
  )
  tap(target)
  scope.stop()
  tap(target)
  expect(values).toStrictEqual([22])
})
