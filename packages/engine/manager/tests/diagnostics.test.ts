import { PLUGIN_PROTOCOL } from '@one-touch/plugin'
import { beforeEach, expect, it, vi } from 'vitest'
import { createManager, createRaceRule, validatePlugins } from '../src/index.ts'
import type { CompositionRule, PluginRegistration } from '../src/index.ts'

const setup = vi.fn<() => { onFrame: () => void }>(() => ({
  onFrame() {},
}))
const resolveOptions = vi.fn<() => object>(() => ({}))

beforeEach(() => {
  setup.mockClear()
  resolveOptions.mockClear()
})

function plugin(
  name: string,
  fields: Partial<PluginRegistration> = {},
): PluginRegistration {
  return {
    protocol: PLUGIN_PROTOCOL,
    name,
    events: [],
    resolveOptions,
    setup,
    ...fields,
  }
}

function rejected(
  plugins: readonly PluginRegistration[],
  message: string,
  rules: readonly CompositionRule[] = [],
) {
  const issues = validatePlugins(plugins, rules)

  expect(issues.length).toBeGreaterThan(0)
  expect(() =>
    createManager({
      plugins,
      rules,
    }),
  ).toThrow(message)
  expect(resolveOptions).not.toHaveBeenCalled()
  expect(setup).not.toHaveBeenCalled()

  return issues
}

const source = plugin('source', {
  events: ['step'],
})
const other = plugin('other', {
  events: ['next'],
})
const observer = plugin('observer')
const race = createRaceRule('source', 'other')

it('checks frozen inputs without resolving options, setting up or changing the order', () => {
  const consumer = Object.freeze(
    plugin('other', {
      events: Object.freeze(['next']),
      requires: Object.freeze([source]),
      optional: Object.freeze(['absent']),
    }),
  )
  const plugins = Object.freeze([Object.freeze(source), consumer])
  const rules = Object.freeze([Object.freeze(race)])

  expect(validatePlugins(plugins, rules)).toStrictEqual([])
  expect(resolveOptions).not.toHaveBeenCalled()
  expect(setup).not.toHaveBeenCalled()

  const manager = createManager({
    plugins,
    rules,
  })

  expect(manager.getPlugins().map(item => item.name)).toStrictEqual([
    'source',
    'other',
  ])
  expect(resolveOptions).toHaveBeenCalledTimes(2)
  expect(setup).toHaveBeenCalledTimes(2)
  manager.destroy()
})

it('leaves errors in user code to installation', () => {
  const plugins = [
    plugin('options', {
      resolveOptions() {
        throw new Error('invalid options')
      },
    }),
  ]

  expect(validatePlugins(plugins)).toStrictEqual([])
  expect(() =>
    createManager({
      plugins,
    }),
  ).toThrow('invalid options')
  expect(setup).not.toHaveBeenCalled()
})

it('reports declaration failures before looking up dependencies or group members', () => {
  const broken = plugin('broken', {
    // @ts-expect-error Simulate an incompatible JavaScript plugin.
    protocol: 2,
  })
  const issues = rejected(
    [
      plugin('first', {
        requires: ['missing'],
      }),
      broken,
      source,
      source,
      plugin(' '),
      plugin('empty', {
        events: [''],
      }),
    ],
    'broken: protocol 2, expected 1',
    [race],
  )

  expect(issues).toMatchObject([
    {
      code: 'incompatible-protocol',
      plugin: 'broken',
      pluginIndex: 1,
    },
    {
      code: 'duplicate-plugin',
      key: 'source',
      pluginIndex: 3,
      relatedIndex: 2,
    },
    {
      code: 'invalid-plugin',
      pluginIndex: 4,
    },
    {
      code: 'invalid-event',
      key: '',
      pluginIndex: 5,
    },
  ])
})

it('identifies the original owner and conflicting event or callback key', () => {
  const shadow = plugin('onStep')

  expect(
    rejected(
      [
        source,
        plugin('copy', {
          events: ['step'],
        }),
        plugin('alias', {
          events: ['Step'],
        }),
        plugin('session', {
          events: ['input'],
        }),
        shadow,
      ],
      'Invalid or duplicate event step: copy, source',
    ),
  ).toMatchObject([
    {
      code: 'duplicate-event',
      key: 'step',
      pluginIndex: 1,
      relatedIndex: 0,
    },
    {
      code: 'callback-conflict',
      key: 'onStep',
      pluginIndex: 2,
      relatedPlugin: 'source',
    },
    {
      code: 'reserved-callback',
      key: 'onInput',
      pluginIndex: 3,
    },
  ])
  expect(validatePlugins([shadow, source])).toStrictEqual([])
  expect(
    rejected(
      [
        plugin('local', {
          events: ['step', 'Step'],
        }),
      ],
      'duplicate event Step',
    ),
  ).toMatchObject([
    {
      code: 'callback-conflict',
      pluginIndex: 0,
      relatedIndex: 0,
    },
  ])
})

it.each([
  ['step', 'duplicate-event'],
  ['Step', 'callback-conflict'],
  ['input', 'reserved-callback'],
])('rejects the event %s during validation and installation', (key, code) => {
  const issues = rejected(
    [
      source,
      plugin('copy', {
        events: [key],
      }),
    ],
    `Invalid or duplicate event ${key}`,
  )

  expect(issues).toMatchObject([
    {
      code,
    },
  ])
})

