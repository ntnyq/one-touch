<script setup lang="ts">
import {
  LucideBookOpen,
  LucideBraces,
  LucideCircleDot,
  LucideCodeXml,
  LucideDownload,
  LucideFileUp,
  LucideGitCompare,
  LucideRotateCcw,
  LucideSlidersHorizontal,
} from '@lucide/vue'
import type { Recording } from 'one-touch/devtools'
import { computed, ref, useId, useTemplateRef, nextTick, watch } from 'vue'
import { replayRecording } from '../../../../examples/vanilla/inspect.ts'
import { version as currentVersion } from '../../../../packages/one-touch/package.json'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { useReplayDownload } from '../composables/useReplayDownload'
import { useTraceInspector } from '../composables/useTraceInspector'
import type { PLAYGROUND_TABS } from '../constants/playgroundScenes'
import { RECOGNIZER_CONTROLS } from '../constants/traceInspector'
import { getPanMotion } from '../utils/plotTrace'
import { formatPolicySummary } from '../utils/policy'
import LiveInspector from './LiveInspector.vue'
import PlaygroundButton from './PlaygroundButton.vue'
import RecognizerPolicyEditor from './RecognizerPolicyEditor.vue'
import RecordingSurface from './RecordingSurface.vue'
import ReplayTimeline from './ReplayTimeline.vue'
import ThresholdControl from './ThresholdControl.vue'
import TracePlot from './TracePlot.vue'

/**
 * Comparison distance in CSS pixels for the built-in drag example.
 */
const SAMPLE_PAN_THRESHOLD = 20
const { mode } = defineProps<{
  mode: (typeof PLAYGROUND_TABS)[number]['key']
}>()
const { t } = usePlaygroundI18n()
const {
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
  currentReplay,
  changedFieldsByEvent,
  frames,
  firstDiffFrameIndex,
} = useTraceInspector()
const downloadReplay = useReplayDownload(currentReplay)
const recordingId = useId()
const errorId = useId()
const instructionsId = useId()
const plotDescriptionId = useId()
const importCount = ref(0)
const source = ref<'sampleName' | 'captured' | 'imported'>()
const importing = ref(false)
const showData = ref(false)
const input = useTemplateRef<HTMLInputElement>('input')
const timeline = useTemplateRef<InstanceType<typeof ReplayTimeline>>('timeline')
const comparison = useTemplateRef<HTMLElement>('comparison')
const ready = computed(() => mode === 'replay' && !!source.value)
const runs = computed(() => [baselineReplay.value, currentReplay.value])
const duration = computed(() => Math.round(frames.value.at(-1)?.timeStamp ?? 0))
const referenceThreshold = computed(
  () => baselineReplay.value.settings.pan.threshold,
)
const motion = computed(() => getPanMotion(frames.value, frameIndex.value))
/**
 * Both replay runs compare thresholds on the same movement frame.
 */
const isMove = computed(() => frames.value[frameIndex.value]?.type === 'move')
const rows = computed(() =>
  runs.value.map(run => {
    const events =
      run.events[frameIndex.value]?.map(event => String(event[1])) ?? []
    const threshold = run.settings.pan.threshold
    let state = t('idle')
    const belowThreshold = motion.value && motion.value.distance < threshold

    if (run.policy.disabled.includes('pan')) {
      state = t('disabled')
    } else if (events.includes('panStart')) {
      state = t('started')
    } else if (events.includes('panEnd')) {
      state = t('ended')
    } else if (events.includes('pan')) {
      state = t('moving')
    } else if (belowThreshold && isMove.value) {
      state = t('pending')
    }

    return {
      events,
      state,
      threshold,
    }
  }),
)
const fullData = computed(() =>
  JSON.stringify(
    {
      reference: baselineReplay.value,
      current: currentReplay.value,
    },
    null,
    2,
  ),
)
const explanation = computed(() => {
  const distance = motion.value?.distance
  const low = Math.min(referenceThreshold.value, panThreshold.value)
  const high = Math.max(referenceThreshold.value, panThreshold.value)

  if (
    distance !== undefined
    && distance >= low
    && distance < high
    && rows.value.some(row => row.events.includes('panStart'))
    && rows.value.some(row => row.state === t('pending'))
  ) {
    return t('distanceHint')(Number(distance.toFixed(2)), low, high)
  }

  return ''
})

