import { definePlugin, event } from '@one-touch/plugin'
import { BONUS_POINTS, DEFAULT_DELAY_MS, PLUGIN_VERSION } from './constants.js'

/**
 * Emit once when the first contact survives the configured delay.
 */
export const pulse = definePlugin({
  name: 'pulse',
  meta: {
    version: PLUGIN_VERSION,
  },
  events: {
    pulseReady: event<number>(),
  },
  defaults: {
    delayMs: DEFAULT_DELAY_MS,
  },
  /**
   * Normalize the threshold once per installation.
   * @param delayMs - Nonnegative milliseconds, including zero.
   * @returns Delay rounded up to whole milliseconds.
   */
  resolveOptions({ delayMs }) {
    if (!Number.isFinite(delayMs) || delayMs < 0) {
      throw new RangeError('Expected a finite nonnegative delay')
    }

    return Math.ceil(delayMs)
  },
  setup({ options, schedule, emit, onReset, onDispose }) {
    let firstId: number | undefined
    let cancel: (() => void) | undefined

    /**
     * Release the timer and clear the extension state on every exit path.
     */
    function stop() {
      firstId = undefined
      cancel?.()
      cancel = undefined
    }

    onReset(stop)
    onDispose(stop)

    return {
      extension: {
        /**
         * @returns Whether the current contact still has a scheduled pulse.
         * @example
         * ```typescript
         * import { createManager } from '@one-touch/manager'
         * import { pulse } from 'one-touch-press-counter'
         * const manager = createManager({ plugins: [pulse] })
         * manager.extensions.pulse.pending() // false
         * manager.destroy()
         * ```
         */
        pending: () => cancel !== undefined,
      },
      onStart(frame) {
        firstId = frame.points[0]?.id
        cancel = schedule(options, () => {
          cancel = undefined
          firstId = undefined
          emit('pulseReady', options)
        })
      },
      onFrame(frame) {
        // A partial lift does not call onEnd while another finger remains.
        if (
          firstId !== undefined
          && !frame.points.some(point => point.id === firstId)
        ) {
          stop()
        }
      },
      onEnd: stop,
      onCancel: stop,
    }
  },
})

/**
 * Optional provider sharing a per-installation extension.
 */
export const bonus = definePlugin({
  name: 'bonus',
  meta: {
    version: PLUGIN_VERSION,
  },
  events: [],
  setup() {
    return {
      extension: {
        points: BONUS_POINTS,
      },
    }
  },
})

/**
 * Count confirmed presses using the installed providers by object identity.
 */
export const counter = definePlugin({
  name: 'counter',
  meta: {
    version: PLUGIN_VERSION,
  },
  requires: [pulse],
  optional: [bonus],
  events: {
    counted: event<{ count: number; delayMs: number }>(),
  },
  setup({ subscribe, getExtension, emit, onReset }) {
    const step = 1 + (getExtension('bonus')?.points ?? 0)
    let count = 0

    subscribe('pulseReady', delayMs => {
      count += step
      emit('counted', {
        count,
        delayMs,
      })
    })
    onReset(() => {
      count = 0
    })

    return {
      extension: {
        /**
         * @returns Points accumulated by this installation since reset.
         * @example
         * ```typescript
         * import { createManager } from '@one-touch/manager'
         * import { counter, pulse } from 'one-touch-press-counter'
         * const manager = createManager({ plugins: [pulse, counter] })
         * manager.extensions.counter.read() // 0
         * manager.destroy()
         * ```
         */
        read: () => count,
      },
    }
  },
})
