import {
  DEFAULT_ADDITIONAL_THRESHOLDS,
  replayRecording,
} from '../../../../examples/vanilla/inspect.ts'
import {
  modes,
  pluginNames,
} from '../../../../examples/vanilla/inspectPreset.ts'
import {
  DEFAULT_LONG_PRESS_DELAY,
  BASELINE_PAN_THRESHOLD,
  RECORDING_LIMIT,
  SAMPLE_RECORDING_JSON,
} from '../constants/traceInspector'
import type { ReplayResult } from '../types/inspector'

/**
 * Check for a JSON object before reading its fields.
 * @param value - Parsed JSON value.
 * @returns Whether the value is a non-array object.
 */
function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Bound the work required by replay and SVG layout.
 * @param recording - Raw recording from the import field.
 */
function validateRecordingLimits(recording: unknown) {
  if (
    !isJsonObject(recording)
    || !Array.isArray(recording['frames'])
    || !recording['frames'].length
    || recording['frames'].length > RECORDING_LIMIT
  ) {
    throw new RangeError('Invalid recording')
  }

  let pointSampleCount = 0

  for (const frame of recording['frames'] as unknown[]) {
    if (
      !isJsonObject(frame)
      || !Array.isArray(frame['points'])
      || !Array.isArray(frame['changedPoints'])
    ) {
      throw new RangeError('Invalid frame')
    }

    pointSampleCount += frame['points'].length + frame['changedPoints'].length

    if (pointSampleCount > RECORDING_LIMIT) {
      throw new RangeError('Invalid recording')
    }
  }
}

/**
 * Validate one list of timestamp and event name pairs per frame.
 * @param events - Reference dispatches from another build.
 * @param frameCount - Frame count after replay.
 * @returns Whether the dispatches match the recording structure.
 */
function isReplayEventList(
  events: unknown,
  frameCount: number,
): events is ReplayResult['events'] {
  return (
    Array.isArray(events)
    && events.length === frameCount
    && events.every(
      (frameEvents: unknown) =>
        Array.isArray(frameEvents)
        && frameEvents.every(
          (event: unknown) =>
            Array.isArray(event)
            && typeof event[0] === 'number'
            && typeof event[1] === 'string',
        ),
    )
  )
}

/**
 * Validate the alignment of payloads with recorded dispatches.
 * @param details - Optional snapshots from a reference build.
 * @param events - Validated reference dispatches.
 * @returns Whether each event has a matching payload.
 */
function hasMatchingEventDetails(
  details: unknown,
  events: ReplayResult['events'],
): details is ReplayResult['details'] {
  return (
    Array.isArray(details)
    && details.length === events.length
    && details.every(
      (frameDetails: unknown, frameIndex: number) =>
        Array.isArray(frameDetails)
        && frameDetails.length === events[frameIndex]?.length
        && frameDetails.every(isJsonObject),
    )
  )
}

/**
 * Read one numeric setting, using defaults for older reference formats.
 * @param recognizerSettings - Settings for one recognizer.
 * @param optionName - Numeric option to read.
 * @param fallback - Value used when an older recording omits the option.
 * @returns Numeric option for validation by replayRecording.
 */
function readNumericRecognizerOption(
  recognizerSettings: unknown,
  optionName: string,
  fallback = Number.NaN,
) {
  const value = isJsonObject(recognizerSettings)
    ? recognizerSettings[optionName]
    : undefined

  if (value === undefined || value === null) {
    return fallback
  }

  if (typeof value !== 'number') {
    throw new RangeError('Invalid setting')
  }

  return value
}

/**
 * Replay a raw recording or the sample with the reference timing and pan limits.
 * @param source - Serialized recording, defaulting to the sample.
 * @returns Reference replay with the default thresholds.
 */
export function createBaselineReplay(source = SAMPLE_RECORDING_JSON) {
  return replayRecording(
    source,
    BASELINE_PAN_THRESHOLD,
    DEFAULT_LONG_PRESS_DELAY,
  )
}