watch(
  () => mode,
  () => {
    importing.value = false
    hasLoadError.value = false
  },
)

async function toggleImport() {
  importing.value = !importing.value

  if (importing.value) {
    await nextTick()
    input.value?.focus()
  }
}

function showComparison(kind: NonNullable<typeof source.value>) {
  source.value = kind
  importCount.value++
  frameIndex.value = Math.max(0, firstDiffFrameIndex.value)
  importing.value = false
  nextTick(() => comparison.value?.focus())
}

function loadRecording() {
  loadBaselineRecording()

  if (!hasLoadError.value) {
    showComparison('imported')
  }
}

function loadSample() {
  recordingInput.value = ''
  loadBaselineRecording()
  panThreshold.value = SAMPLE_PAN_THRESHOLD
  showComparison('sampleName')
}

function captureRecording(recording: Recording) {
  baselineReplay.value = replayRecording(
    recording,
    panThreshold.value,
    longPressDelay.value,
    {
      ...additionalThresholds.value,
      policy: {
        ...policy.value,
        disabled: [...policy.value.disabled],
      },
    },
  )
  baselineLabel.value = currentVersion
  hasBaselineDetails.value = true
  hasLoadError.value = false
  showComparison('captured')
}

async function importFile(event: Event) {
  const field = event.target as HTMLInputElement
  const file = field.files?.[0]

  if (!file) {
    return
  }

  try {
    const json = await file.text()

    if (!field.isConnected) {
      return
    }

    if (!json.trim()) {
      hasLoadError.value = true

      return
    }

    recordingInput.value = json
    loadRecording()
  } catch {
    hasLoadError.value = true
  } finally {
    field.value = ''
  }
}
</script>
<template>
  <section
    v-if="mode === 'live' || mode === 'replay'"
    class="inspect workspace"
    :aria-label="t('inspector')"
  >
    <div class="work-area">
      <LiveInspector
        v-if="mode === 'live'"
        :settings="currentReplay.settings"
        :policy="policy"
      />
      <template v-else>
        <header class="lab-heading">
          <div>
            <h1>{{ t('replay') }}</h1>
            <p v-if="source">
              {{ t(source) }}　/　{{ t('frameCount')(frames.length) }}　/　{{
                duration
              }}
              ms
            </p>
            <p v-else>{{ t('replayHint') }}</p>
          </div>
          <div
            v-if="ready"
            class="actions"
          >
            <PlaygroundButton
              class="action"
              :icon="LucideCircleDot"
              @click="
                source = undefined;
                importing = false;
                hasLoadError = false
              "
            >
              {{ t('again') }}
            </PlaygroundButton>
            <PlaygroundButton
              class="action"
              :icon="LucideDownload"
              @click="downloadReplay(false)"
            >
              {{ t('exportJson') }}
            </PlaygroundButton>
            <PlaygroundButton
              class="action primary"
              :icon="LucideCodeXml"
              @click="downloadReplay(true)"
            >
              {{ t('saveTest') }}
            </PlaygroundButton>
          </div>
        </header>
        <div
          v-if="importing"
          class="import-form"
        >
          <label :for="recordingId">{{ t('recording') }}</label>
          <input
            :id="recordingId"
            ref="input"
            v-model="recordingInput"
            type="text"
            :aria-invalid="hasLoadError"
            :aria-describedby="
              hasLoadError ? `${errorId} ${instructionsId}` : instructionsId
            "
            @keydown.enter.exact="!$event.isComposing && loadRecording()"
          />
          <PlaygroundButton
            class="action primary"
            @click="loadRecording"
          >
            {{ t('load') }}
          </PlaygroundButton>
          <label class="file-picker">
            {{ t('file') }}
            <input
              type="file"
              accept=".json,application/json"
              @change="importFile"
            />
          </label>
          <p :id="instructionsId">{{ t('instructions') }}</p>
        </div>
        <p
          v-if="hasLoadError"
          :id="errorId"
          role="alert"
        >
          {{ t('invalid') }}
        </p>
        <span
          role="status"
          class="sr-only"
          aria-atomic="true"
          :aria-label="t('loadResult')"
        >
          <span
            v-if="importCount && !hasLoadError"
            :key="importCount"
          >
            {{ t('loaded')(frames.length) }}
          </span>
        </span>
        <RecordingSurface
          v-if="!ready"
          @record="captureRecording"
          @sample="loadSample"
          @import-json="toggleImport"
          @overflow="hasLoadError = true"
        />
        <template v-else>
          <div
            class="replay-stage"
            ref="comparison"
            tabindex="-1"
          >
            <TracePlot
              :description-id="plotDescriptionId"
              :frames="frames"
              :index="frameIndex"
              :baseline="referenceThreshold"
              :current="panThreshold"
            />
            <ReplayTimeline
              ref="timeline"
              :key="importCount"
              v-model="frameIndex"
              :frames="frames"
              :description-id="plotDescriptionId"
            />
          </div>
          <div class="compare-head">
            <h2>{{ t('compare') }}</h2>
            <span>{{ t('frameNumber')(frameIndex + 1) }}</span>
            <PlaygroundButton
              :icon="LucideBraces"
              :aria-expanded="showData"
              @click="showData = !showData"
            >
              {{ t('data') }}
            </PlaygroundButton>
          </div>
          <div
            class="difference"
            :class="{ different: firstDiffFrameIndex >= 0 }"
          >
            <button
              type="button"
              :disabled="firstDiffFrameIndex < 0"
              @click="
                timeline?.pause();
                frameIndex = firstDiffFrameIndex
              "
            >
              <LucideGitCompare :size="17" />
              {{
                firstDiffFrameIndex < 0
                  ? t('identical')
                  : t('difference')(firstDiffFrameIndex + 1)
              }}
            </button>
            {{ explanation }}
          </div>
          <table class="comparison">
            <thead>
              <tr>
                <th>{{ t('metric') }}</th>
                <th class="baseline">{{ t('reference') }}</th>
                <th class="current">{{ t('current') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="motion">
                <th>{{ t('panDistance') }}</th>
                <td
                  v-for="(row, i) in rows"
                  :key="i"
                >
                  {{ row.threshold }} px
                </td>
              </tr>
              <tr v-if="motion">
                <th>{{ t('panState') }}</th>
                <td
                  v-for="(row, i) in rows"
                  :key="i"
                  :class="{
                    baseline: row.events.includes('panStart'),
                    pending: row.state === t('pending'),
                  }"
                >
                  {{ row.state }}
                </td>
              </tr>
              <tr>
                <th>{{ t('events') }}</th>
                <td
                  v-for="(row, i) in rows"
                  :key="i"
                >
                  {{ row.events.join(', ') || t('none') }}
                </td>
              </tr>
            </tbody>
          </table>
          <div v-if="showData">
            <p
              class="my-2 text-sm text-[var(--vp-c-text-2)]"
              v-if="!hasBaselineDetails"
            >
              {{ t('legacy') }}
            </p>
            <div class="results flex flex-wrap gap-3.5 mt-3">
              <article
                class="flex-[1_1_210px] rounded-xl p-4 bg-[var(--vp-c-bg-soft)] [overflow-wrap:anywhere]"
                v-for="(replay, replayIndex) in [baselineReplay, currentReplay]"
                :key="replayIndex"
                :aria-labelledby="`replay-${replayIndex}`"
              >
                <h3
                  :id="`replay-${replayIndex}`"
                  class="font-bold"
                >
                  {{ t(replayIndex ? 'current' : 'reference') }} ·
                  {{ replayIndex ? currentVersion : baselineLabel }}
                </h3>
                <p class="my-2 text-sm text-[var(--vp-c-text-2)]">
                  {{ replay.settings.pan.threshold }} px ·
                  {{ replay.settings.longPress.delay }} ms
                </p>
                <p class="my-2 text-sm text-[var(--vp-c-text-2)]">
                  {{ formatPolicySummary(replay.policy) }} · {{ t('disabled') }}
                  {{ replay.policy.disabled.join(', ') || '—' }} · travel
                  {{ replay.policy.axis }} {{ replay.policy.distance }} px
                </p>
                <code
                  class="block text-[13px]"
                  v-for="(event, eventIndex) in replay.events[frameIndex]"
                  :key="eventIndex"
                >
                  {{ event[0] }} ms · {{ event[1] }}
                  <template v-if="replayIndex || hasBaselineDetails">
                    <span
                      class="block whitespace-normal [overflow-wrap:anywhere]"
                      v-for="(detailValue, detailKey) in replay.details[
                        frameIndex
                      ]?.[eventIndex]"
                      :key="detailKey"
                      :class="{
                        'changed bg-[var(--vp-c-warning-soft)] font-bold':
                          changedFieldsByEvent[eventIndex]?.has(
                            String(detailKey),
                          ),
                      }"
                    >
                      <span
                        class="sr-only"
                        v-if="
                          changedFieldsByEvent[eventIndex]?.has(
                            String(detailKey),
                          )
                        "
                      >
                        {{ t('changed') }}
                      </span>
                      {{ detailKey }} {{ JSON.stringify(detailValue) }}
                    </span>
                  </template>
                </code>
                <template v-if="replayIndex">
                  <div
                    class="mt-2 text-sm"
                    v-for="failure in currentReplay.failures[frameIndex]"
                    :key="`${failure.plugin}${failure.timeStamp}${failure.reason}`"
                  >
                    {{ failure.plugin }} ·
                    {{ t('failureReason')(failure.reason) }}
                  </div>
                </template>
                <span v-if="!replay.events[frameIndex]?.length">
                  <span aria-hidden="true">—</span>
                  <span class="sr-only">{{ t('noEvents') }}</span>
                </span>
              </article>
            </div>
            <pre>{{ fullData }}</pre>
          </div>
        </template>
      </template>
    </div>
    <aside
      class="lab-panel"
      v-if="mode === 'live' || ready"
    >
      <h2>
        <LucideSlidersHorizontal :size="17" />
        {{ t('parameters') }}
        <PlaygroundButton
          :icon="LucideRotateCcw"
          @click="resetSettings"
        >
          {{ t('reset') }}
        </PlaygroundButton>
      </h2>
      <details open>
        <summary>{{ t('thresholds') }}</summary>
        <ThresholdControl
          v-model="panThreshold"
          :label="t('panDistance')"
          option="pan.threshold"
          unit="px"
          :max="Math.max(100, referenceThreshold)"
        />
        <ThresholdControl
          v-model="longPressDelay"
          :label="t('holdDelay')"
          option="longPress.delay"
          unit="ms"
          :max="Math.max(1500, baselineReplay.settings.longPress.delay)"
        />
        <ThresholdControl
          v-for="control in RECOGNIZER_CONTROLS"
          :key="control.key"
          :label="t(control.label)"
          :option="`${control.key}.${control.key === 'swipe' ? 'velocity' : 'threshold'}`"
          :unit="control.unit"
          :step="control.step"
          :max="control.max"
          v-model="additionalThresholds[control.key]"
        />
        <div
          class="adjust"
          v-if="ready && motion"
        >
          <strong>{{ t('adjust') }}</strong>
          <br />
          {{
            panThreshold === referenceThreshold
              ? t('adjustStepTip')
              : t('tryPan')(referenceThreshold)
          }}
        </div>
      </details>
      <RecognizerPolicyEditor v-model="policy" />
      <PlaygroundButton
        v-if="ready"
        :icon="LucideFileUp"
        @click="toggleImport"
      >
        {{ t('importJson') }}
      </PlaygroundButton>
    </aside>
    <aside
      class="lab-panel"
      v-else
    >
      <h2>
        <LucideBookOpen :size="17" />
        {{ t('guide') }}
      </h2>
      <div
        class="guide-step"
        v-for="(step, i) in ['recordStep', 'diffStep', 'adjustStep'] as const"
        :key="step"
      >
        <span>{{ i + 1 }}</span>
        <div>
          <strong>{{ t(step) }}</strong>
          <p>{{ t(`${step}Tip`) }}</p>
        </div>
      </div>
      <details>
        <summary>{{ t('format') }}</summary>
        <p>{{ t('formatHint') }}</p>
      </details>
    </aside>
  </section>
</template>
