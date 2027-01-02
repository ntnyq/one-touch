import * as scopedCore from '@one-touch/core'
import * as scopedPlugin from '@one-touch/plugin'
import { createPluginTester } from '@one-touch/test-utils'
import { createGesture } from 'one-touch'
import type { GestureOptions } from 'one-touch'
import { createSession } from 'one-touch/core'
import type * as core from 'one-touch/core'
import { createDebugger, createGestureProfiler } from 'one-touch/devtools'
import type { Recording } from 'one-touch/devtools'
import type { BindGestureOptions } from 'one-touch/dom'
import {
  createManager,
  createNestedGesture,
  createRaceRule,
  validatePlugins,
} from 'one-touch/manager'
import type { PluginDiagnostic } from 'one-touch/manager'
import type { Matrix } from 'one-touch/math'
import { createTransformMapper, createViewport } from 'one-touch/physics'
import type { TransformMappingOptions } from 'one-touch/physics'
import { definePlugin, event as declareEvent } from 'one-touch/plugin'
import type * as plugin from 'one-touch/plugin'
import type { AdvancedOptions, MotionEvent } from 'one-touch/plugin'
import { createCarouselPreset, createDragSortPreset } from 'one-touch/presets'
import {
  createDefaultPlugins,
  createPan,
  createTap,
  createEdgePan,
  createFlick,
  createForcePress,
  createMultiFingerMultiTap,
  createPanHold,
  createMultiFingerTap,
  createMultiFingerLongPress,
  createMultiFingerPan,
} from 'one-touch/recognizers'

const options: core.CoreGestureOptions = {}
const session = createSession(options)
const scopedOptions: scopedCore.CoreGestureOptions<{ id: number }> = {
  onInput(frame) {
    frame.rawEvent?.id.toFixed()
  },
}
const scopedSession: core.GestureInstance<{ id: number }> =
  scopedCore.createSession(scopedOptions)

scopedSession.destroy()

// @ts-expect-error The Core subpath no longer exports the preset factory name.
export type RemovedCoreFactory = typeof core.createGesture
// @ts-expect-error Both Core entries expose the session factory under createSession.
export type RemovedScopedFactory = typeof scopedCore.createGesture
// @ts-expect-error Core options use the explicit CoreGestureOptions name.
export type RemovedCoreOptions = core.GestureOptions
// @ts-expect-error The scoped entry also omits the old configuration alias.
export type RemovedScopedOptions = scopedCore.GestureOptions

// @ts-expect-error Both plugin entries expose only definePlugin for declarations.
export type RemovedRecognizer = typeof plugin.defineRecognizer
// @ts-expect-error The scoped entry must also reject the alias.
export type RemovedScopedRecognizer = typeof scopedPlugin.defineRecognizer

// @ts-expect-error Core sessions have no recognizer subscriptions.
export type SessionListener = typeof session.subscribe

const chain = [
  {
    gesture: session,
  },
]
const native = () => true

createNestedGesture(chain, {
  native: (frame, delta) => frame.isFirst || delta.y > 0,
  reselectOnDirectionChange: true,
}).destroy()
// @ts-expect-error Native scrolling belongs in the options object.
createNestedGesture(chain, native)
// @ts-expect-error Routing accepts only one options object.
createNestedGesture(chain, undefined, {
  reselectOnDirectionChange: true,
})

const viewport = createViewport(
  () => ({
    width: 200,
    height: 100,
  }),
  4,
)
const pivot = {
  x: 20,
  y: 10,
}
const delta = {
  x: 5,
  y: -3,
}

viewport.zoom(2, {
  delta,
})
// @ts-expect-error A bare point does not identify its role.
viewport.zoom(2, pivot)
// @ts-expect-error Pivot and delta share one options object.
viewport.zoom(2, pivot, delta)

const mapping: TransformMappingOptions = {
  scaleSensitivity: 0.5,
  rotationSensitivity: 1,
  snapAngles: [0, 90],
  snapTolerance: 4,
  origin: {
    x: 0,
    y: 0,
  },
}
const project = createTransformMapper(mapping)

export const browserOptions: BindGestureOptions = {
  buttons: 3,
  ignore: 'button',
  cancelOnLeave: true,
}

