import { computed } from 'vue'
import { replayRecording } from '../../../../examples/vanilla/inspect.ts'
import { useRecordingState } from './useRecordingState'

/**
 * Compare event fields independently of their top-level property order.
 */
function getChangedEventFields(
  baseline: Record<string, unknown> = {},
  current: Record<string, unknown> = {},
) {
  const fields = new Set([...Object.keys(baseline), ...Object.keys(current)])

  for (const key of fields) {
    if (JSON.stringify(baseline[key]) === JSON.stringify(current[key])) {
      fields.delete(key)
    }
  }

  return fields
}

export function useTraceInspector() {
  const recordingState = useRecordingState()
  const {
    baselineReplay,
    frameIndex: selectedFrameIndex,
    panThreshold,
    longPressDelay,
    additionalThresholds,
    policy,
    hasBaselineDetails,
  } = recordingState

  /**
   * Replay only when input or settings change.
   */
  const currentReplay = computed(() =>
    replayRecording(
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
              getChangedEventFields(
                baselineReplay.value.details[frameIndex]?.[eventIndex],
                currentReplay.value.details[frameIndex]?.[eventIndex],
              ).size > 0,
          )),
    ),
  )

  const changedFieldsByEvent = computed(() => {
    if (!hasBaselineDetails.value) {
      return []
    }

    const index = selectedFrameIndex.value
    const baseline = baselineReplay.value.details[index] ?? []
    const current = currentReplay.value.details[index] ?? []

    return Array.from(
      {
        length: Math.max(baseline.length, current.length),
      },
      (_, i) => getChangedEventFields(baseline[i], current[i]),
    )
  })

  return {
    ...recordingState,
    currentReplay,
    changedFieldsByEvent,
    frames,
    firstDiffFrameIndex,
  }
}
