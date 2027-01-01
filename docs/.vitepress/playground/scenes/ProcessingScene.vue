<script setup lang="ts">
import { LucideActivity, LucideCircle } from '@lucide/vue'
import { useEventListener } from '@vueuse/core'
import { createSession } from 'one-touch/core'
import type { Point } from 'one-touch/core'
import { getDistance } from 'one-touch/math'
import {
  getClosestPoint,
  getPathDirection,
  getPathLength,
  getPointAtLength,
  getSignedArea,
  isClosedPath,
  resamplePath,
  simplifyPath,
  smoothPath,
} from 'one-touch/path'
import { computed, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { mapBoundedPoint } from '../utils/artwork'

const MODES = ['procSmooth', 'procSimple', 'procSample'] as const
const MAX_POINTS = 1500
const CLOSE_DISTANCE = 20
const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const mode = shallowRef<(typeof MODES)[number]>('procSimple')
const tolerance = shallowRef(16)
const spacing = shallowRef(45)
const travel = shallowRef(40)
const query = shallowRef<Point>()
const input = shallowRef(sample(false))
const result = computed(() => {
  if (mode.value === 'procSmooth') {
    return smoothPath(input.value)
  }

  if (mode.value === 'procSample') {
    return resamplePath(input.value, spacing.value)
  }

  return simplifyPath(input.value, tolerance.value)
})
const length = computed(() => getPathLength(result.value))
const marker = computed(() =>
  getPointAtLength(result.value, (length.value * travel.value) / 100),
)
const projection = computed(
  () => query.value && getClosestPoint(result.value, query.value),
)
const closed = computed(() => isClosedPath(result.value, CLOSE_DISTANCE))
const area = computed(() => getSignedArea(result.value))
const heading = computed(() => Math.round(getPathDirection(result.value) ?? 0))
const nodes = computed(() =>
  result.value.filter((_, i) => i % Math.ceil(result.value.length / 250) === 0),
)
const active = shallowRef(false)
let before = input.value
let start: Point | undefined
let drawn = false

function sample(loop: boolean) {
  return Array.from(
    {
      length: 161,
    },
    (_, i) => {
      const a = (i * Math.PI) / 80
      const wave = 13 * Math.sin(37 * a)

      if (loop) {
        return {
          x: 480 + (305 + wave) * Math.cos(a),
          y: 250 + (155 + wave) * Math.sin(a) + 40 * Math.sin(3 * a),
        }
      }

      return {
        x: 65 + i * 5.2,
        y: 250 + 124 * Math.sin(2 * a) + 44 * Math.sin(5 * a) + wave,
      }
    },
  )
}

function loadSample(loop: boolean) {
  input.value = sample(loop)
  query.value = undefined
}

function serialize(points: Point[]) {
  return points.map(p => [p.x, p.y].join(',')).join(' ')
}

function append(point: Point) {
  if (!start) {
    return
  }

  if (!drawn) {
    if (getDistance(start, point) < 8) {
      return
    }

    input.value = [start, point]
    drawn = true

    return
  }

  const last = input.value.at(-1)

  if (
    last
    && getDistance(last, point) >= 2
    && input.value.length < MAX_POINTS
  ) {
    input.value = [...input.value, point]
  }
}

const gesture = createSession({
  mapPoint(point) {
    return canvas.value ? mapBoundedPoint(point, canvas.value) : point
  },
  onInput(frame) {
    active.value = !frame.isLast

    if (frame.isFirst) {
      before = input.value
      start = frame.center
      drawn = false

      return
    }

    if (frame.type === 'cancel') {
      input.value = before

      return
    }

    if (frame.type === 'move' || frame.isLast) {
      append(frame.center)
    }

    if (frame.isLast) {
      query.value = drawn ? undefined : frame.center
    }
  },
})

useEventListener('keydown', e => {
  if (e.key === 'Escape') {
    gesture.cancel()
  }
})
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <PlaygroundButton
        v-for="key in MODES"
        :key="key"
        class="action"
        :aria-pressed="mode === key"
        @click="mode = key"
      >
        {{ t(key) }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      keyboard
      action="none"
      class="artboard select-none"
      tabindex="0"
      role="group"
      :aria-label="t('processing')"
      aria-describedby="scene-keys-help"
    >
      <svg
        ref="canvas"
        viewBox="0 0 960 500"
        class="w-full block"
        aria-hidden="true"
      >
        <path
          v-for="i in 11"
          :key="i"
          :d="'M' + 80 * i + ' 0v500M0 ' + 80 * i + 'h960'"
          stroke="var(--grid)"
          fill="none"
        />
        <polyline
          :points="serialize(input)"
          stroke="var(--muted)"
          stroke-width="4"
          stroke-dasharray="10 6"
          fill="none"
        />
        <polyline
          :points="serialize(result)"
          stroke="var(--accent)"
          stroke-width="5"
          :fill="closed ? 'var(--vp-c-brand-soft)' : 'none'"
          stroke-linejoin="round"
        />
        <circle
          v-for="(point, i) in nodes"
          :key="i"
          :cx="point.x"
          :cy="point.y"
          r="6"
          fill="var(--canvas)"
          stroke="var(--accent)"
          stroke-width="3"
        />
        <circle
          v-if="marker"
          :cx="marker.x"
          :cy="marker.y"
          r="14"
          fill="var(--copper)"
          stroke="var(--vp-c-bg)"
          stroke-width="4"
        />
        <g
          v-if="query && projection && !active"
          stroke="var(--reference)"
          stroke-width="4"
        >
          <line
            :x1="query.x"
            :y1="query.y"
            :x2="projection.x"
            :y2="projection.y"
            stroke-dasharray="8 6"
          />
          <circle
            :cx="query.x"
            :cy="query.y"
            r="9"
            fill="none"
          />
          <circle
            :cx="projection.x"
            :cy="projection.y"
            r="10"
            fill="var(--reference)"
          />
        </g>
      </svg>
    </GestureSurface>
    <div class="stats">
      <b>{{ t('procNodes') }} {{ input.length }} → {{ result.length }}</b>
      <span>{{ t('procLength') }} {{ Math.round(length) }}</span>
      <span v-if="closed">
        {{ t('procArea') }} {{ Math.round(Math.abs(area)) }} ·
        {{ area === 0 ? '—' : t(area > 0 ? 'procCW' : 'procCCW') }}
      </span>
      <span v-else>
        {{ t('procOpen') }} · {{ t('procDirection') }} {{ heading }}°
      </span>
    </div>

    <SceneSettings>
      <SettingSlider
        v-if="mode === 'procSimple'"
        :label="t('procError')"
        v-model="tolerance"
        :min="0"
        :max="65"
      >
        <b>{{ tolerance }}</b>
      </SettingSlider>
      <SettingSlider
        v-if="mode === 'procSample'"
        :label="t('procGap')"
        v-model="spacing"
        :min="10"
        :max="100"
      >
        <b>{{ spacing }}</b>
      </SettingSlider>
      <SettingSlider
        :label="t('procTravel')"
        v-model="travel"
        :min="0"
        :max="100"
      >
        <b>{{ travel }}%</b>
      </SettingSlider>
    </SceneSettings>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :icon="LucideActivity"
        :disabled="active"
        @click="loadSample(false)"
      >
        {{ t('procLine') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :icon="LucideCircle"
        :disabled="active"
        @click="loadSample(true)"
      >
        {{ t('procLoop') }}
      </PlaygroundButton>
    </div>
  </div>
</template>
<style scoped>
svg {
  background: var(--canvas);
  cursor: crosshair;
}
.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 18px;
  font-size: 13px;
  padding: 10px 14px;
  font-variant-numeric: tabular-nums;
}
.stats b {
  color: var(--accent);
}
.scene-controls {
  padding-inline: 12px;
}
</style>
