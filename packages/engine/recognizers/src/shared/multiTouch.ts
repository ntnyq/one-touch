import { INPUT_TYPE } from '@one-touch/core'
import type { GestureFrame } from '@one-touch/core'
import { POINTER_COUNT } from '@one-touch/plugin'
import { BLOCK_MULTI_TOUCH, PHASE_INDEX } from '../constants.ts'
import type { PhaseIndex, TransformEvent } from '../types.ts'
import { hasSameContacts, measureTransform } from './geometry.ts'

/**
 * Compute pair geometry once even when several plugins consume the frame.
 * @returns Cached pair measurements and a silent reset.
 */
export function createPair<TRaw>() {
  let current: GestureFrame<TRaw> | undefined
  let last: TransformEvent<TRaw> | undefined
  let result: TransformEvent<TRaw> | undefined
  let start = 0
  let isEnding = false

  function reset() {
    current = undefined
    last = undefined
    result = undefined
  }

  function update(frame: GestureFrame<TRaw>) {
    if (current !== frame) {
      current = frame
      result = undefined
      isEnding = !!last && !hasSameContacts(last, frame)

      if (last && (isEnding || frame.type === INPUT_TYPE.move)) {
        result = measureTransform(frame, last, frame.timeStamp - start)
        last = isEnding ? undefined : result
      }

      if (!last && frame.points.length === POINTER_COUNT.pair) {
        last = measureTransform(frame)
        start = frame.timeStamp
      }
    }
  }

  function read(frame: GestureFrame<TRaw>) {
    update(frame)

    if (result) {
      return {
        event: result,
        isEnding,
        isCancelled:
          frame.type !== INPUT_TYPE.end
          || frame.points.length >= POINTER_COUNT.pair,
      }
    }

    return undefined
  }

  return {
    read,
    reset,
  }
}

/**
 * Maintain independent activation and termination for each pair plugin.
 * @param pair - Shared geometry.
 * @param onReset - Register pair cleanup with the current installation.
 * @param notify - Send a lifecycle transition using the plugin's ordered event list.
 * @param clear - Clear any plugin-specific measurements.
 * @returns Hooks for one pair recognizer.
 */
export function createPairHooks<TRaw>(
  pair: ReturnType<typeof createPair<TRaw>>,
  onReset: (run: () => void) => void,
  notify: (
    frame: GestureFrame<TRaw>,
    event: TransformEvent<TRaw>,
    isEnding: boolean,
  ) => { canStart: boolean; send: (phase: PhaseIndex) => void },
  clear?: () => void,
) {
  let isActive = false

  onReset(() => {
    isActive = false
    clear?.()
    pair.reset()
  })

  return {
    blockNative: BLOCK_MULTI_TOUCH,
    onFrame(frame: GestureFrame<TRaw>) {
      const sample = pair.read(frame)

      if (!sample) {
        return
      }

      const { isEnding, event, isCancelled } = sample
      const { canStart, send } = notify(frame, event, isEnding)

      if (isEnding) {
        const wasActive = isActive

        isActive = false

        if (wasActive) {
          send(isCancelled ? PHASE_INDEX.cancel : PHASE_INDEX.end)
        }

        return
      }

      if (!isActive && canStart) {
        isActive = true
        send(PHASE_INDEX.start)
      }

      if (isActive) {
        send(PHASE_INDEX.update)
      }
    },
  }
}
