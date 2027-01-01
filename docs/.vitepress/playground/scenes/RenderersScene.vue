<script setup lang="ts">
import { LucideMinus, LucidePlus, LucideRotateCw } from '@lucide/vue'
import { transformPoint } from 'one-touch/math'
import type { Matrix } from 'one-touch/math'
import { createCanvasPreset } from 'one-touch/presets'
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { feedSample } from '../utils/feedSample'

const SIZE = 400
const MID = SIZE / 2
const BLADE = 'M200 200 64 64H200L243 112Z'
const FOLD = 'M200 200V64L243 112Z'
const COLORS = ['#367ad9', '#13a78b', '#eda430', '#e86454']
const { t } = usePlaygroundI18n()
const vector = useTemplateRef<SVGSVGElement>('vector')
const bitmap = useTemplateRef<HTMLCanvasElement>('bitmap')
const matrix = shallowRef<Matrix>([1, 0, 0, 1, 0, 0])
const center = computed(() =>
  transformPoint(matrix.value, {
    x: MID,
    y: MID,
  }),
)
const active = shallowRef(false)
let origin: DOMRect | undefined
const gesture = createCanvasPreset(
  next => {
    matrix.value = next
  },
  {
    mapPoint(point) {
      if (!vector.value || !bitmap.value) {
        return point
      }

      origin ??= (
        point.x < bitmap.value.getBoundingClientRect().left
          ? vector.value
          : bitmap.value
      ).getBoundingClientRect()

      return {
        x: ((point.x - origin.left) * SIZE) / origin.width,
        y: ((point.y - origin.top) * SIZE) / origin.height,
      }
    },
    onInput(frame) {
      active.value = !frame.isLast

      if (frame.isLast) {
        origin = undefined
      }
    },
  },
)

function transform(angle: number, scale: number) {
  const bounds = vector.value?.getBoundingClientRect()

  if (!bounds) {
    return
  }

  const { left, width, top, height } = bounds

  function pair(rotation: number, radius: number) {
    return [-1, 1].map(side => ({
      x: left + width * (0.5 + side * radius * Math.cos(rotation)),
      y: top + height * (0.5 + side * radius * Math.sin(rotation)),
    }))
  }

  feedSample(gesture, [pair(0, 0.2), pair(angle, 0.2 * scale)], 160)
}

onMounted(() => {
  const ctx = bitmap.value?.getContext('2d')

  if (!ctx) {
    return
  }

  const paint = ctx.fill.bind(ctx)
  const blade = new Path2D(BLADE)
  const fold = new Path2D(FOLD)

  watch(
    matrix,
    next => {
      ctx.setTransform(2, 0, 0, 2, 0, 0)
      ctx.clearRect(0, 0, SIZE, SIZE)
      ctx.transform(...next)

      for (const color of COLORS) {
        ctx.fillStyle = color
        paint(blade)
        ctx.fillStyle = 'rgba(0,0,0,.2)'
        paint(fold)
        ctx.translate(MID, MID)
        ctx.rotate(Math.PI / 2)
        ctx.translate(-MID, -MID)
      }

      ctx.beginPath()
      ctx.arc(MID, MID, 14, 0, 2 * Math.PI)
      ctx.fillStyle = 'white'
      ctx.fill()
    },
    {
      immediate: true,
    },
  )
})
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :icon="LucideRotateCw"
        :disabled="active"
        @click="transform(Math.PI / 6, 1)"
      >
        {{ t('rotateRight') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :icon="LucideMinus"
        :aria-label="t('zoomOut')"
        :disabled="active"
        @click="transform(0, 0.8)"
      />
      <PlaygroundButton
        class="action"
        :icon="LucidePlus"
        :aria-label="t('zoomIn')"
        :disabled="active"
        @click="transform(0, 1.25)"
      />
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      keyboard
      tabindex="0"
      class="panels select-none"
      role="group"
      :aria-label="t('renderers')"
      aria-describedby="scene-keys-help"
    >
      <div>
        SVG
        <svg
          ref="vector"
          viewBox="0 0 400 400"
          aria-hidden="true"
        >
          <g :transform="'matrix(' + matrix.join(' ') + ')'">
            <g
              v-for="(color, i) in COLORS"
              :key="color"
              :transform="'rotate(' + 90 * i + ' 200 200)'"
            >
              <path
                :d="BLADE"
                :fill="color"
              />
              <path
                :d="FOLD"
                fill="black"
                opacity=".2"
              />
            </g>
            <circle
              cx="200"
              cy="200"
              r="14"
              fill="white"
            />
          </g>
        </svg>
      </div>
      <div>
        Canvas 2D
        <canvas
          ref="bitmap"
          width="800"
          height="800"
          aria-hidden="true"
        />
      </div>
    </GestureSurface>
    <div class="scene-controls px-3 justify-between">
      <span>
        {{ t('rendererCenter') }} · {{ Math.round(center.x) }},
        {{ Math.round(center.y) }}
      </span>
      <span class="coefficients">
        {{ t('rendererMatrix') }} ·
        {{ matrix.map(value => Number(value.toFixed(2))).join(', ') }}
      </span>
    </div>
  </div>
</template>
<style scoped>
.panels {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  text-align: center;
  cursor: grab;
  background: var(--canvas);
  font-weight: 600;
  padding-top: 12px;
}
.panels > div + div {
  border-left: 1px solid var(--grid);
}
.panels :is(svg, canvas) {
  width: 100%;
  display: block;
  pointer-events: none;
}
.coefficients {
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
</style>
