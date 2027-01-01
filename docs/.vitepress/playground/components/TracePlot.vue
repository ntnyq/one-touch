<script setup lang="ts">
import { LucideMaximize, LucideMinimize } from '@lucide/vue'
import { useElementSize, useFullscreen } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import type { RecordingFrames } from '../types/inspector'
import { buildTracePlot, getPanMotion } from '../utils/plotTrace'
import PlaygroundButton from './PlaygroundButton.vue'

const {
  frames,
  index: frameIndex,
  descriptionId,
  baseline,
  current,
} = defineProps<{
  frames: RecordingFrames
  index: number
  descriptionId: string
  baseline: number
  current: number
}>()
const { t } = usePlaygroundI18n()
const description = computed(() => {
  const frame = frames[frameIndex]
  const active = frame?.points ?? []
  const activeIds = new Set(active.map(point => point.id))
  const lifted =
    frame?.type === 'end'
      ? frame.changedPoints.filter(point => !activeIds.has(point.id))
      : []

  return [
    t('activeContacts')(active.length),
    ...active.map(formatContact),
    ...lifted.map(point => `${t('lifted')} ${formatContact(point)}`),
  ].join(' · ')
})

function formatContact(point: RecordingFrames[number]['points'][number]) {
  return `#${point.id} X ${Number(point.x.toFixed(2))} px, Y ${Number(point.y.toFixed(2))} px`
}

const stage = useTemplateRef<HTMLElement>('plot')
const { toggle, isFullscreen } = useFullscreen(stage)
const viewport = useTemplateRef<HTMLElement>('viewport')
const { width, height } = useElementSize(viewport)
const plot = computed(() => buildTracePlot(frames, width.value, height.value))
const step = computed(() => plot.value.steps[frameIndex])
const marker = computed(
  () => step.value?.activePoints[0] ?? step.value?.liftedPoints[0],
)
const labelX = computed(() =>
  Math.min(width.value - 72, Math.max(72, marker.value?.x ?? width.value / 2)),
)
const labelY = computed(() => {
  const y = marker.value?.y ?? height.value / 2

  return y < 66 ? y + 50 : y - 50
})
const motion = computed(() => getPanMotion(frames, frameIndex))
</script>
<template>
  <div
    class="plot dotted"
    ref="plot"
  >
    <div class="plot-head">
      <strong>{{ t('paths') }}</strong>
      <template v-if="motion">
        <span class="baseline">{{ t('reference') }} {{ baseline }} px</span>
        <span class="current">{{ t('current') }} {{ current }} px</span>
      </template>
      <PlaygroundButton
        :icon="isFullscreen ? LucideMinimize : LucideMaximize"
        :aria-label="t('fullscreen')"
        @click="toggle()"
      />
    </div>
    <div
      ref="viewport"
      class="plot-viewport"
    >
      <svg
        width="100%"
        height="100%"
        role="img"
        :aria-describedby="descriptionId"
        :aria-label="t('paths')"
        fill="none"
      >
        <desc :id="descriptionId">{{ description }}</desc>
        <g
          v-if="motion && plot.origin"
          stroke-dasharray="5 4"
          stroke-width="1.5"
        >
          <circle
            v-for="(threshold, i) in [baseline, current]"
            :key="i"
            :cx="plot.origin.x"
            :cy="plot.origin.y"
            :r="threshold * plot.scale"
            :stroke="i ? 'currentColor' : 'var(--reference)'"
          />
        </g>
        <path
          :d="plot.path"
          stroke="#93a6c5"
          stroke-width="2.5"
          stroke-dasharray="7 7"
        />
        <path
          :d="plot.path.slice(0, step?.pathLength)"
          stroke="currentColor"
          stroke-width="4"
          stroke-linecap="round"
        />
        <g v-if="plot.markers.length <= 24">
          <circle
            v-for="(point, i) in plot.markers"
            :key="i"
            :cx="point.x"
            :cy="point.y"
            r="5"
            fill="var(--vp-c-bg)"
            :stroke="i < (step?.markerCount ?? 0) ? 'currentColor' : '#93a6c5'"
            stroke-width="1.5"
          />
        </g>
        <circle
          v-if="plot.origin"
          :cx="plot.origin.x"
          :cy="plot.origin.y"
          r="5"
          stroke="currentColor"
          stroke-width="1.5"
          fill="var(--vp-c-bg)"
        />
        <g
          v-for="point in step?.activePoints"
          :key="point.id"
          fill="currentColor"
          :transform="`translate(${point.x} ${point.y})`"
        >
          <circle
            r="32"
            opacity=".09"
          />
          <circle
            r="19"
            opacity=".16"
          />
          <circle
            r="9"
            stroke="white"
            stroke-width="1.5"
          />
          <text
            v-if="(step?.activePoints.length ?? 0) > 1"
            x="9"
            y="-8"
            font-size="13"
          >
            #{{ point.id }}
          </text>
        </g>
        <g :transform="`translate(${labelX} ${labelY})`">
          <rect
            x="-70"
            y="-16"
            width="140"
            height="32"
            rx="7"
            fill="#24365c"
          />
          <text
            fill="white"
            text-anchor="middle"
            y="5"
            font-size="13"
          >
            {{ t('frameNumber')(frameIndex + 1) }}　{{
              Math.round(frames[frameIndex]?.timeStamp ?? 0)
            }}
            ms
          </text>
        </g>
      </svg>
    </div>
    <div class="plot-foot">
      <template v-if="motion">
        {{ t('horizontal') }}　{{ Number(motion.x.toFixed(2)) }} px　
        {{ t('vertical') }}　{{ Number(motion.y.toFixed(2)) }} px
      </template>
      <template v-else>
        {{ t('activeContacts')(step?.activePoints.length ?? 0) }}
      </template>
      <span>{{ t('scaled') }}</span>
    </div>
  </div>
</template>
