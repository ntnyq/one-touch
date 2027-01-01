import { assert, expect, it } from 'vitest'
import { DEFAULT_ADDITIONAL_THRESHOLDS } from '../../examples/vanilla/inspect.ts'
import { useTraceInspector } from '../.vitepress/playground/composables/useTraceInspector.ts'
import {
  createBaselineReplay,
  getAdditionalThresholds,
} from '../.vitepress/playground/utils/recording.ts'

it('uses default thresholds and skips payload comparisons for older recordings', () => {
  const inspector = useTraceInspector()
  const { settings, recording, events } = createBaselineReplay()

  inspector.recordingInput.value = JSON.stringify({
    build: 'legacy',
    settings: {
      pan: settings.pan,
      longPress: settings.longPress,
    },
    recording,
    events,
  })
  inspector.loadBaselineRecording()

  expect(inspector.hasLoadError.value).toBe(false)
  expect(inspector.additionalThresholds.value).toStrictEqual(
    DEFAULT_ADDITIONAL_THRESHOLDS,
  )
  expect(inspector.firstDiffFrameIndex.value).toBe(-1)
  expect(inspector.changedFieldsByEvent.value).toStrictEqual([])
  expect(() =>
    getAdditionalThresholds({
      pinch: {
        threshold: '0',
      },
    }),
  ).toThrow('Invalid setting')
})

it('caches changed fields for the selected frame and updates them on navigation', () => {
  const inspector = useTraceInspector()
  const reference = createBaselineReplay()
  const index = reference.details.findIndex(row => row.length > 0)
  const detail = reference.details[index]?.[0]

  assert.isDefined(detail)
  detail['extra'] = 'baseline'
  inspector.recordingInput.value = JSON.stringify({
    ...reference,
    build: 'reference',
  })
  inspector.loadBaselineRecording()
  inspector.frameIndex.value = index

  expect(inspector.firstDiffFrameIndex.value).toBe(index)
  const changes = inspector.changedFieldsByEvent.value

  expect(changes[0]).toStrictEqual(new Set(['extra']))
  expect(inspector.changedFieldsByEvent.value).toBe(changes)

  inspector.frameIndex.value = (index + 1) % reference.details.length
  expect(inspector.changedFieldsByEvent.value).not.toBe(changes)
  expect(
    inspector.changedFieldsByEvent.value.every(fields => fields.size === 0),
  ).toBe(true)
})
