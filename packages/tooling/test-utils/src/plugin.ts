import { createManager } from '@one-touch/manager'
import type {
  CheckedPlugins,
  CompositionRule,
  GestureManager,
  PluginRegistration,
  GestureTrace,
} from '@one-touch/manager'
import { createGestureDriver } from './driver.ts'
import { createPluginAssertions } from './pluginAssertions.ts'
import type { PluginAssertions, PluginEvent } from './pluginAssertions.ts'
import type { SyncDriver } from './types.ts'

/**
 * One input driver and event history for the entire registration tuple.
 */
type PluginTester<TPlugins extends readonly PluginRegistration[]> = SyncDriver
  & PluginAssertions<TPlugins> & {
    /**
     * Manager exposing only the registered events, options and extensions.
     */
    gesture: GestureManager<TPlugins>
    /**
     * Selected events in delivery order, retained across resets.
     */
    events: PluginEvent<TPlugins[number]>[]
    /**
     * Manager diagnostics including measurements, failures and cleanup.
     */
    traces: GestureTrace[]
  }

/**
 * Initial overrides follow the manager's option keys.
 */
type PluginSettings<T extends readonly PluginRegistration[]> = Parameters<
  GestureManager<T>['updateOptions']
>[0]

/**
 * Infer all optional fields solely from the ordered plugin tuple.
 */
interface TesterConfig<TPlugins extends readonly PluginRegistration[]> {
  /**
   * Complete registration order, with providers before their consumers.
   */
  readonly plugins: CheckedPlugins<TPlugins>
  /**
   * Initial overrides keyed by plugin name.
   */
  readonly options?: PluginSettings<NoInfer<TPlugins>>
  /**
   * Composition policies for registered recognizers.
   */
  readonly rules?: readonly CompositionRule<NoInfer<TPlugins[number]['name']>>[]
  /**
   * Pass [] to disable automatic subscriptions.
   * @default All events declared by the supplied plugins.
   */
  readonly recordEvents?: readonly NoInfer<TPlugins[number]['events'][number]>[]
}

/**
 * Test registrations together on one clock, with providers before consumers.
 * @param plugins - Complete registration tuple, without implicit recognizers.
 * @param options - Initial settings keyed by the supplied plugin names. Use the object form for composition rules.
 * @returns A shared driver with assertions for recorded events and current extensions.
 * @example
 * ```typescript
 * import { createPluginTester } from '@one-touch/test-utils'
 * import { createLongPress, createMultiTap } from 'one-touch/recognizers'
 * const tester = createPluginTester([createLongPress(), createMultiTap()])
 * tester.press()
 * tester.assertExtension('longPress', hold => hold.isPending())
 * tester.destroy()
 * ```
 */
export function createPluginTester<
  const TPlugins extends readonly PluginRegistration[],
>(
  plugins: CheckedPlugins<TPlugins>,
  options?: PluginSettings<NoInfer<TPlugins>>,
): PluginTester<TPlugins>
/**
 * Install one plugin with a logical clock and record all declared events.
 * @param plugin - Registration whose required dependencies must be satisfied in isolation.
 * @param options - Initial settings keyed by plugin name.
 * @returns A driver with typed assertions, live manager extensions and event and trace histories.
 * @example
 * ```typescript
 * import { createPluginTester } from '@one-touch/test-utils'
 * import { createLongPress } from 'one-touch/recognizers'
 * const tester = createPluginTester(createLongPress(), { longPress: { delay: 300 } })
 * tester.press({ x: 5, y: 10 })
 * tester.advance(300)
 * tester.release()
 * tester.assertEvents(['longPress'])
 * tester.destroy()
 * ```
 */
export function createPluginTester<const P extends PluginRegistration>(
  plugin: P
    & (readonly [P] extends CheckedPlugins<readonly [P]> ? unknown : never),
  options?: PluginSettings<NoInfer<readonly [P]>>,
): PluginTester<readonly [P]>
/**
 * Select event subscriptions independently of plugin options and composition rules.
 * @param config - Ordered plugins and optional settings, rules and recorded event names.
 * @returns A driver whose event assertions read only the selected history.
 * @example
 * ```typescript
 * import { createTap } from '@one-touch/recognizers'
 * import { createPluginTester } from '@one-touch/test-utils'
 * const tester = createPluginTester({ plugins: [createTap()], recordEvents: ['tap'] })
 * tester.tap()
 * tester.assertEvents(['tap'])
 * tester.destroy()
 * ```
 */
export function createPluginTester<
  const TPlugins extends readonly PluginRegistration[],
>(config: TesterConfig<TPlugins>): PluginTester<TPlugins>
/**
 * Normalize both shortcuts and the object form before creating the test driver.
 * @param plugin - Single descriptor, ordered tuple or named test configuration.
 * @param options - Initial plugin settings for the two shortcuts.
 * @returns One test driver for all registrations.
 * @example
 * ```typescript
 * import { createPluginTester } from '@one-touch/test-utils'
 * import { createLongPress } from 'one-touch/recognizers'
 * const tester = createPluginTester({ plugins: [createLongPress()], recordEvents: [] })
 * tester.press()
 * tester.clock.getPendingCount() // 0
 * tester.destroy()
 * ```
 */
