<script setup lang="ts">
import { version as currentVersion } from '../../../../packages/one-touch/package.json'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { useReplayDownload } from '../composables/useReplayDownload'
import { useTraceInspector } from '../composables/useTraceInspector'
import { RECOGNIZER_CONTROLS } from '../constants/traceInspector'
import PlaygroundButton from './PlaygroundButton.vue'
import RecognizerPolicyEditor from './RecognizerPolicyEditor.vue'
import TracePlot from './TracePlot.vue'

const { t } = usePlaygroundI18n()
const {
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
  currentReplay,
  getChangedKeys,
  frames,
  firstDiffFrameIndex,
} = useTraceInspector()
const downloadReplay = useReplayDownload(currentReplay)
</script>

<template>
  <section
    class="inspect border-t border-t-solid border-[var(--vp-c-divider)] mt-9 pt-7"
  >
    <h2 class="flex items-center gap-2 text-2xl font-semibold">
      <span
        aria-hidden="true"
        class="i-lucide-activity shrink-0"
      />
      {{ t('inspector') }}
    </h2>
    <p class="my-2 text-sm text-[var(--vp-c-text-2)]">
      {{ t('instructions') }}
    </p>
    <div class="flex flex-wrap items-center gap-3.5 mt-3">
      <input
        class="max-w-full flex-1 min-w-140px border border-solid border-[var(--vp-c-divider)] p-2 rounded-lg"
        v-model="recordingInput"
        type="text"
        :placeholder="t('recording')"
        :aria-label="t('recording')"
      />
      <PlaygroundButton
        icon="i-lucide-upload"
        @click="loadRecording"
      >
        {{ t('load') }}
      </PlaygroundButton>
      <PlaygroundButton
        icon="i-lucide-download"
        @click="downloadReplay(false)"
      >
        {{ t('exportJson') }}
      </PlaygroundButton>
      <PlaygroundButton
        icon="i-lucide-file-code-2"
        @click="downloadReplay(true)"
      >
        {{ t('saveTest') }}
      </PlaygroundButton>
    </div>
    <p
      class="my-2 text-sm text-[var(--vp-c-text-2)]"
      v-if="hasLoadError"
      role="alert"
    >
      {{ t('invalid') }}
    </p>
    <TracePlot
      :frames="frames"
      :index="frameIndex"
    />
    <div class="flex flex-wrap items-center gap-3.5 mt-3">
      <PlaygroundButton
        icon="i-lucide-step-back"
        :disabled="!frameIndex"
        @click="frameIndex--"
      >
        {{ t('back') }}
      </PlaygroundButton>
      <input
        class="max-w-full accent-[var(--vp-c-brand-1)] flex-1 min-w-140px"
        v-model.number="frameIndex"
        type="range"
        min="0"
        :max="frames.length - 1"
        :aria-label="t('frame')"
      />
      <PlaygroundButton
        icon="i-lucide-step-forward"
        :disabled="frameIndex === frames.length - 1"
        @click="frameIndex++"
      >
        {{ t('nextFrame') }}
      </PlaygroundButton>
      <code class="text-13px">
        {{ frameIndex + 1 }} / {{ frames.length }} ·
        {{ frames[frameIndex]?.timeStamp }} ms · {{ frames[frameIndex]?.type }}
      </code>
    </div>
    <div class="flex flex-wrap items-center gap-3.5 mt-3">
      <label>
        pan.threshold
        <input
          class="max-w-full align-middle accent-[var(--vp-c-brand-1)]"
          v-model.number="panThreshold"
          type="range"
          min="0"
          :max="Math.max(100, baselineReplay.settings.pan.threshold)"
        />
        {{ panThreshold }} px
      </label>
      <label>
        longPress.delay
        <input
          class="max-w-full align-middle accent-[var(--vp-c-brand-1)]"
          v-model.number="longPressDelay"
          type="range"
          min="0"
          :max="Math.max(1500, baselineReplay.settings.longPress.delay)"
        />
        {{ longPressDelay }} ms
      </label>
      <label
        v-for="control in RECOGNIZER_CONTROLS"
        :key="control.key"
      >
        {{ control.key }}.{{
          control.key === 'swipe' ? 'velocity' : 'threshold'
        }}
        <input
          class="max-w-full align-middle accent-[var(--vp-c-brand-1)]"
          type="range"
          v-model.number="additionalThresholds[control.key]"
          min="0"
          :max="Math.max(control.max, additionalThresholds[control.key])"
          :step="control.step"
        />
        {{ additionalThresholds[control.key] }} {{ control.unit }}
      </label>
    </div>
    <RecognizerPolicyEditor v-model="policy" />
    <PlaygroundButton
      :disabled="firstDiffFrameIndex < 0"
      @click="frameIndex = firstDiffFrameIndex"
    >
      {{
        firstDiffFrameIndex < 0
          ? t('identical')
          : t('difference')(firstDiffFrameIndex + 1)
      }}
    </PlaygroundButton>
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
      >
        <strong>
          {{ t(replayIndex ? 'current' : 'reference') }} ·
          {{ replayIndex ? currentVersion : baselineLabel }}
        </strong>
        <p class="my-2 text-sm text-[var(--vp-c-text-2)]">
          {{ replay.settings.pan.threshold }} px ·
          {{ replay.settings.longPress.delay }} ms
        </p>
        <p class="my-2 text-sm text-[var(--vp-c-text-2)]">
          {{ replay.policy.mode }} ({{ replay.policy.first }},
          {{ replay.policy.second }}) · {{ t('disabled') }}
          {{ replay.policy.disabled.join(', ') || '—' }} · travel
          {{ replay.policy.axis }} {{ replay.policy.distance }} px
        </p>
        <code
          class="block text-13px"
          v-for="(event, eventIndex) in replay.events[frameIndex]"
          :key="eventIndex"
        >
          {{ event[0] }} ms · {{ event[1] }}
          <template v-if="replayIndex || hasBaselineDetails">
            <span
              class="block whitespace-normal [overflow-wrap:anywhere]"
              v-for="(detailValue, detailKey) in replay.details[frameIndex]?.[
                eventIndex
              ]"
              :key="detailKey"
              :class="{
                'changed bg-[var(--vp-c-warning-soft)] font-bold':
                  hasBaselineDetails
                  && getChangedKeys(frameIndex, eventIndex).includes(
                    String(detailKey),
                  ),
              }"
            >
              {{ detailKey }} {{ JSON.stringify(detailValue) }}
            </span>
          </template>
        </code>
        <span v-if="!replay.events[frameIndex]?.length">—</span>
      </article>
    </div>
  </section>
</template>
