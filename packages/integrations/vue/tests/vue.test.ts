// @vitest-environment happy-dom
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import { createTestClock } from '@one-touch/test-utils'
import { createDOMDriver } from '@one-touch/test-utils/dom'
import { definePlugin } from 'one-touch/plugin'
import { createTap } from 'one-touch/recognizers'
import { assert, expect, expectTypeOf, it, vi } from 'vitest'
import {
  createApp,
  effectScope,
  h,
  nextTick,
  reactive,
  shallowRef,
  withDirectives,
} from 'vue'
import type { VNodeRef } from 'vue'
import type { PluginGestureOptions, UseGestureOptions } from '../src/index.ts'
import { usePluginGesture, useGesture, vGesture } from '../src/index.ts'

function tapElement(element: HTMLElement) {
  const driver = createDOMDriver(element)

  driver.tap()
  driver.destroy()
}

async function expectUpdatedLongPressDelay(
  driver: ReturnType<typeof createDOMDriver>,
  onLongPress: () => void,
) {
  await nextTick()
  expect(driver.clock.getPendingCount()).toBe(0)
  driver.release()
  driver.press()
  driver.advance(199)
  expect(onLongPress).not.toHaveBeenCalled()
  driver.advance(1)
  expect(onLongPress).toHaveBeenCalledOnce()
}

it('follows element refs and disposes a scoped composable', async () => {
  const a = document.createElement('div')
  const b = document.createElement('div')
  const target = shallowRef<HTMLElement | null>(a)
  const scope = effectScope()
  const calls = vi.fn<() => void>()

  scope.run(() =>
    useGesture({
      target,
      onTap: calls,
      touchAction: 'none',
    }),
  )
  tapElement(a)
  target.value = b
  await nextTick()
  tapElement(a)
  tapElement(b)
  expect(calls).toHaveBeenCalledTimes(2)
  scope.stop()
  tapElement(b)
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
  tapElement(b)
  driver.release()
  driver.destroy()
  expect(log).toStrictEqual(['new2', 'new1'])
  app.unmount()
  expect(a.style.touchAction).toBe('auto')
  tapElement(a)
  expect(log).toHaveLength(2)
})

