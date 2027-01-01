<script setup lang="ts">
import {
  LucidePause,
  LucidePlay,
  LucideStepBack,
  LucideStepForward,
} from '@lucide/vue'
import { useRafFn } from '@vueuse/core'
import { computed, ref, useId } from 'vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import type { RecordingFrames } from '../types/inspector'
import PlaygroundButton from './PlaygroundButton.vue'

/**
 * Keep time labels legible on the sample timeline.
 */
const MAX_LABELS = 6
const { frames, descriptionId } = defineProps<{
  frames: RecordingFrames
  descriptionId: string
}>()
const frameIndex = defineModel<number>({
  required: true,
})
const { t } = usePlaygroundI18n()
const frameFocused = ref(false)
const rate = ref(1)
const id = useId()
const frameDescriptionId = computed(() => `${id}-${frameIndex.value}`)
const frameSummary = computed(() => {
  const frame = frames[frameIndex.value]

  return `${frameIndex.value + 1} / ${frames.length} · ${frame?.timeStamp} ms · ${frame?.type}`
})
let elapsed = 0
let lastTime = 0
const { pause, resume, isActive } = useRafFn(
  () => {
    const now = performance.now()

    elapsed += (now - lastTime) * rate.value
    lastTime = now
    let index = frameIndex.value

    while (
      index < frames.length - 1
      && (frames[index + 1]?.timeStamp ?? Infinity) <= elapsed
    ) {
      index++
    }

    frameIndex.value = index

    if (index === frames.length - 1) {
      pause()
    }
  },
  {
    immediate: false,
  },
)

function togglePlayback() {
  if (isActive.value) {
    pause()

    return
  }

  if (frameIndex.value === frames.length - 1) {
    frameIndex.value = 0
  }

  elapsed = frames[frameIndex.value]?.timeStamp ?? 0
  lastTime = performance.now()
  resume()
}

defineExpose({
  pause,
})
</script>
<template>
  <div class="timeline">
    <span
      hidden
      :id="frameDescriptionId"
    >
      {{ t('currentFrame') }} {{ frameSummary }}
    </span>
    <PlaygroundButton
      class="primary"
      :icon="isActive ? LucidePause : LucidePlay"
      :disabled="frames.length < 2"
      :aria-label="t(isActive ? 'pause' : 'play')"
      @click="togglePlayback"
    />
    <PlaygroundButton
      :icon="LucideStepBack"
      :aria-label="t('back')"
      :aria-describedby="frameDescriptionId"
      :disabled="!frameIndex"
      @click="
        pause();
        frameIndex--
      "
    />
    <PlaygroundButton
      :icon="LucideStepForward"
      :aria-label="t('nextFrame')"
      :aria-describedby="frameDescriptionId"
      :disabled="frameIndex === frames.length - 1"
      @click="
        pause();
        frameIndex++
      "
    />
    <strong
      role="status"
      :aria-label="t('frame')"
      :aria-live="frameFocused || isActive ? 'off' : 'polite'"
      aria-atomic="true"
    >
      {{ frameIndex + 1 }} / {{ frames.length }}
      <span class="sr-only">
        · {{ frames[frameIndex]?.timeStamp }} ms ·
        {{ frames[frameIndex]?.type }}
      </span>
    </strong>
    <div class="scrubber">
      <input
        type="range"
        min="0"
        :max="frames.length - 1"
        v-model.number="frameIndex"
        :style="{
          '--progress':
            (100 * frameIndex) / Math.max(1, frames.length - 1) + '%',
        }"
        @input="pause"
        @focus="frameFocused = true"
        @blur="frameFocused = false"
        :aria-describedby="descriptionId"
        :aria-valuetext="frameSummary"
        :aria-label="t('frame')"
      />
      <div
        v-if="frames.length <= MAX_LABELS"
        class="ticks"
        aria-hidden="true"
      >
        <span
          v-for="(frame, i) in frames"
          :key="i"
          :class="{ selected: i === frameIndex, elapsed: i <= frameIndex }"
        >
          {{ Math.round(frame.timeStamp) }} ms
        </span>
      </div>
    </div>
    <select
      v-model.number="rate"
      :aria-label="t('rate')"
    >
      <option
        v-for="speed in [0.25, 0.5, 1, 2]"
        :key="speed"
        :value="speed"
      >
        {{ speed }}×
      </option>
    </select>
  </div>
</template>
