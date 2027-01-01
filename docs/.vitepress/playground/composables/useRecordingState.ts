import { ref, shallowRef } from 'vue'
import { createDefaultPolicy } from '../../../../examples/vanilla/inspectPreset.ts'
import { version } from '../../../../packages/one-touch/package.json'
import { DEFAULT_LONG_PRESS_DELAY } from '../constants/traceInspector'
import {
  createBaselineReplay,
  getAdditionalThresholds,
  parseRecordingInput,
} from '../utils/recording'

export function useRecordingState() {
  /**
   * Input accepts either recording JSON or an exported reference run.
   */
  const recordingInput = ref('')
  /**
   * Reference results remain fixed while thresholds change.
   */
  const baselineReplay = shallowRef(createBaselineReplay())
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
  const frameIndex = ref(0)
  /**
   * Pan threshold in pixels.
   */
  const panThreshold = ref(baselineReplay.value.settings.pan.threshold)
  const policy = ref(createDefaultPolicy())
  /**
   * Hold delay in milliseconds.
   */
  const longPressDelay = ref(DEFAULT_LONG_PRESS_DELAY)
  /**
   * Pinch ratio, rotation degrees and swipe speed in pixels per millisecond.
   */
  const additionalThresholds = ref(
    getAdditionalThresholds(baselineReplay.value.settings),
  )
  /**
   * Older references include event names and times only.
   */
  const hasBaselineDetails = ref(true)

  /**
   * Apply the imported baseline and its settings, preserving the current replay on invalid input.
   */
  function loadBaselineRecording() {
    try {
      const parsedRecording = parseRecordingInput(recordingInput.value, version)
      const loadedReplay = parsedRecording.baselineReplay

      hasBaselineDetails.value = parsedRecording.hasBaselineDetails
      baselineReplay.value = loadedReplay
      baselineLabel.value = parsedRecording.baselineLabel
      resetSettings()
      frameIndex.value = 0
      hasLoadError.value = false
    } catch {
      hasLoadError.value = true
    }
  }

  function resetSettings() {
    const loadedReplay = baselineReplay.value

    additionalThresholds.value = getAdditionalThresholds(loadedReplay.settings)
    policy.value = {
      ...loadedReplay.policy,
      disabled: [...loadedReplay.policy.disabled],
    }
    panThreshold.value = loadedReplay.settings.pan.threshold
    longPressDelay.value = loadedReplay.settings.longPress.delay
  }

  return {
    resetSettings,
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
    loadBaselineRecording,
  }
}