it('uses the latest getter and stops pending holds on component unmount', async () => {
  const clock = createTestClock()
  let readPlugins: (() => unknown) | undefined
  const label = shallowRef('old')
  const log: string[] = []
  const app = createApp({
    setup() {
      const surface = shallowRef<HTMLElement | null>(null)

      const binding = useGesture(() => {
        const value = label.value

        return {
          clock,
          target: surface,
          onLongPress: () => log.push(value),
        }
      })

      readPlugins = () => binding.gesture.getPlugins()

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
  expect(readPlugins?.()).toHaveLength(9)
  label.value = 'new'
  await nextTick()
  driver.advance(500)
  expect(log).toStrictEqual(['new'])
  driver.release()
  driver.press({
    id: 2,
  })
  app.unmount()
  expect(readPlugins?.()).toBeUndefined()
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
  tapElement(element)
  binding?.ref(null)
  tapElement(element)
  expect(calls).toHaveBeenCalledOnce()
  scope.stop()
})

it('traces pointer input and stops tracing after scope disposal', () => {
  const target = document.createElement('div')
  const scope = effectScope()
  const log: string[] = []

  scope.run(() =>
    useGesture({
      target: shallowRef(target),
      trace(entry) {
        log.push(entry.kind)
      },
    }),
  )
  tapElement(target)
  scope.stop()
  tapElement(target)
  expect(log.filter(kind => ['input', 'destroy'].includes(kind))).toStrictEqual(
    ['input', 'input', 'destroy'],
  )
})

it('passes scene coordinates to a scoped tap callback', () => {
  const scope = effectScope()
  const target = document.createElement('div')
  const values: number[] = []

  scope.run(() =>
    useGesture({
      target: shallowRef(target),
      mapPoint({ x, y }) {
        return {
          x: x + 22,
          y,
        }
      },
      onTap: event => values.push(event.center.x),
    }),
  )
  tapElement(target)
  scope.stop()
  tapElement(target)
  expect(values).toStrictEqual([22])
})

it('retains reordered settings and silently interrupts on mapper replacement', async () => {
  const clock = createTestClock()
  const scope = effectScope()
  const pan = shallowRef({
    threshold: 4,
    shouldLockAxis: true,
  })
  const mapper = shallowRef((point: { x: number; y: number }) => point)
  const onTap = vi.fn<() => void>()
  const binding = scope.run(() =>
    useGesture(() => ({
      clock,
      mapPoint: mapper.value,
      onTap,
      pan: pan.value,
    })),
  )

  assert.isDefined(binding)
  const point = {
    identifier: 1,
    clientX: 0,
    clientY: 0,
  }
  const start = {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  }
  const first = binding.handlers.onTouchStart(start)

  expect(first).toBeDefined()
  pan.value = {
    shouldLockAxis: true,
    threshold: 4,
  }
  await nextTick()
  expect(binding.gesture.getState()).toBe(first)
  mapper.value = value => value
  await nextTick()
  expect(binding.gesture.getState()).toBeUndefined()
  binding.handlers.onTouchEnd({
    ...start,
    touches: [],
  })
  expect(onTap).not.toHaveBeenCalled()
  scope.stop()
})

it('removes directive timers and listeners on each unmount', () => {
  const clock = createTestClock()
  const onLongPress = vi.fn<() => void>()
  const container = document.createElement('main')

  for (let i = 0; i < 2; i++) {
    const app = createApp({
      render() {
        return withDirectives(h('div'), [
          [
            vGesture,
            {
              clock,
              onLongPress,
            },
          ],
        ])
      },
    })

    app.mount(container)
    const driver = createDOMDriver(
      container.querySelectorAll('div').item(0),
      clock,
    )

    driver.press()
    expect(clock.getPendingCount()).toBeGreaterThan(0)
    app.unmount()
    expect(clock.getPendingCount()).toBe(0)
    driver.release()
    driver.press()
    driver.advance(600)
    driver.destroy()
  }

  expect(onLongPress).not.toHaveBeenCalled()
})

it('updates Tap-only callbacks in a scope and detaches on disposal', async () => {
  const target = document.createElement('div')
  const scope = effectScope()
  const plugin = createTap()
  const calls: number[] = []
  const version = shallowRef(1)

  scope.run(() =>
    usePluginGesture(() => {
      const value = version.value

      return {
        target,
        plugins: [plugin] as const,
        options: {
          tap: {
            tolerance: 7,
          },
        },
        onTap: event => calls.push(event.center.x + value),
      }
    }),
  )
  tapElement(target)
  version.value++
  await nextTick()
  tapElement(target)
  scope.stop()
  tapElement(target)
  expect(calls).toHaveLength(2)
  expect(calls[1]).toBe(calls[0]! + 1)
})

it('disposes a directive manager when mounting fails', () => {
  const target = document.createElement('div')
  const failure = new Error('registration')
  const trace = vi.fn<() => void>()

  vi.spyOn(target, 'addEventListener').mockImplementation(() => {
    throw failure
  })
  const mounted = vGesture.mounted

  assert(mounted)
  expect(() => {
    Reflect.apply(mounted, undefined, [
      target,
      {
        value: {
          trace,
          touchAction: 'none',
        },
      },
    ])
  }).toThrow(expect.toSatisfy(error => error === failure))
  expect(trace).toHaveBeenCalledWith(
    expect.objectContaining({
      kind: 'destroy',
    }),
  )
  expect(target.style.touchAction).not.toBe('none')
})

it('forgets directive state even if destruction throws', () => {
  const target = document.createElement('div')
  const mounted = vGesture.mounted
  const updated = vGesture.updated
  const unmount = vGesture.beforeUnmount

  assert(mounted)
  assert(updated)
  assert(unmount)
  const value = {
    trace: vi
      .fn<() => void>()
      .mockImplementationOnce(() => {})
      .mockImplementationOnce(() => {
        throw new Error('destroy')
      }),
  }

  Reflect.apply(mounted, undefined, [
    target,
    {
      value,
    },
  ])
  expect(() => {
    Reflect.apply(unmount, undefined, [target])
  }).toThrow('destroy')
  const add = vi.spyOn(target, 'addEventListener')

  Reflect.apply(updated, undefined, [
    target,
    {
      value,
    },
  ])
  expect(add).not.toHaveBeenCalled()
})

it('applies reactive hold settings to new contacts and cancels pending timers', async () => {
  const element = document.createElement('div')
  const scope = effectScope()
  const clock = createTestClock()
  const onLongPress = vi.fn<() => void>()
  const longPress = shallowRef({
    delay: 100,
  })
  const driver = createDOMDriver(element, clock)

  scope.run(() =>
    useGesture(() => ({
      target: element,
      clock,
      onLongPress,
      longPress: longPress.value,
    })),
  )
  driver.press()
  driver.advance(50)
  expect(clock.getPendingCount()).toBeGreaterThan(0)
  longPress.value = {
    delay: 200,
  }
  await expectUpdatedLongPressDelay(driver, onLongPress)
  scope.stop()
  driver.destroy()
})

it('tracks shallow option fields without traversing opaque plugin data', async () => {
  const scope = effectScope()
  const setup = vi.fn<() => { onFrame: () => void }>(() => ({
    onFrame() {},
  }))
  const plugin = definePlugin({
    name: 'vueSettings',
    events: [],
    setup,
  })
  const read = vi.fn<() => number>(() => 1)
  const nested = {
    value: 1,
  }

  Object.defineProperty(nested, 'value', {
    get: read,
  })
  const settings = reactive({
    limit: 1,
    nested,
  })

  scope.run(() =>
    usePluginGesture({
      plugins: [plugin],
      options: {
        vueSettings: settings,
      },
    }),
  )
  expect(read).not.toHaveBeenCalled()
  settings.limit++
  await nextTick()
  expect(setup).toHaveBeenCalledTimes(2)
  settings.nested = {
    value: 2,
  }
  await nextTick()
  expect(setup).toHaveBeenCalledTimes(3)
  settings.nested.value = 3
  await nextTick()
  expect(setup).toHaveBeenCalledTimes(3)
  scope.stop()
})

declare module 'one-touch/plugin' {
  interface GestureOptionsMap {
    vueSettings: object
  }
}

it('observes directive thresholds without walking nested data and stops on unmount', async () => {
  const read = vi.fn<() => number>(() => 1)
  const data = {
    value: 1,
  }

  Object.defineProperty(data, 'value', {
    get: read,
  })
  const clock = createTestClock()
  const hold = vi.fn<() => void>()
  const options = reactive({
    longPress: {
      delay: 100,
    },
    clock,
    onLongPress: hold,
    data: {
      nested: data,
    },
  })
  const container = document.createElement('div')
  const app = createApp({
    render() {
      return withDirectives(h('div'), [[vGesture, options]])
    },
  })

  app.mount(container)
  const driver = createDOMDriver(
    container.querySelectorAll('div').item(0),
    clock,
  )

  driver.press()
  options.longPress.delay = 200
  await expectUpdatedLongPressDelay(driver, hold)
  app.unmount()
  options.longPress.delay = 10
  await nextTick()
  expect(read).not.toHaveBeenCalled()
  driver.destroy()
})

it('restores factory values when a reactive override is removed', async () => {
  const scope = effectScope()
  const tap = createTap({
    tolerance: 12,
  })
  const options = reactive<{ tap?: { tolerance: number } }>({
    tap: {
      tolerance: 4,
    },
  })
  const binding = scope.run(() =>
    usePluginGesture({
      plugins: [tap],
      options,
    }),
  )

  assert.isDefined(binding)
  const { gesture } = binding

  expect(gesture.getPluginOptions('tap')?.resolved.tolerance).toBe(4)
  delete options.tap
  await nextTick()
  expect(gesture.getPluginOptions('tap')?.resolved.tolerance).toBe(12)
  expect(gesture.getPluginOptions('tap')?.overrides).toBeUndefined()
  scope.stop()
  expect(gesture.getPlugins()).toBeUndefined()
})

it('tracks preset shortcuts added after a callback update', async () => {
  const scope = effectScope()
  const options = reactive<{
    onTap?: () => void
    tap?: { tolerance: number }
  }>({
    onTap: vi.fn<() => void>(),
  })
  const binding = scope.run(() => useGesture(options))

  assert.isDefined(binding)
  const { gesture } = binding
  const initial = gesture.getPluginOptions('tap')?.resolved.tolerance

  options.onTap = vi.fn<() => void>()
  await nextTick()
  options.tap = {
    tolerance: 42,
  }
  await nextTick()
  expect(gesture.getPluginOptions('tap')?.resolved.tolerance).toBe(42)
  delete options.tap
  await nextTick()
  expect(gesture.getPluginOptions('tap')?.resolved.tolerance).toBe(initial)
  scope.stop()
})

it('tracks pair limits by value on an explicit tap registration', async () => {
  const scope = effectScope()
  const options = reactive({
    tap: {
      doubleTap: {
        interval: 100,
        distance: 5,
      },
    },
  })
  const binding = scope.run(() =>
    usePluginGesture({
      plugins: [createTap()],
      options,
    }),
  )

  assert.isDefined(binding)
  const { gesture } = binding
  const first = gesture.extensions.tap

  options.tap.doubleTap = {
    interval: 100,
    distance: 5,
  }
  await nextTick()
  expect(gesture.extensions.tap).toBe(first)
  options.tap.doubleTap.distance = 8
  await nextTick()
  expect(gesture.getPluginOptions('tap')?.resolved.doubleTap).toStrictEqual({
    interval: 100,
    distance: 8,
  })
  scope.stop()
})

it('binds a target-only ref and restores styles when it disappears', async () => {
  const scope = effectScope()
  const element = document.createElement('div')
  const surface = shallowRef<HTMLElement>()
  const binding = scope.run(() =>
    useGesture({
      target: surface,
    }),
  )
  const onTap = vi.fn<() => void>()

  assert.isDefined(binding)
  binding.gesture.subscribe('tap', onTap)
  element.style.touchAction = 'auto'
  surface.value = element
  await nextTick()
  tapElement(element)
  surface.value = undefined
  await nextTick()
  expect(element.style.touchAction).toBe('auto')
  tapElement(element)
  expect(onTap).toHaveBeenCalledOnce()
  scope.stop()
})

it('follows a getter and a replaced options ref without reinstalling plugins', async () => {
  const scope = effectScope()
  const first = document.createElement('div')
  const second = document.createElement('div')
  const surface = shallowRef<HTMLElement | null>(first)
  const onTap = vi.fn<() => void>()
  const options = shallowRef<UseGestureOptions>({
    target: () => surface.value,
    touchAction: 'none',
    onTap,
  })
  const binding = scope.run(() => useGesture(options))

  assert.isDefined(binding)
  const tap = binding.gesture.extensions.tap

  tapElement(first)
  surface.value = null
  await nextTick()
  tapElement(first)
  surface.value = second
  await nextTick()
  tapElement(second)
  options.value = {
    target: first,
    touchAction: 'none',
    onTap,
  }
  await nextTick()
  tapElement(first)
  tapElement(second)
  expect(binding.gesture.extensions.tap).toBe(tap)
  options.value = {
    touchAction: 'none',
    onTap,
  }
  await nextTick()
  tapElement(first)
  expect(onTap).toHaveBeenCalledTimes(3)
  scope.stop()
})

it('moves an explicit plugin binding across refs, getters and replaced settings', async () => {
  const scope = effectScope()
  const first = document.createElement('div')
  const second = document.createElement('div')
  const surface = shallowRef<HTMLElement | null>(first)
  const onTap = vi.fn<() => void>()
  const plugins = [createTap()] as const
  const settings = shallowRef<PluginGestureOptions<typeof plugins>>({
    plugins,
    onTap,
    target: surface,
  })
  const binding = scope.run(() => usePluginGesture(settings))

  assert.isDefined(binding)
  tapElement(first)
  surface.value = second
  await nextTick()
  tapElement(first)
  expect(onTap).toHaveBeenCalledOnce()
  tapElement(second)
  expect(onTap).toHaveBeenCalledTimes(2)

  settings.value = {
    plugins,
    onTap,
    target: () => surface.value,
  }
  await nextTick()
  surface.value = null
  await nextTick()
  tapElement(second)
  expect(onTap).toHaveBeenCalledTimes(2)
  surface.value = first
  await nextTick()
  tapElement(first)
  expect(onTap).toHaveBeenCalledTimes(3)
  settings.value = {
    plugins,
    onTap,
  }
  await nextTick()
  tapElement(first)
  expect(onTap).toHaveBeenCalledTimes(3)
  scope.stop()
})

it.each([
  [
    'preset',
    (onTap: () => void) =>
      useGesture({
        onTap,
      }),
  ],
  [
    'explicit',
    (onTap: () => void) =>
      usePluginGesture({
        plugins: [createTap()],
        onTap,
      }),
  ],
] as const)(
  'keeps a %s callback ref assigned before the mounted hook',
  (_, bind) => {
    const onTap = vi.fn<() => void>()
    const container = document.createElement('main')
    const app = createApp({
      setup() {
        const binding = bind(onTap)

        return () =>
          h('div', {
            ref: binding.ref,
          })
      },
    })

    app.mount(container)
    const element = container.querySelectorAll('div').item(0)

    tapElement(element)
    app.unmount()
    tapElement(element)
    expect(onTap).toHaveBeenCalledOnce()
  },
)

it('keeps a plugin named target independent of reactive element changes', async () => {
  const plugin = definePlugin({
    name: 'target',
    events: [],
    defaults: {
      level: 1,
    },
    setup({ options }) {
      return {
        extension: {
          level: options.level,
        },
        onFrame() {},
      }
    },
  })
  const scope = effectScope()
  const surface = shallowRef(document.createElement('div'))
  const settings = {
    target: surface,
    plugins: [plugin] as const,
    options: {
      target: {
        level: 0,
      },
    },
  }
  const preset = scope.run(() => useGesture(settings))
  const explicitSurface = shallowRef(document.createElement('div'))
  const explicit = scope.run(() =>
    usePluginGesture({
      ...settings,
      target: explicitSurface,
    }),
  )

  assert.isDefined(preset)
  assert.isDefined(explicit)
  const presetTarget = preset.gesture.extensions.target
  const explicitTarget = explicit.gesture.extensions.target

  expect(presetTarget?.level).toBe(0)
  expect(explicitTarget?.level).toBe(0)
  surface.value = document.createElement('div')
  explicitSurface.value = document.createElement('div')
  await nextTick()
  expect(preset.gesture.extensions.target).toBe(presetTarget)
  expect(explicit.gesture.extensions.target).toBe(explicitTarget)
  scope.stop()
})

it('disposes an optionless composable with an active callback ref', () => {
  const scope = effectScope()
  const binding = scope.run(() => useGesture())

  assert.isDefined(binding)
  const el = document.createElement('div')
  const driver = createDOMDriver(el)
  const tap = vi.fn<() => void>()

  binding.gesture.subscribe('tap', tap)
  binding.ref(el)
  driver.tap()
  driver.press()
  expect(binding.gesture.getState()).toBeDefined()
  scope.stop()
  driver.release()
  driver.tap()
  expect(binding.gesture.getState()).toBeUndefined()
  expect(tap).toHaveBeenCalledOnce()
  driver.destroy()
})

it('removes directive callbacks and restores touch action when the value becomes undefined', async () => {
  const onTap = vi.fn<() => void>()
  const options = shallowRef<UseGestureOptions | undefined>({
    touchAction: 'none',
    onTap,
  })
  const app = createApp({
    render() {
      return withDirectives(
        h('button', {
          style: {
            touchAction: 'pan-y',
          },
        }),
        [[vGesture, options.value]],
      )
    },
  })
  const container = document.createElement('div')

  app.mount(container)
  const button = container.querySelector('button')

  assert.isNotNull(button)
  tapElement(button)
  expect(button.style.touchAction).toBe('none')
  options.value = undefined
  await nextTick()
  expect(button.style.touchAction).toBe('pan-y')
  tapElement(button)
  expect(onTap).toHaveBeenCalledOnce()
  app.unmount()
})

it('tracks in-place changes to a reactive preset selection', async () => {
  const scope = effectScope()
  const only = reactive<Array<'tap' | 'pan'>>(['tap'])
  const binding = scope.run(() =>
    useGesture({
      only,
    }),
  )

  expect(binding?.gesture.getDependencyGraph()?.nodes).toStrictEqual(['tap'])
  only.unshift('pan')
  await nextTick()
  expect(binding?.gesture.getDependencyGraph()?.nodes).toStrictEqual([
    'tap',
    'pan',
  ])
  scope.stop()
  expect(binding?.gesture.getPlugins()).toBeUndefined()
})