const presetOptions: GestureOptions<{ source: string }> = {
  pan: {
    threshold: [10, 5],
    axisAngle: 30,
    activationDelay: 20,
    maxPointers: 2,
    filterTaps: true,
    velocityWindow: 40,
  },
  tap: {
    minDuration: 10,
  },
  swipe: {
    velocityMode: 'release',
  },
  onTransform(event) {
    project(event)
    const matrix: Matrix = event.matrix
    const source: string | undefined = event.rawEvent?.source

    return {
      matrix,
      source,
    }
  },
}
const gesture = createGesture(presetOptions)

const inspector = createDebugger()
const manager = createManager({
  plugins: [createPan()],
  lifecycleNow: () => 0,
  trace(entry) {
    inspector.trace(entry)

    if (entry.kind === 'lifecycle') {
      entry.durationMs.toFixed()
      // @ts-expect-error Timings never include a native event.
      Object.is(entry.rawEvent, undefined)
    }
  },
})

manager.disable('pan')
manager.disable()
manager.enable()
manager.enable('pan')
// @ts-expect-error Only installed plugins can be disabled.
manager.disable('tap')
// @ts-expect-error Only installed plugins can be enabled.
manager.enable('tap')
// @ts-expect-error Global manager controls use disable().
export type RemovedPause = typeof manager.pause
// @ts-expect-error Global manager controls use enable().
export type RemovedResume = typeof manager.resume

inspector.getPluginStats(manager.getPlugins())[0]?.p95Ms.toFixed()

const panNames: readonly 'pan'[] = manager.getDependencyGraph().nodes
const panName: 'pan' | undefined = manager.getPlugins()[0]?.name
const panThreshold: number | undefined =
  manager.getPluginOptions('pan').resolved.axisThreshold

// @ts-expect-error This manager only installs pan.
manager.getPluginOptions('tap')
// @ts-expect-error Installation snapshots are read-only.
manager.getPluginOptions('pan').resolved.axisThreshold = 1

const unsubscribe: () => void = manager.subscribe('pan', event => {
  const isIntentional: true = event.isIntentional

  return [isIntentional, event.delta.x, panNames, panName, panThreshold]
})

unsubscribe()
manager.updateOptions({
  pan: {
    shouldLockAxis: true,
  },
})
manager.updateOptions({
  pan: {
    // @ts-expect-error Axis locking requires a boolean.
    shouldLockAxis: 'x',
  },
})
// @ts-expect-error Only events from registered recognizers are available.
manager.subscribe('pinch', () => {})
// @ts-expect-error Advanced recognizers require explicit registration.
gesture.subscribe('pressRepeat', () => {})

const legacyOptions: AdvancedOptions = {
  multiTap: {},
  twoFingerTap: {},
  multiFingerSwipe: {},
  edgeSwipe: {},
  pressRepeat: {},
  longPressPan: {},
  doubleTapPan: {},
}

const multi = createGesture({
  plugins: [
    createEdgePan(),
    createFlick(),
    createForcePress(),
    createMultiFingerMultiTap({
      maxPressInterval: 40,
    }),
    createPanHold(),
    createMultiFingerLongPress(legacyOptions.multiFingerLongPress),
    createMultiFingerTap(legacyOptions.multiFingerTap),
    createMultiFingerPan(legacyOptions.multiFingerPan),
  ],
  swipe: {
    direction: 'right',
    maxAngle: 20,
    axis: 'x',
    minDuration: 40,
  },
  onEdgePanEnd: event => event.movement.x,
  onFlick: event => event.releaseVelocity.x,
  onForcePress: frame => frame.points.length,
  onMultiFingerMultiTap: frame => frame.center,
  onPanHold: event => event.delta.x,
  onMultiFingerLongPress(frame) {
    return frame.points.length
  },
  onMultiFingerTap(frame) {
    // @ts-expect-error A tap delivers a frame without motion data.
    const motion: MotionEvent = frame

    return motion.movement.x
  },
  onMultiFingerPan(event) {
    const motion: MotionEvent = event

    return motion.movement.x
  },
})

multi.updateOptions({
  multiFingerLongPress: {
    pointers: 3,
    delay: 400,
    tolerance: 5,
  },
  multiFingerTap: {
    pointers: 3,
    tolerance: 4,
  },
  multiFingerPan: {
    pointers: 3,
    threshold: 8,
  },
})
multi.updateOptions({
  multiFingerPan: {
    // @ts-expect-error The contact count must be numeric.
    pointers: '3',
  },
})
gesture.updateOptions({
  // @ts-expect-error Multi-finger options require the corresponding plugin.
  multiFingerTap: {
    pointers: 3,
  },
})