it('distinguishes a missing provider, a different object and duplicate or invalid declarations', () => {
  const consumer = plugin('consumer', {
    requires: ['missing', source, 'consumer'],
    optional: ['source', 'absent'],
  })
  const issues = rejected(
    [
      {
        ...source,
      },
      consumer,
    ],
    'Missing dependency for consumer: missing',
    [race],
  )

  expect(issues).toMatchObject([
    {
      code: 'missing-dependency',
      required: true,
      path: ['consumer', 'missing'],
    },
    {
      code: 'dependency-mismatch',
      relatedIndex: 0,
      path: ['consumer', 'source'],
    },
    {
      code: 'invalid-dependency',
      path: ['consumer', 'consumer'],
    },
    {
      code: 'duplicate-dependency',
      required: false,
      path: ['consumer', 'source'],
    },
    {
      code: 'unknown-recognizer',
      plugin: 'other',
      ruleIndex: 0,
    },
  ])
  expect(issues[0]).not.toHaveProperty('relatedIndex')
  expect(issues[4]).not.toHaveProperty('pluginIndex')
  expect(
    rejected(
      [
        {
          ...source,
        },
        plugin('consumer', {
          optional: [source],
        }),
      ],
      'Mismatched dependency for consumer: source',
    ),
  ).toMatchObject([
    {
      code: 'dependency-mismatch',
      required: false,
    },
  ])
})

it('preserves the installation TypeError for malformed dependency arrays', () => {
  const plugins = [
    plugin('broken', {
      // @ts-expect-error JavaScript callers can supply a non-array dependency list.
      requires: 'source',
      optional: [
        // @ts-expect-error A name alone is not a plugin descriptor.
        {
          name: 'source',
        },
      ],
    }),
  ]

  expect(rejected(plugins, 'Invalid dependencies: broken')).toMatchObject([
    {
      code: 'invalid-dependencies',
      required: true,
    },
    {
      code: 'invalid-dependency',
      required: false,
    },
  ])
  expect(() =>
    createManager({
      plugins,
    }),
  ).toThrow(TypeError)
})

it.each([
  [true, 'requires'],
  [false, 'optional'],
] as const)(
  'explains the order of a present provider (required = %s)',
  (required, list) => {
    const provider = plugin('B')
    const consumer = plugin('A', {
      [list]: [provider],
    })
    const plugins = Object.freeze([consumer, provider])

    expect(
      rejected(
        plugins,
        'Install B before A (out of order or circular dependency)',
      ),
    ).toStrictEqual([
      {
        code: 'dependency-order',
        message: 'Install B before A',
        plugin: 'A',
        pluginIndex: 0,
        relatedPlugin: 'B',
        relatedIndex: 1,
        required,
        path: ['A', 'B'],
      },
    ])
    expect(validatePlugins([provider, consumer])).toStrictEqual([])
    expect(plugins[0]).toBe(consumer)
  },
)

it('returns the closed cycle once, excluding the incoming branch and absent optional edges', () => {
  const plugins = [
    plugin('parent', {
      requires: ['A'],
    }),
    plugin('A', {
      requires: ['B'],
    }),
    plugin('B', {
      optional: ['absent', 'C'],
    }),
    plugin('C', {
      requires: ['A'],
    }),
    plugin('D', {
      optional: ['E'],
    }),
    plugin('E', {
      requires: ['D'],
    }),
  ]

  expect(
    rejected(
      plugins,
      'Install A before parent (out of order or circular dependency)',
    ),
  ).toMatchObject([
    {
      code: 'dependency-order',
      path: ['parent', 'A'],
    },
    {
      code: 'dependency-cycle',
      pluginIndex: 1,
      relatedIndex: 2,
      required: true,
      path: ['A', 'B', 'C', 'A'],
    },
    {
      code: 'dependency-cycle',
      pluginIndex: 4,
      relatedIndex: 5,
      required: false,
      path: ['D', 'E', 'D'],
    },
  ])
  expect(
    rejected(
      plugins.slice(1, 4),
      'Install B before A (out of order or circular dependency)',
    ),
  ).toMatchObject([
    {
      code: 'dependency-cycle',
      path: ['A', 'B', 'C', 'A'],
    },
  ])
})

it('reports invalid rules and distinguishes unknown, observing and repeated members', () => {
  const plugins = [source, other, observer]
  const invalid: CompositionRule = {
    ...race,
    // @ts-expect-error Incomplete JavaScript rule.
    names: ['source'],
  }

  expect(
    rejected(plugins, 'Invalid composition rule', [invalid]),
  ).toMatchObject([
    {
      code: 'invalid-rule',
      ruleIndex: 0,
    },
  ])

  for (const [name, code] of [
    ['missing', 'unknown-recognizer'],
    ['observer', 'observer-in-rule'],
  ] as const) {
    const rules = [createRaceRule('source', name)]

    expect(
      rejected(
        plugins,
        `Unknown, observing or repeated recognizer: ${name}`,
        rules,
      ),
    ).toMatchObject([
      {
        code,
        plugin: name,
        ruleIndex: 0,
      },
    ])
  }

  expect(
    rejected(plugins, 'Unknown, observing or repeated recognizer: other', [
      race,
      createRaceRule('other', 'source'),
    ]),
  ).toMatchObject([
    {
      code: 'repeated-recognizer',
      pluginIndex: 1,
      ruleIndex: 1,
    },
    {
      code: 'repeated-recognizer',
      pluginIndex: 0,
      ruleIndex: 1,
    },
  ])
})

it('rejects non-callable configuration hooks before the first setup', () => {
  for (const field of ['mergeOptions', 'resolveOptions']) {
    const invalid = plugin('invalid', {
      [field]: true,
    })
    const issues = rejected(
      [source, invalid],
      'Invalid or duplicate plugin: invalid',
    )

    expect(issues[0]?.code).toBe('invalid-plugin')
  }
})
