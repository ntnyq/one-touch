import { definePlugin, event } from '@one-touch/plugin'
import { expect, expectTypeOf, it, vi } from 'vitest'
import { createManager } from '../src/index.ts'
import type { CheckedPlugins, PluginRegistration } from '../src/index.ts'

const setup = vi.fn<() => { onFrame: () => void }>(() => ({
  onFrame() {},
}))
const steps = definePlugin({
  name: 'steps',
  events: {
    step: event<number>(),
    distance: event<number>(),
  },
  setup,
})
const duplicate = definePlugin({
  name: 'other',
  events: {
    step: event<number>(),
  },
  setup,
})
const capitalized = definePlugin({
  name: 'capitalized',
  events: {
    Step: event<string>(),
  },
  setup,
})
const input = definePlugin({
  name: 'inputSource',
  events: {
    input: event<number>(),
  },
  setup,
})
const observer = definePlugin({
  name: 'onStep',
  events: [],
  setup,
})

it('rejects duplicate events, shared callback keys and reserved input before setup', () => {
  setup.mockClear()
  expect(() =>
    createManager({
      // @ts-expect-error Equal payloads still need distinct event names.
      plugins: [steps, duplicate],
    }),
  ).toThrow('duplicate event step')
  expect(() =>
    createManager({
      // @ts-expect-error Both spellings generate onStep.
      plugins: [steps, capitalized],
    }),
  ).toThrow('duplicate event Step')
  expect(() =>
    createManager({
      // @ts-expect-error onInput belongs to the session.
      plugins: [input],
    }),
  ).toThrow('duplicate event input')
  expect(setup).not.toHaveBeenCalled()
})

it('checks individual event declarations within one plugin', () => {
  const aliases = definePlugin({
    name: 'aliases',
    events: {
      step: event<number>(),
      Step: event<number>(),
    },
    setup,
  })

  setup.mockClear()
  expect(() =>
    createManager({
      // @ts-expect-error Local keys within the same dictionary share onStep.
      plugins: [aliases],
    }),
  ).toThrow('duplicate event Step')
  expect(() =>
    createManager({
      // @ts-expect-error The literal event list repeats the same name.
      plugins: [
        {
          ...observer,
          events: ['tap', 'tap'],
        },
      ],
    }),
  ).toThrow('duplicate event tap')
  expect(setup).not.toHaveBeenCalled()
})

function install(plugins: readonly PluginRegistration[]) {
  return createManager({
    plugins,
  })
}

it('validates dynamic registrations at runtime before the first setup', () => {
  setup.mockClear()
  expect(() => install([steps, duplicate])).toThrow('duplicate event step')
  expect(() => install([capitalized, steps])).toThrow('duplicate event step')
  expect(() => install([steps, input])).toThrow('duplicate event input')
  expect(setup).not.toHaveBeenCalled()
})

it('allows plugin names to match callback keys in either order', () => {
  install([steps, observer]).destroy()
  install([observer, steps]).destroy()
  const manager = createManager({
    plugins: [
      {
        ...steps,
        name: 'onDistance',
      },
    ],
    onDistance: value => value.toFixed(),
  })

  expect(manager.getPlugins()[0]?.name).toBe('onDistance')
  manager.destroy()
})

it('keeps known conflicts separate from uncertain plugin choices', () => {
  type Idle = Omit<typeof observer, 'name'> & { name: 'idle' }
  type Choice = typeof duplicate | Idle
  type WithChoice = readonly [typeof steps, Choice]
  type Alternatives = readonly [typeof steps] | readonly [typeof observer]
  type DynamicKey = Omit<Idle, 'events'> & {
    events: readonly ['step' | 'next']
  }
  type WithPrefix = readonly [typeof steps, typeof duplicate]
  type WithUnknown = readonly [PluginRegistration, ...WithPrefix]

  expectTypeOf<CheckedPlugins<WithChoice>>().toEqualTypeOf<WithChoice>()
  expectTypeOf<CheckedPlugins<Alternatives>>().toEqualTypeOf<Alternatives>()
  expectTypeOf<readonly [typeof steps, DynamicKey]>().toExtend<
    CheckedPlugins<readonly [typeof steps, DynamicKey]>
  >()
  expectTypeOf<
    CheckedPlugins<WithPrefix>['eventError']
  >().toEqualTypeOf<'onStep'>()
  expectTypeOf<WithPrefix>().not.toExtend<CheckedPlugins<WithPrefix>>()
  expectTypeOf<WithUnknown>().not.toExtend<CheckedPlugins<WithUnknown>>()
  expectTypeOf<readonly [typeof duplicate]>().not.toExtend<
    CheckedPlugins<readonly [typeof duplicate], readonly [typeof steps]>
  >()
})

it('allows reserved plugin names and distinct callback keys', () => {
  const trace = definePlugin({
    name: 'trace',
    options: {
      label: 'factory',
    },
    events: {
      stepEnd: event<boolean>(),
    },
    setup,
  })
  const manager = createManager({
    plugins: [steps, trace],
    trace: () => {},
    onStep(value) {
      expectTypeOf(value).toEqualTypeOf<number>()
    },
    onStepEnd(done) {
      expectTypeOf(done).toEqualTypeOf<boolean>()
    },
  })

  expect(manager.getPluginOptions('trace').resolved).toStrictEqual({
    label: 'factory',
  })
  manager.destroy()
})