const profiler = createGestureProfiler({
  now: Date.now,
})
const carousel = createCarouselPreset(
  {
    count: 3,
    width: 320,
    render: () => {},
  },
  {
    trace: entry => profiler.trace(entry),
    lifecycleNow: () => 0,
    onInput: frame => profiler.onInput(frame),
  },
)

profiler.start()
export const capture: Recording = profiler.stop()
carousel.destroy()

const sortable = createDragSortPreset({
  count: 3,
  rowHeight: 48,
  getScrollTop: () => 0,
  preview: move => move?.offset,
  commit: (from, to) => [from, to],
})

sortable.updateOptions({
  longPressPan: {
    delay: 300,
    tolerance: 4,
  },
})
sortable.subscribe('longPressPan', event => event.movement.y)
// @ts-expect-error Sorting only registers longPressPan.
sortable.subscribe('pan', () => {})
sortable.refresh()
sortable.reset()
sortable.destroy()

// @ts-expect-error Use press() to send start frames.
export type RemovedTesterStart = ReturnType<typeof createPluginTester>['start']
// @ts-expect-error Use release() to send end frames.
export type RemovedTesterEnd = ReturnType<typeof createPluginTester>['end']

export function checkPluginTester() {
  const tap = createTap()
  const counter = scopedPlugin.definePlugin({
    name: 'counter',
    requires: [tap],
    events: {
      counted: declareEvent<number>(),
    },
    setup({ subscribe, emit }) {
      let count = 0

      subscribe('tap', () => emit('counted', ++count))

      return {
        extension: {
          read: () => count,
        },
      }
    },
  })
  const decorated = Object.assign([tap, counter] as const, createPan())
  const tupleTester = createPluginTester(decorated)

  tupleTester.press()
  tupleTester.release()
  tupleTester.gesture.extensions.counter.read().toFixed()
  // @ts-expect-error Array fields cannot register the pan recognizer.
  tupleTester.assertEvent('pan')
  tupleTester.destroy()

  const rulesPlugin = scopedPlugin.definePlugin({
    name: 'rules',
    defaults: {
      limit: 1,
    },
    events: [],
    setup,
  })
  const settings = {
    rules: {
      limit: 2,
    },
  }

  const invalidSettings = {
    rules: {
      limit: '2',
    },
  }

  // @ts-expect-error A plugin named rules keeps its numeric settings in the single-plugin form.
  createPluginTester(rulesPlugin, invalidSettings)
  // @ts-expect-error The tuple shortcut also validates the rules plugin's settings.
  createPluginTester([tap, rulesPlugin], invalidSettings)
  createPluginTester(rulesPlugin, settings).destroy()
  createPluginTester([tap, rulesPlugin], settings).destroy()
  createPluginTester({
    plugins: [tap, counter, rulesPlugin],
    options: settings,
    rules: [createRaceRule('tap', 'counter')],
  }).destroy()

  const selection = ['counted', 'tap'] as const

  const selected = createPluginTester({
    plugins: [tap, counter],
    options: {
      tap: {
        tolerance: 8,
      },
    },
    rules: [createRaceRule('tap', 'counter')],
    recordEvents: selection,
  })

  selected.assertEvent('counted').toFixed()
  selected.gesture.extensions.counter.read().toFixed()
  selected.destroy()
  createPluginTester({
    plugins: [tap],
    recordEvents: [],
  }).destroy()
  // @ts-expect-error Recording is configured only through the object form.
  createPluginTester(tap, undefined, [])
  // @ts-expect-error The tuple shortcut takes at most two arguments.
  createPluginTester([tap, counter], undefined, selection)
  const unknownEvent = {
    plugins: [tap, counter],
    recordEvents: ['pan'],
  } as const

  // @ts-expect-error The recording list cannot widen the plugin tuple.
  createPluginTester(unknownEvent)
  const wrongOrder = {
    plugins: [counter, tap],
  } as const

  // @ts-expect-error The provider must precede its consumer in the object form.
  createPluginTester(wrongOrder)
  const tester = createPluginTester({
    plugins: [tap, counter],
    options: {
      tap: {
        tolerance: 8,
      },
    },
    rules: [
      {
        mode: 'simultaneous',
        names: ['tap', 'counter'],
      },
    ],
  })

  tester.tap()
  tester.assertEvents(['tap', 'counted'])
  tester.assertEventCount('counted', 1)
  tester.assertEvent('counted', value => value === 1).toFixed()
  tester
    .assertExtension('counter', state => state.read() === 1)
    .read()
    .toFixed()
  // @ts-expect-error The plugin tuple excludes pan.
  tester.assertEvent('pan')
  // @ts-expect-error Only installed extensions are available.
  tester.assertExtension('longPress', () => true)
  tester.gesture.extensions.tap.hasPendingTap()
  tester.gesture.extensions.counter.read().toFixed()
  tester.gesture.once('counted', count => count.toFixed())
  const result = tester.events.find(entry => entry.name === 'counted')

  result?.payload.toFixed()
  // @ts-expect-error The derived payload is numeric.
  const text: string | undefined = result?.payload

  tester.destroy()
  // @ts-expect-error A single plugin cannot supply its own dependency.
  createPluginTester(counter)
  // @ts-expect-error The tap provider must be installed first.
  createPluginTester([counter, tap])
  const invalidRule = {
    rules: [
      {
        mode: 'race',
        names: ['tap', 'pan'],
      },
    ],
  } as const
  const invalidPan = {
    pan: {
      threshold: '8',
    },
  }

  const unknownMember = {
    plugins: [tap, counter],
    rules: invalidRule.rules,
  } as const

  // @ts-expect-error Only registered names may appear in object rules.
  createPluginTester(unknownMember)
  const invalidOptions = {
    plugins: [createPan()],
    options: invalidPan,
  } as const

  // @ts-expect-error Object options retain numeric thresholds.
  createPluginTester(invalidOptions)
  createPluginTester(tap, {
    // @ts-expect-error Single-plugin shortcuts only accept plugin settings.
    rules: [],
  })
  // @ts-expect-error Even valid composition rules require the object form.
  createPluginTester([tap, counter], {
    tap: {},
    rules: [createRaceRule('tap', 'counter')],
  })
  // @ts-expect-error Pan thresholds are numeric.
  createPluginTester(createPan(), invalidPan)

  return text
}

