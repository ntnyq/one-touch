<script setup lang="ts">
import { LucidePause, LucidePlay } from '@lucide/vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import type { usePlayback } from '../composables/usePlayback'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'

const { playback, duration } = defineProps<{
  playback: ReturnType<typeof usePlayback>
  duration: number
}>()
const { elapsed, isActive, play, pause, seek } = playback
const { t } = usePlaygroundI18n()
</script>

<template>
  <div class="timeline playback">
    <PlaygroundButton
      class="play-button"
      :icon="isActive ? LucidePause : LucidePlay"
      :aria-label="t(isActive ? 'pause' : 'play')"
      :disabled="!duration"
      @click="isActive ? pause() : play()"
    />
    <div class="scrubber">
      <input
        type="range"
        min="0"
        :max="duration"
        :value="elapsed"
        :disabled="!duration"
        :aria-label="t('elapsed')"
        :aria-valuetext="Math.round(elapsed) + ' ms'"
        :style="{
          '--progress': (duration ? (elapsed / duration) * 100 : 0) + '%',
        }"
        @input="seek(($event.target as HTMLInputElement).valueAsNumber)"
      />
    </div>
    <span>
      {{ (elapsed / 1000).toFixed(1) }} / {{ (duration / 1000).toFixed(1) }} s
    </span>
    <slot />
  </div>
</template>

<style scoped>
.timeline.playback {
  flex-wrap: nowrap;
}
.playback .scrubber {
  order: initial;
  flex: 1;
  min-width: 0;
  margin: 0;
}
</style>
