import { INPUT_TYPE } from '@one-touch/core'
import { createManager } from '@one-touch/manager'
import type {
  CheckedPlugins,
  GestureManager,
  PluginRegistration,
  ManagerOptions,
} from '@one-touch/manager'
import { getCenter } from '@one-touch/math'
import { clamp } from '@one-touch/physics'
import type { AXIS, MotionEvent, TransformEvent } from '@one-touch/plugin'
import type { createLongPressPan } from '@one-touch/recognizers'
import { createTransform, createPan } from '@one-touch/recognizers'
import { TRACK_DEFAULTS } from './constants.ts'

/**
 * Optional timer, coordinate conversion and inspection hooks for each independent manager.
 */
type Hooks<
  Base extends PluginRegistration,
  Plugins extends readonly PluginRegistration[],
> = Pick<
  ManagerOptions<readonly [], unknown>,
  'clock' | 'mapPoint' | 'trace' | 'lifecycleNow' | 'onInput'
> & {
  /**
   * Extra plugins follow the preset recognizer and share its manager.
   */
  plugins?: CheckedPlugins<Plugins, readonly [Base]>
  /**
   * Settings for additional registrations, independent of the preset recognizer.
   */
  options?: ManagerOptions<NoInfer<Plugins>, unknown>['options']
}

/**
 * Require the registrations when callers explicitly specify a nonempty tuple.
 */
export type HookArguments<P extends readonly PluginRegistration[], Options> = [
  hooks?: Options,
]
  & (P extends readonly []
    ? unknown
    : [
        hooks: Options & {
          /**
           * Plugins promised by the manager's return type.
           */
          plugins: P
        },
      ])

/**
 * Registrations available to presets that own a pan recognizer.
 */
export type PanHooks<P extends readonly PluginRegistration[]> = Hooks<
  ReturnType<typeof createPan>,
  P
>

/**
 * Registrations available to canvas and image preview surfaces.
 */
export type SurfaceHooks<P extends readonly PluginRegistration[]> = Hooks<
  ReturnType<typeof createTransform>,
  P
>

/**
 * Drag sorting installs longPressPan before any extra registrations.
 */
export type SortHooks<P extends readonly PluginRegistration[]> = Hooks<
  ReturnType<typeof createLongPressPan>,
  P
>

/**
 * Keep preset callbacks contextualized by their own recognizer and expose all
 * installed events and extensions on the resulting manager.
 * @param base - Recognizer owned by this preset.
 * @param hooks - Session settings and caller registrations.
 * @param callbacks - Built-in handlers that maintain the preset state.
 * @returns Manager in actual installation order.
 */
export function createPresetManager<
  Base extends PluginRegistration,
  P extends readonly PluginRegistration[],
>(
  base: Base,
  hooks: Hooks<NoInfer<Base>, P>,
  callbacks: Omit<ManagerOptions<readonly [Base], unknown>, 'plugins'>,
): GestureManager<readonly [Base, ...P]>
/**
 * Pass dynamic lists through the manager's runtime dependency checks.
 * @param base - First registration owned by the preset.
 * @param hooks - Additional providers and session settings.
 * @param callbacks - Preset lifecycle listeners.
 * @returns Manager for the combined sequence.
 */
export function createPresetManager(
  base: PluginRegistration,
  hooks: Hooks<PluginRegistration, readonly PluginRegistration[]>,
  callbacks: object,
) {
  if (hooks.options && Object.hasOwn(hooks.options, base.name)) {
    throw new Error('Configure the preset recognizer through preset settings')
  }

  return createManager({
    ...hooks,
    ...callbacks,
    plugins: [base, ...(hooks.plugins ?? [])],
  })
}

/**
 * Include lifted coordinates when measuring the final step before rebasing.
 * @param event - Transform update or release.
 * @returns Current pivot in input coordinates.
 */
export function getPivot(event: TransformEvent) {
  return event.type === INPUT_TYPE.end
    ? (getCenter([...event.points, ...event.changedPoints]) ?? event.center)
    : event.center
}

/**
 * Keep tentative transforms separate so even a silent reset discards them.
 * @param initial - Fitted view or identity matrix.
 * @param apply - Apply one incremental change.
 * @param render - Display the current view.
 * @param hooks - Optional clock, point mapper, diagnostics and ordered plugins.
 * @returns A one- and two-contact gesture manager.
 */
export function createSurface<T, P extends readonly PluginRegistration[]>(
  initial: T,
  apply: (state: T, event: TransformEvent) => T,
  render: (state: T) => void,
  hooks: SurfaceHooks<P>,
) {
  let committed = initial
  let current = initial

  return createPresetManager(createTransform(), hooks, {
    onTransformStart() {
      current = committed
    },
    onTransform(event) {
      current = apply(current, event)
      render(current)
    },
    onTransformEnd(event) {
      committed = apply(current, event)
      render(committed)
    },
    onTransformCancel() {
      render(committed)
    },
  })
}

/**
 * Validate uniform track geometry before subscribing.
 * @param count - Number of available positions.
 * @param size - Pixels between positions.
 */
export function assertTrack(count: number, size: number) {
  if (
    !Number.isSafeInteger(count)
    || count < 1
    || !Number.isFinite(size)
    || size <= 0
  ) {
    throw new RangeError('Expected a positive count and step size')
  }
}

/**
 * Lock the dominant axis and advance by at most one position per release.
 * @param track - Locked axis, step in pixels, count and initial index.
 * @param render - Fractional position and completion flag.
 * @param hooks - Optional clock, point mapper, diagnostics and ordered plugins.
 * @returns A pan manager with rollback on interruption.
 */
export function createTrack<P extends readonly PluginRegistration[]>(
  track: {
    axis: typeof AXIS.x | typeof AXIS.y
    count: number
    size: number
    index: number
  },
  render: (position: number, settled: boolean) => void,
  hooks: PanHooks<P>,
) {
  const { axis, count, size } = track
  let { index } = track

  assertTrack(count, size)

  if (!Number.isInteger(index) || index < 0 || index >= count) {
    throw new RangeError('Invalid initial track index')
  }

  const project = (step: number) => clamp(index - step, 0, count - 1)

  return createPresetManager(
    createPan({
      axis,
      shouldLockAxis: true,
    }),
    hooks,
    {
      onPan({ movement }) {
        render(project(clamp(movement[axis] / size, -1, 1)), false)
      },
      onPanEnd({ movement, releaseVelocity }) {
        const distance = movement[axis]
        const speed = releaseVelocity[axis]

        if (
          Math.abs(distance) >= size * TRACK_DEFAULTS.distance
          || (distance * speed > 0 && Math.abs(speed) >= TRACK_DEFAULTS.speed)
        ) {
          index = project(Math.sign(distance))
        }

        render(index, true)
      },
      onPanCancel() {
        render(index, true)
      },
    },
  )
}

/**
 * Recover the press position even when pan recognition starts several frames later.
 * @param event - Current pan sample in mapped coordinates.
 * @returns Original pointer position in the same coordinate space.
 */
export function getPanOrigin(event: MotionEvent) {
  return {
    x: event.center.x - event.movement.x,
    y: event.center.y - event.movement.y,
  }
}