function setup() {
  return {
    onFrame() {},
  }
}

export function checkEventOwnership() {
  const source = definePlugin({
    name: 'source',
    events: {
      step: declareEvent<number>(),
    },
    setup,
  })
  const other = definePlugin({
    name: 'other',
    events: {
      step: declareEvent<number>(),
    },
    setup,
  })
  const alias = definePlugin({
    name: 'alias',
    events: {
      Step: declareEvent<string>(),
    },
    setup,
  })
  const reserved = definePlugin({
    name: 'reserved',
    events: {
      input: declareEvent<number>(),
    },
    setup,
  })
  const observer = definePlugin({
    name: 'onStep',
    events: [],
    setup,
  })

  const diagnostics = validatePlugins([source, other])
  const issue: PluginDiagnostic | undefined = validatePlugins([
    source,
    alias,
  ])[0]

  if (issue?.path) {
    // @ts-expect-error Diagnostics are read-only.
    diagnostics[0] = issue
    // @ts-expect-error Diagnostic paths preserve registration order.
    issue.path[0] = source.name
  }

  createManager({
    plugins: [source, createTap()],
    onStep: value => value.toFixed(),
    onTap: frame => frame.center.x.toFixed(),
  }).destroy()
  createManager({
    // @ts-expect-error Matching payloads do not allow two owners.
    plugins: [source, other],
  })
  createManager({
    // @ts-expect-error Event names that differ only in initial case share onStep.
    plugins: [alias, source],
  })
  createManager({
    // @ts-expect-error The core input observer owns onInput.
    plugins: [reserved],
  })
  createManager({
    plugins: [source, observer],
  })
  createManager({
    plugins: [observer, source],
  })
  // @ts-expect-error Single-plugin testers enforce the session callback reservation.
  createPluginTester(reserved)
  // @ts-expect-error The tuple overload checks callback collisions.
  createPluginTester([source, alias])
}

export function checkPresetEvents() {
  const replacement = definePlugin({
    name: 'replacement',
    events: ['doubleTap'],
    setup,
  })
  const observer = definePlugin({
    name: 'onPanEnd',
    events: [],
    setup,
  })

  createGesture({
    // @ts-expect-error The built-in tap plugin already owns doubleTap.
    plugins: [replacement],
  })
  createDefaultPlugins({
    // @ts-expect-error The tuple factory checks all events of the built-in tap plugin.
    plugins: [replacement],
  })
  const slideOptions = {
    count: 3,
    width: 300,
    render: () => {},
  }

  const hooks = {
    plugins: [observer],
  } as const

  createCarouselPreset(slideOptions, hooks)
}

