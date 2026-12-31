import { computed } from 'vue'
import { compareRun } from '../../../../examples/vanilla/inspect.ts'
import { useRecordingState } from './useRecordingState'

export function useTraceInspector() {
  const recordingState = useRecordingState()
  const {
    baselineReplay,
    panThreshold,
    longPressDelay,
    additionalThresholds,
    policy,
    hasBaselineDetails,
  } = recordingState

  /**
   * Compare each parameter separately, ignoring object property order at the top level.
   * @param frameIndex - Recording frame index.
   * @param eventIndex - Event index in dispatch order.
   * @returns Changed parameter names.
   */
  function getChangedKeys(frameIndex: number, eventIndex: number) {
    const baselineDetails =
      baselineReplay.value.details[frameIndex]?.[eventIndex] ?? {}
    const currentDetails =
      currentReplay.value.details[frameIndex]?.[eventIndex] ?? {}

    return [
      ...new Set([
        ...Object.keys(baselineDetails),
        ...Object.keys(currentDetails),
      ]),
    ].filter(
      key =>
        JSON.stringify(baselineDetails[key])
        !== JSON.stringify(currentDetails[key]),
    )
  }

  /**
   * Replay only when input or settings change.
   */
  const currentReplay = computed(() =>
    compareRun(
      baselineReplay.value.recording,
      panThreshold.value,
      longPressDelay.value,
      {
        ...additionalThresholds.value,
        policy: policy.value,
      },
    ),
  )
  /**
   * Validated recording shared by both sides.
   */
  const frames = computed(() => baselineReplay.value.recording.frames)
  /**
   * First changed event sequence, including timer deadlines.
   */
  const firstDiffFrameIndex = computed(() =>
    currentReplay.value.events.findIndex(
      (events, frameIndex) =>
        JSON.stringify(events)
          !== JSON.stringify(baselineReplay.value.events[frameIndex])
        || (hasBaselineDetails.value
          && events.some(
            (_, eventIndex) =>
              getChangedKeys(frameIndex, eventIndex).length > 0,
          )),
    ),
  )

  return {
    ...recordingState,
    currentReplay,
    getChangedKeys,
    frames,
    firstDiffFrameIndex,
  }
}
