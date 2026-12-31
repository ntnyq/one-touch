<script setup lang="ts">
import { computed } from 'vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import type { RecordingFrames } from '../types/inspector'
import { buildTracePlot } from '../utils/plotTrace'

const { frames, index: frameIndex } = defineProps<{
  frames: RecordingFrames
  index: number
}>()
const { t } = usePlaygroundI18n()
const tracePlot = computed(() => buildTracePlot(frames, frameIndex))
</script>
<template>
  <svg
    class="w-full max-h-260px mt-4 rounded-xl bg-[var(--vp-c-bg-soft)] text-[var(--vp-c-brand-1)]"
    viewBox="0 0 480 200"
    role="img"
    :aria-label="t('paths')"
  >
    <polyline
      v-for="(segment, segmentIndex) in tracePlot.segments"
      :key="segmentIndex"
      :points="segment"
      stroke="currentColor"
      stroke-width="3"
    />
    <g
      v-for="point in tracePlot.activePoints"
      :key="point.id"
      fill="currentColor"
    >
      <circle
        :cx="point.x"
        :cy="point.y"
        r="6"
      />
      <text
        :x="point.x + 9"
        :y="point.y - 8"
      >
        #{{ point.id }}
      </text>
    </g>
  </svg>
</template>