/**
 * Use preset defaults for thresholds absent from older recording exports.
 * @param settings - Recognizer settings from a replay.
 * @returns Pinch, rotation and swipe thresholds.
 */
export function getAdditionalThresholds(settings: Record<string, unknown>) {
  const defaults = DEFAULT_ADDITIONAL_THRESHOLDS

  return {
    pinch: readNumericRecognizerOption(
      settings['pinch'],
      'threshold',
      defaults.pinch,
    ),
    rotate: readNumericRecognizerOption(
      settings['rotate'],
      'threshold',
      defaults.rotate,
    ),
    swipe: readNumericRecognizerOption(
      settings['swipe'],
      'velocity',
      defaults.swipe,
    ),
  }
}

/**
 * Check the recognizer name against the inspector preset.
 * @param name - Imported recognizer name.
 * @returns Whether the inspector supports this recognizer.
 */
function isSupportedPluginName(name: unknown) {
  return pluginNames.some(pluginName => pluginName === name)
}

/**
 * Narrow the imported policy before replay checks its composition constraints.
 * @param value - Unvalidated policy from the reference.
 * @returns Whether the policy contains supported recognizers and controls.
 */
function isReplayPolicy(value: unknown): value is ReplayResult['policy'] {
  if (!isJsonObject(value)) {
    return false
  }

  const { mode, first, second, disabled, axis, distance } = value

  return (
    modes.some(supportedMode => supportedMode === mode)
    && isSupportedPluginName(first)
    && isSupportedPluginName(second)
    && Array.isArray(disabled)
    && disabled.every(isSupportedPluginName)
    && (axis === 'x' || axis === 'y')
    && typeof distance === 'number'
  )
}

/**
 * Rebuild a reference using its original recognizer options.
 * @param exportedReplay - Parsed export with a nested recording.
 * @returns Replay with validated historical events and payloads.
 */
function restoreBaselineReplay(exportedReplay: Record<string, unknown>) {
  const { settings, build, events, details, recording, policy } = exportedReplay

  validateRecordingLimits(recording)

  if (typeof build !== 'string' || !isJsonObject(settings)) {
    throw new RangeError('Invalid reference')
  }

  if (policy !== undefined && !isReplayPolicy(policy)) {
    throw new RangeError('Invalid policy')
  }

  const baselineReplay = replayRecording(
    JSON.stringify(recording),
    readNumericRecognizerOption(settings['pan'], 'threshold'),
    readNumericRecognizerOption(settings['longPress'], 'delay'),
    {
      ...getAdditionalThresholds(settings),
      policy,
    },
  )

  if (!isReplayEventList(events, baselineReplay.events.length)) {
    throw new RangeError('Invalid events')
  }

  baselineReplay.events = events

  if (details !== undefined) {
    if (!hasMatchingEventDetails(details, events)) {
      throw new RangeError('Invalid payloads')
    }

    baselineReplay.details = details
  }

  return {
    baselineReplay,
    hasBaselineDetails: details !== undefined,
    baselineLabel: build,
  }
}

/**
 * Replay a raw recording or restore a reference from another build.
 * @param recordingInput - Recording JSON, or an empty string for the sample.
 * @param buildVersion - Build label for locally replayed recordings.
 * @returns Baseline, display label and availability of event payloads.
 */
export function parseRecordingInput(
  recordingInput: string,
  buildVersion: string,
) {
  const inputJson = recordingInput || SAMPLE_RECORDING_JSON
  const parsedInput: unknown = JSON.parse(inputJson)

  if (isJsonObject(parsedInput) && 'recording' in parsedInput) {
    return restoreBaselineReplay(parsedInput)
  }

  validateRecordingLimits(parsedInput)

  return {
    baselineReplay: createBaselineReplay(inputJson),
    hasBaselineDetails: true,
    baselineLabel: buildVersion,
  }
}