export function createPluginTester(
  plugin:
    | PluginRegistration
    | readonly PluginRegistration[]
    | TesterConfig<readonly PluginRegistration[]>,
  options: object = {},
) {
  if (arguments.length > 2) {
    throw new TypeError('Expected at most two arguments')
  }

  if (Array.isArray(plugin)) {
    return createTester({
      plugins: plugin,
      options,
    })
  }

  if (isDescriptor(plugin)) {
    if ('plugins' in plugin) {
      throw new TypeError(
        'Ambiguous plugin descriptor and tester configuration',
      )
    }

    return createTester({
      plugins: [plugin],
      options,
    })
  }

  if (
    arguments.length !== 1
    || !isRecord(plugin)
    || !('plugins' in plugin)
    || !Array.isArray(plugin.plugins)
  ) {
    throw new TypeError(
      'Expected a plugin, an array or a configuration with a plugins array',
    )
  }

  return createTester(plugin)
}

/**
 * Exclude null, arrays and primitive inputs from object-based overloads.
 * @param value - Unchecked input or settings.
 * @returns Whether named fields can be read from the object.
 */
function isRecord(value: unknown): value is object {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Leave protocol version checks to the manager so incompatible versions retain
 * the diagnostic with the plugin name and both protocol versions.
 * @param value - Potential registration from a JavaScript caller.
 * @returns Whether the descriptor has the fields needed for routing.
 */
function isDescriptor(value: unknown): value is PluginRegistration {
  return (
    isRecord(value)
    && 'protocol' in value
    && 'name' in value
    && typeof value.name === 'string'
    && 'setup' in value
    && typeof value.setup === 'function'
  )
}

/**
 * Read only own settings by registration name. Unrelated getters, callbacks
 * and input mappers must never reach the manager.
 * @param plugins - Registrations whose settings are eligible for forwarding.
 * @param options - Shortcut settings or the named configuration's options.
 * @returns Plugin overrides for the manager settings map.
 */
function selectSettings(
  plugins: readonly PluginRegistration[],
  options: object = {},
) {
  if (!isRecord(options)) {
    throw new TypeError('Expected an object of plugin settings')
  }

  const names = new Set<string>()

  for (const plugin of plugins) {
    if (!isDescriptor(plugin)) {
      throw new TypeError('Expected a plugin descriptor')
    }

    names.add(plugin.name)
  }

  if (
    names.has('tap')
    && !names.has('doubleTap')
    && Object.hasOwn(options, 'doubleTap')
  ) {
    throw new Error('Use tap.doubleTap for matching limits')
  }

  return Object.fromEntries(
    [...names]
      .filter(name => Object.hasOwn(options, name))
      .map(name => [name, Reflect.get(options, name)]),
  )
}

/**
 * Validate dynamic lists before setup and subscribe at most once per event.
 * @param plugins - Complete registrations for this test.
 * @param recordEvents - Optional subset of event names to record.
 * @returns Unique event names for the tester's automatic subscriptions.
 */
function selectEvents<TPlugins extends readonly PluginRegistration[]>(
  plugins: TPlugins,
  recordEvents?: readonly string[],
) {
  const declared = new Set<TPlugins[number]['events'][number]>(
    plugins.flatMap(plugin => plugin.events),
  )

  if (recordEvents === undefined) {
    return declared
  }

  if (!Array.isArray(recordEvents)) {
    throw new TypeError('Expected an array of event names')
  }

  const selected = new Set<TPlugins[number]['events'][number]>(recordEvents)

  for (const name of selected) {
    if (!declared.has(name)) {
      throw new Error(`Unknown event: ${name}`)
    }
  }

  return selected
}

/**
 * Record selected events on the same manager used by the input driver.
 * @param config - Normalized registrations, settings, rules and event selection.
 * @returns Controls and histories scoped to this test.
 */
function createTester<TPlugins extends readonly PluginRegistration[]>(
  config: Omit<TesterConfig<TPlugins>, 'options'> & {
    options?: object
  },
): PluginTester<TPlugins> {
  const { plugins } = config
  const options = Object.hasOwn(config, 'options') ? config.options : undefined
  const rules = Object.hasOwn(config, 'rules') ? config.rules : undefined
  const recordEvents = Object.hasOwn(config, 'recordEvents')
    ? config.recordEvents
    : undefined

  if (rules !== undefined && !Array.isArray(rules)) {
    throw new TypeError('Expected an array of composition rules')
  }

  const settings = selectSettings(plugins, options)
  const names = selectEvents(plugins, recordEvents)
  const events: PluginEvent<TPlugins[number]>[] = []
  const traces: GestureTrace[] = []
  const driver = createGestureDriver(clock =>
    createManager<TPlugins>({
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- The overloads check values and selectSettings filters keys by registration.
      options: settings as PluginSettings<TPlugins>,
      plugins,
      ...(rules && {
        rules,
      }),
      clock,
      trace: entry => traces.push(entry),
    }),
  )

  for (const name of names) {
    driver.gesture.subscribe(name, payload => {
      events.push({
        name,
        payload,
      })
    })
  }

  return Object.assign(
    driver,
    createPluginAssertions<TPlugins>(events, driver.gesture),
    {
      events,
      traces,
    },
  )
}
