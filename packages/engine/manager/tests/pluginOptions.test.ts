import { definePlugin } from '@one-touch/plugin'
import { expect, it, vi } from 'vitest'
import { createManager } from '../src/index.ts'
import type { PluginRegistration } from '../src/index.ts'

it('merges defined fields once per installation and keeps previous hooks on failure', () => {
  const defaults = {
    axisThreshold: 3,
    filterTaps: true,
    activationDelay: 50,
  }
  const factory = {
    axisThreshold: 4,
    activationDelay: 100,
  }
  const resolve = vi.fn<(settings: typeof defaults) => void>()
  const install = vi.fn<(value: number) => void>()
  const destroy = vi.fn<() => void>()
  const plugin = definePlugin({
    name: 'pan',
    events: [],
    defaults,
    options: factory,
    resolveOptions(settings) {
      resolve(settings)

      return settings.activationDelay / 1000
    },
    setup({ options }) {
      install(options)

      return {
        onFrame() {},
        destroy,
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
    options: {
      pan: {
        filterTaps: false,
        axisThreshold: 0,
      },
    },
  })

  expect(resolve).toHaveBeenCalledWith({
    axisThreshold: 0,
    filterTaps: false,
    activationDelay: 100,
  })
  expect(install).toHaveBeenCalledWith(0.1)
  manager.updateOptions({
    pan: {
      axisThreshold: 0,
    },
  })
  expect(resolve).toHaveBeenCalledTimes(1)
  resolve.mockImplementationOnce(() => {
    throw new RangeError('delay')
  })
  expect(() =>
    manager.updateOptions({
      pan: {
        activationDelay: -1,
      },
    }),
  ).toThrow('delay')
  expect(install).toHaveBeenCalledTimes(1)
  expect(destroy).not.toHaveBeenCalled()
  manager.updateOptions({
    pan: {
      filterTaps: true,
    },
  })
  expect(resolve).toHaveBeenLastCalledWith({
    axisThreshold: 0,
    filterTaps: true,
    activationDelay: 100,
  })
  expect(destroy).toHaveBeenCalledTimes(1)
  const other = createManager({
    plugins: [plugin],
  })

  expect(resolve).toHaveBeenLastCalledWith({
    axisThreshold: 4,
    filterTaps: true,
    activationDelay: 100,
  })
  expect(defaults.axisThreshold).toBe(3)
  expect(factory.axisThreshold).toBe(4)
  other.destroy()
  manager.destroy()
})

it('retains whole-value replacement for plugins without defaults', () => {
  const install = vi.fn<(value: number | undefined) => void>()
  const plugin = definePlugin({
    name: 'pinch',
    events: [],
    options: {
      minScale: 0.5,
    },
    resolveOptions: options => options?.minScale,
    setup({ options }) {
      install(options)

      return {
        onFrame() {},
      }
    },
  })
  const manager = createManager({
    plugins: [plugin],
    options: {
      pinch: {
        threshold: 0,
      },
    },
  })

  expect(install).toHaveBeenCalledWith(undefined)
  manager.destroy()
})

it('isolates host fields and callback keys throughout installation and patching', () => {
  const trace = vi.fn<() => void>()

  const probe = definePlugin({
    name: 'trace',
    defaults: {
      enabled: true,
      count: 3,
    },
    options: {
      count: 5,
    },
    events: [],
    setup({ options }) {
      return {
        extension: {
          read: () => options,
        },
        onFrame() {},
      }
    },
  })

  const manager = createManager({
    plugins: [
      probe,
      {
        ...probe,
        name: 'options',
      },
      {
        ...probe,
        name: 'rules',
      },
      {
        ...probe,
        name: 'onInput',
      },
    ],
    trace,
    rules: [],
    options: {
      trace: {
        count: 0,
      },
      options: {
        enabled: false,
      },
      rules: {
        count: 7,
      },
      onInput: {
        count: 9,
      },
    },
  })

  expect(manager.extensions.trace.read().count).toBe(0)
  expect(manager.extensions.options.read().enabled).toBe(false)
  expect(manager.extensions.rules.read().count).toBe(7)
  expect(manager.extensions.onInput.read().count).toBe(9)
  manager.updateOptions({
    trace: {
      enabled: false,
    },
    options: {
      count: 1,
    },
  })
  expect(manager.getPluginOptions('trace')).toStrictEqual({
    defaults: {
      enabled: true,
      count: 3,
    },
    factory: {
      count: 5,
    },
    overrides: {
      count: 0,
      enabled: false,
    },
    resolved: {
      count: 0,
      enabled: false,
    },
  })
  expect(manager.extensions.options.read().count).toBe(1)
  manager.destroy()
  expect(trace).toHaveBeenCalled()
})

it('checks dynamic names before setup and leaves the committed settings intact on failure', () => {
  const setup = vi.fn<() => { onFrame: () => void }>(() => ({
    onFrame() {},
  }))
  const plugins: readonly PluginRegistration[] = [
    definePlugin({
      name: 'meter',
      defaults: {
        count: 1,
      },
      events: [],
      setup,
    }),
  ]
  const invalid = {
    meter: {
      count: 5,
    },
    missing: {},
  }

  expect(() =>
    createManager({
      plugins,
      options: invalid,
    }),
  ).toThrow('Unknown gesture option: missing')
  expect(setup).not.toHaveBeenCalled()
  const options = {}

  Object.setPrototypeOf(options, invalid)
  const manager = createManager({
    plugins,
    options,
  })

  expect(manager.getPluginOptions('meter').overrides).toBeUndefined()
  expect(() => manager.updateOptions(invalid)).toThrow(
    'Unknown gesture option: missing',
  )
  manager.updateOptions(options)
  expect(manager.getPluginOptions('meter').resolved).toStrictEqual({
    count: 1,
  })
  expect(setup).toHaveBeenCalledOnce()
  manager.destroy()
})

it('ignores inherited settings maps and reads the supplied map only once', () => {
  const meter = definePlugin({
    name: 'meter',
    defaults: {
      count: 0,
    },
    events: [],
    setup() {
      return {
        onFrame() {},
      }
    },
  })
  const plugins = [meter] as const
  const config = {
    plugins,
  }
  const options = {
    meter: {
      count: 4,
    },
  }

  Object.setPrototypeOf(config, {
    options,
  })
  const inherited = createManager(config)

  expect(inherited.getPluginOptions('meter').overrides).toBeUndefined()
  inherited.destroy()
  const read = vi.fn<() => typeof options>(() => options)
  const own = createManager({
    plugins,
    get options() {
      return read()
    },
  })

  expect(read).toHaveBeenCalledOnce()
  expect(own.getPluginOptions('meter').resolved.count).toBe(4)
  own.destroy()
})

it.each(
  [false, 0, '', [], null].map(patch => ({
    patch,
  })),
)('rejects a malformed patch $patch before replacement', ({ patch }) => {
  const manager = createManager({
    plugins: [],
  })

  // @ts-expect-error Simulate JavaScript callers bypassing the settings map.
  expect(() => manager.updateOptions(patch)).toThrow(TypeError)
  manager.destroy()
})
