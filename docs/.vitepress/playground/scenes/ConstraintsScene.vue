<script setup lang="ts">
import {
  composeConstraints,
  restrictBounds,
  restrictCircle,
  restrictCircumference,
  restrictLine,
  restrictPolygon,
  snapToAngles,
  snapToGrid,
} from 'one-touch/constraints'
import { createSession } from 'one-touch/core'
import { createPathDrag } from 'one-touch/interactions'
import { getDistance } from 'one-touch/math'
import { computed, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Select from '../ui/Select.vue'
import { ARTWORK, mapBoundedPoint } from '../utils/artwork'
import { getArrowDelta, isPlainKey } from '../utils/keyboard'

const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const center = {
  x: 480,
  y: 250,
}
const radius = 184
const vertices = [
  {
    x: 106,
    y: 310,
  },
  {
    x: 264,
    y: 104,
  },
  {
    x: 470,
    y: 204,
  },
  {
    x: 690,
    y: 70,
  },
  {
    x: 854,
    y: 332,
  },
  {
    x: 536,
    y: 430,
  },
]
const points = vertices.map(p => [p.x, p.y].join(',')).join(' ')
const rim = restrictCircumference(center, radius)
const polygon = restrictPolygon(vertices)
const grid = 40
const angles = Array.from(
  {
    length: 8,
  },
  (_, i) => i * 45,
)
const snap = snapToAngles(angles, 8)
const bound = restrictBounds(ARTWORK)
const line = restrictLine(-20, center)
const modes = [
  createPathDrag(vertices),
  line,
  restrictCircle(center, radius),
  rim,
  polygon,
  (point: typeof center) => {
    const angle =
      (Math.atan2(point.y - center.y, point.x - center.x) * 180) / Math.PI
    const radians = (snap(angle) * Math.PI) / 180

    return {
      x: center.x + Math.cos(radians) * radius,
      y: center.y + Math.sin(radians) * radius,
    }
  },
  composeConstraints(
    snapToGrid({
      x: grid,
      y: grid,
    }),
    polygon,
  ),
]
const mode = shallowRef(0)
const raw = shallowRef({
  x: 620,
  y: 305,
})
const result = computed(() => modes[mode.value]?.(raw.value) ?? raw.value)
let before = raw.value
const gesture = createSession({
  onInput(frame) {
    if (frame.isFirst) {
      before = raw.value
    }

    if (frame.type === 'cancel') {
      raw.value = before
    } else if (canvas.value && frame.points[0]) {
      raw.value = mapBoundedPoint(frame.points[0], canvas.value)
    }
  },
})

function move(event: KeyboardEvent) {
  if (!isPlainKey(event)) {
    return
  }

  if (event.key === 'Escape') {
    gesture.cancel()
  }

  const delta = getArrowDelta(event.key)

  if (!delta || gesture.getState()) {
    return
  }

  event.preventDefault()
  raw.value = bound({
    x: raw.value.x + delta.x,
    y: raw.value.y + delta.y,
  })
}
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-4">
      <div>
        {{ t('boundMode') }}
        <Select
          v-model="mode"
          :label="t('boundMode')"
          :options="t('boundKinds').map((label, value) => ({ label, value }))"
        />
      </div>
      <strong class="ml-auto">
        {{ t('boundGap') }} · {{ getDistance(raw, result).toFixed(1) }}
      </strong>
    </div>
    <GestureSurface
      class="artboard constraint-pad cursor-crosshair"
      :gesture="gesture"
      action="none"
      tabindex="0"
      role="group"
      :aria-label="t('constraints')"
      aria-describedby="scene-keys-help"
      @keydown="move"
    >
      <svg
        ref="canvas"
        viewBox="0 0 960 500"
        class="block w-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id="constraint-grid"
            :width="grid"
            :height="grid"
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx="0"
              cy="0"
              :r="mode === 6 ? 6 : 3"
              fill="var(--grid)"
            />
          </pattern>
        </defs>
        <rect
          width="960"
          height="500"
          fill="url(#constraint-grid)"
        />
        <g
          stroke="var(--reference)"
          stroke-width="6"
          stroke-linejoin="round"
          fill="none"
        >
          <polyline
            v-if="mode === 0"
            :points="points"
          />
          <path
            v-else-if="mode === 1"
            d="M-20 432L980 68"
          />
          <polygon
            v-else-if="mode === 4 || mode === 6"
            :points="points"
            fill="var(--reference)"
            fill-opacity=".1"
          />
          <circle
            v-else
            :cx="center.x"
            :cy="center.y"
            :r="radius"
            fill="var(--reference)"
            :fill-opacity="mode === 2 ? 0.12 : 0"
          />
          <g v-if="mode === 5">
            <path
              v-for="angle in angles"
              :key="angle"
              :transform="'rotate(' + angle + ' 480 250)'"
              d="M648 250h34"
            />
            <line
              x1="480"
              y1="250"
              :x2="result.x"
              :y2="result.y"
            />
          </g>
          <g v-if="[0, 4, 6].includes(mode)">
            <circle
              v-for="p in vertices"
              :key="p.x"
              :cx="p.x"
              :cy="p.y"
              r="10"
              fill="var(--canvas)"
            />
          </g>
        </g>
        <line
          :x1="raw.x"
          :y1="raw.y"
          :x2="result.x"
          :y2="result.y"
          stroke="var(--copper)"
          stroke-dasharray="9 7"
          stroke-width="4"
        />
        <circle
          :cx="result.x"
          :cy="result.y"
          r="32"
          fill="var(--accent)"
          opacity=".16"
        />
        <circle
          :cx="result.x"
          :cy="result.y"
          r="16"
          fill="var(--accent)"
        />
        <circle
          :cx="raw.x"
          :cy="raw.y"
          r="23"
          stroke-width="5"
          stroke="var(--copper)"
          fill="none"
        />
      </svg>
    </GestureSurface>
    <div
      class="scene-controls px-4 justify-between"
      role="status"
    >
      <span style="color: var(--copper)">
        ◎ {{ t('boundRaw') }}　{{ Math.round(raw.x) }}, {{ Math.round(raw.y) }}
      </span>
      <strong style="color: var(--accent)">
        ● {{ t('boundResult') }}　{{ Math.round(result.x) }},
        {{ Math.round(result.y) }}
      </strong>
    </div>
  </div>
</template>