export function checkTapSettings() {
  const tap = createTap({
    doubleTap: {
      interval: 200,
    },
  })
  const overrides = {
    tap: {
      doubleTap: {
        distance: 12,
      },
    },
  }
  const tapManager = createManager({
    plugins: [tap],
    options: overrides,
  })

  tapManager.updateOptions(overrides)
  createGesture({
    doubleTap: {
      interval: 200,
    },
  }).updateOptions(overrides)
  createPluginTester(tap, overrides)
  createPluginTester([tap], overrides)
  createPluginTester({
    plugins: [tap],
    options: overrides,
  })

  const legacy = {
    doubleTap: {
      interval: 30,
    },
  }

  createManager({
    plugins: [tap],
    // @ts-expect-error Matching limits must belong to tap.
    options: legacy,
  })
  // @ts-expect-error An event is not a patch key.
  tapManager.updateOptions(legacy)
  // @ts-expect-error The tester uses the registered name.
  createPluginTester(tap, legacy)
  const invalidTester = {
    plugins: [tap] as const,
    options: legacy,
  }

  // @ts-expect-error The named tester has the same settings map.
  createPluginTester(invalidTester)
  createGesture({
    tap: {
      // @ts-expect-error The preset has a separate top-level shortcut.
      doubleTap: legacy.doubleTap,
    },
  })
  createMultiFingerTap({
    // @ts-expect-error Multi-finger tap does not match pairs.
    doubleTap: legacy.doubleTap,
  })

  return tapManager.getPluginOptions('tap').resolved.doubleTap?.interval
}

export function checkPresetTapVariable() {
  const mixed = {
    tap: {
      tolerance: 4,
      doubleTap: {
        interval: 200,
      },
    },
  }

  // @ts-expect-error A preset's pair window belongs at the top level, including in variables.
  createGesture(mixed)
  // @ts-expect-error The tuple factory follows the same preset contract.
  createDefaultPlugins(mixed)
}

export function checkSelectedPreset() {
  const plugins = createDefaultPlugins({
    only: ['pan', 'tap'],
  })
  const first: 'tap' = plugins[0].name
  const second: 'pan' = plugins[1].name
  const count: 2 = plugins.length
  const selected = createGesture({
    only: ['tap'],
    doubleTap: {
      interval: 200,
    },
    onDoubleTap: frame => frame.center.x.toFixed(),
  })

  selected.subscribe('singleTap', frame => frame.duration.toFixed())
  selected.updateOptions({
    tap: {
      doubleTap: {
        interval: 150,
      },
    },
  })
  // @ts-expect-error Pan events are not installed.
  selected.subscribe('pan', () => {})
  // @ts-expect-error Disabled recognizers have no extension.
  const missing: unknown = selected.extensions.pan

  selected.updateOptions({
    // @ts-expect-error Disabled recognizers cannot be configured.
    pan: {
      threshold: 2,
    },
  })

  createGesture({
    only: ['tap'],
    // @ts-expect-error Rules must name selected recognizers.
    rules: [createRaceRule('tap', 'pan')],
  })

  createGesture({
    only: ['tap'],
    // @ts-expect-error Pan callbacks require pan.
    onPan: () => {},
  })

  createGesture({
    only: ['pan'],
    // @ts-expect-error The tap factory owns doubleTap.
    doubleTap: {
      interval: 200,
    },
  })

  createDefaultPlugins({
    only: ['tap'],
    // @ts-expect-error Thresholds must match the selection.
    pan: {
      threshold: 8,
    },
  })

  createGesture({
    // @ts-expect-error Duplicate literal selection.
    only: ['tap', 'tap'],
  })

  createDefaultPlugins({
    // @ts-expect-error An event is not a recognizer.
    only: ['doubleTap'],
  })
  const observer = definePlugin({
    name: 'selectedObserver',
    requires: ['pan'],
    events: [],
    setup,
  })

  createDefaultPlugins({
    only: ['tap'],
    // @ts-expect-error The selected preset does not include pan.
    plugins: [observer],
  })

  createGesture({
    only: ['tap'],
    // @ts-expect-error The selected preset does not include pan.
    plugins: [observer],
  })
  createGesture({
    only: ['pan'],
    plugins: [observer],
    onPan: e => e.movement.x.toFixed(),
  })

  return {
    first,
    second,
    count,
    missing,
  }
}
