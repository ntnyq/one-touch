import { ref, shallowRef } from 'vue'
import { compareRun } from '../../../../examples/vanilla/inspect.ts'
import { defaults } from '../../../../examples/vanilla/inspectPreset.ts'
import { version } from '../../../../packages/one-touch/package.json'
import {
  DEFAULT_LONG_PRESS_DELAY,
  BASELINE_PAN_THRESHOLD,
  SAMPLE_RECORDING_JSON,
} from '../constants/traceInspector'
import { parseRecordingInput } from '../utils/recording'

export function useRecordingState() {
  /**
   * Input accepts either recording JSON or an exported reference run.
   */
  const recordingInput = ref('')
  /**
   * Reference results remain fixed while thresholds change.
   */
  const baselineReplay = shallowRef(
    compareRun(
      SAMPLE_RECORDING_JSON,
      BASELINE_PAN_THRESHOLD,
      DEFAULT_LONG_PRESS_DELAY,
    ),
  )
  /**
   * Display label for the reference implementation.
   */
  const baselineLabel = ref(version)
  /**
   * Validation error for the last import.
   */
  const hasLoadError = ref(false)
  /**
   * Frame shown in the trace and event comparison.
   */
  const frameIndex = ref(2)
  /**
   * Pan threshold in pixels.
   */
  const panThreshold = ref(20)
  const policy = ref(defaults())
  /**
   * Hold delay in milliseconds.
   */
  const longPressDelay = ref(DEFAULT_LONG_PRESS_DELAY)
  /**
   * Pinch ratio, rotation degrees and swipe speed in pixels per millisecond.
   */
  const additionalThresholds = ref({
    pinch: 0.02,
    rotate: 3,
    swipe: 0.3,
  })
  /**
   * Older references include event names and times only.
   */
  const hasBaselineDetails = ref(true)

  function loadRecording() {
    try {
      const parsedRecording = parseRecordingInput(recordingInput.value, version)
      const loadedReplay = parsedRecording.baselineReplay

      hasBaselineDetails.value = parsedRecording.hasBaselineDetails
      additionalThresholds.value = {
        pinch: loadedReplay.settings.pinch.threshold,
        rotate: loadedReplay.settings.rotate.threshold,
        swipe: loadedReplay.settings.swipe.velocity,
      }
      policy.value = {
        ...loadedReplay.policy,
        disabled: [...loadedReplay.policy.disabled],
      }
      baselineReplay.value = loadedReplay
      baselineLabel.value = parsedRecording.baselineLabel
      panThreshold.value = loadedReplay.settings.pan.threshold
      longPressDelay.value = loadedReplay.settings.longPress.delay
      frameIndex.value = 0
      hasLoadError.value = false
    } catch {
      hasLoadError.value = true
    }
  }

  return {
    recordingInput,
    baselineReplay,
    baselineLabel,
    hasLoadError,
    frameIndex,
    panThreshold,
    policy,
    longPressDelay,
    additionalThresholds,
    hasBaselineDetails,
    loadRecording,
  }
}
