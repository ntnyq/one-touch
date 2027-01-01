<script setup lang="ts">
import {
  LucideMinus,
  LucideMouse,
  LucidePlus,
  LucideRotateCcw,
  LucideRotateCw,
  LucideTouchpad,
} from '@lucide/vue'
import type { TouchPoint } from 'one-touch/core'
import { bindTrackpad } from 'one-touch/dom'
import { invertMatrix, transformPoint } from 'one-touch/math'
import type { Matrix } from 'one-touch/math'
import { clamp } from 'one-touch/physics'
import { createCanvasPreset } from 'one-touch/presets'
import {
  onMounted,
  onBeforeUnmount,
  computed,
  shallowRef,
  useTemplateRef,
} from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { ARTWORK, mapArtworkPoint } from '../utils/artwork'
import { feedSample } from '../utils/feedSample'

/**
 * Fixed transit stops in the harbor illustration.
 */
const STATIONS = [
  {
    name: 'westPark',
    x: 210,
    y: 129,
  },
  {
    name: 'ferryPier',
    x: 447,
    y: 265,
  },
  {
    name: 'eastMarket',
    x: 721,
    y: 311,
  },
] as const
/**
 * The crosshair stays in view coordinates while the map moves beneath it.
 */
const CENTER = {
  x: ARTWORK.width / 2,
  y: ARTWORK.height / 2,
}
/**
 * Radius of each simulated contact around the crosshair in artwork units.
 */
const RADIUS = 100
/**
 * Rotation per button press, in degrees.
 */
const ROTATION_STEP = 30
/**
 * Ratio between consecutive button zoom levels.
 */
const ZOOM_STEP = 1.25
/**
 * Keep the simulated zoom levels useful for this illustration.
 */
const BUTTON_ZOOM = {
  min: 0.5,
  max: 4,
}
/**
 * Duration in milliseconds for a simulated two-contact move.
 */
const STEP_DURATION_MS = 120
/**
 * Convert between radians for trigonometry and degrees for presentation.
 */
const DEGREES_PER_RADIAN = 180 / Math.PI

/**
 * Wheel pixels for an e-fold change in scale.
 */
const WHEEL_UNIT_PX = 460
const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const matrix = shallowRef<Matrix>([1, 0, 0, 1, 0, 0])
const contacts = shallowRef<readonly TouchPoint[]>([])
const scale = computed(() => Math.hypot(matrix.value[0], matrix.value[1]))
const rotation = computed(() =>
  Math.round(Math.atan2(matrix.value[1], matrix.value[0]) * DEGREES_PER_RADIAN),
)
const center = computed(() =>
  transformPoint(invertMatrix(matrix.value), CENTER),
)
const labels = computed(() =>
  STATIONS.map(station => {
    const { x, y } = transformPoint(matrix.value, station)

    return {
      name: station.name,
      x,
      y,
    }
  }),
)
const gesture = createCanvasPreset(
  next => {
    matrix.value = next
  },
  {
    mapPoint(point) {
      return canvas.value ? mapArtworkPoint(point, canvas.value) : point
    },
    onInput(frame) {
      contacts.value = frame.points
    },
  },
)

const trackpad = shallowRef(false)
let detachWheel: (() => void) | undefined

onMounted(() => {
  const svg = canvas.value
  const target = svg?.parentElement

  if (!svg || !target) {
    return
  }

  detachWheel = bindTrackpad(
    target,
    (sample, event) => {
      if (gesture.getState()) {
        return
      }

      if (event.cancelable) {
        event.preventDefault?.()
      }

      const bounds = svg.getBoundingClientRect()
      const pivot = mapArtworkPoint(
        {
          x: sample.clientX,
          y: sample.clientY,
        },
        svg,
      )
      const pan = !event.ctrlKey && (trackpad.value || sample.deltaX !== 0)
      const next = pan
        ? {
            x: pivot.x - (sample.deltaX * ARTWORK.width) / bounds.width,
            y: pivot.y - (sample.deltaY * ARTWORK.height) / bounds.height,
          }
        : pivot
      const factor = event.ctrlKey
        ? sample.scale
        : Math.exp(-sample.deltaY / WHEEL_UNIT_PX)
      const ratio = pan
        ? 1
        : clamp(scale.value * factor, BUTTON_ZOOM.min, BUTTON_ZOOM.max)
          / scale.value

      // Route desktop gestures through the preset so touch resumes from its committed matrix.
      feedSample(
        gesture,
        [getPair(1, 0, pivot), getPair(ratio, 0, next)],
        STEP_DURATION_MS,
        svg,
      )
    },
    {
      passive: false,
    },
  )
})
onBeforeUnmount(() => detachWheel?.())

function getPair(ratio: number, degrees: number, pivot = CENTER) {
  const angle = degrees / DEGREES_PER_RADIAN

  return [-1, 1].map(sign => ({
    x: pivot.x + sign * RADIUS * ratio * Math.cos(angle),
    y: pivot.y + sign * RADIUS * ratio * Math.sin(angle),
  }))
}

function transformMap(ratio: number, degrees: number) {
  feedSample(
    gesture,
    [getPair(1, 0), getPair(ratio, degrees)],
    STEP_DURATION_MS,
    canvas.value ?? undefined,
  )
}
</script>

<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :icon="LucideMinus"
        :aria-label="t('zoomOut')"
        :disabled="!!contacts.length || scale <= BUTTON_ZOOM.min"
        @click="
          transformMap(Math.max(1 / ZOOM_STEP, BUTTON_ZOOM.min / scale), 0)
        "
      />
      <strong>{{ Math.round(scale * 100) }}%</strong>
      <PlaygroundButton
        class="action"
        :icon="LucidePlus"
        :aria-label="t('zoomIn')"
        :disabled="!!contacts.length || scale >= BUTTON_ZOOM.max"
        @click="transformMap(Math.min(ZOOM_STEP, BUTTON_ZOOM.max / scale), 0)"
      />
      <PlaygroundButton
        class="action ml-auto"
        :icon="LucideRotateCcw"
        :aria-label="t('rotateLeft')"
        :disabled="!!contacts.length"
        @click="transformMap(1, -ROTATION_STEP)"
      />
      <strong>{{ rotation }}°</strong>
      <PlaygroundButton
        class="action"
        :icon="LucideRotateCw"
        :aria-label="t('rotateRight')"
        :disabled="!!contacts.length"
        @click="transformMap(1, ROTATION_STEP)"
      />
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      keyboard
      tabindex="0"
      class="map-surface artboard select-none cursor-grab active:cursor-grabbing"
      role="group"
      :aria-label="t('map')"
      aria-describedby="scene-keys-help"
    >
      <svg
        ref="canvas"
        class="block w-full pointer-events-none"
        :viewBox="`0 0 ${ARTWORK.width} ${ARTWORK.height}`"
        aria-hidden="true"
      >
        <image
          href="/playground/harbor.svg"
          x="-960"
          y="-500"
          width="2880"
          height="1500"
          :transform="`matrix(${matrix.join(' ')})`"
        />
        <g
          v-for="label in labels"
          :key="label.name"
          :transform="`translate(${label.x} ${label.y})`"
        >
          <g
            class="station"
            :class="{ compact: scale < 0.8 }"
          >
            <path
              fill="#152964"
              d="M-68 -58H68V-22H9L0 -11L-9 -22H-68Z"
            />
            <text
              text-anchor="middle"
              y="-33"
              fill="white"
              font-size="19"
              font-weight="600"
            >
              {{ t(label.name) }}
            </text>
          </g>
        </g>
        <g transform="translate(898 62)">
          <circle
            r="43"
            fill="white"
            stroke="#bbc2cf"
            stroke-width="2"
          />
          <g :transform="`rotate(${rotation})`">
            <path
              fill="#b13726"
              d="M0 -22L11 0H-11Z"
            />
            <path
              fill="#223966"
              d="M0 24L11 0H-11Z"
            />
            <text
              y="-24"
              text-anchor="middle"
              font-size="16"
              fill="#152964"
              font-weight="bold"
            >
              N
            </text>
          </g>
        </g>
        <g
          :transform="`translate(${CENTER.x} ${CENTER.y})`"
          stroke="#0a244b"
          stroke-width="3"
          fill="none"
        >
          <circle
            r="9"
            fill="white"
            fill-opacity=".75"
          />
          <path d="M-22 0H-5M5 0H22M0 -22V-5M0 5V22" />
        </g>
        <circle
          v-for="point in contacts"
          :key="point.id"
          :cx="point.x"
          :cy="point.y"
          r="21"
          stroke="#fff"
          stroke-width="4"
          fill="#1e42acea"
        />
      </svg>
    </GestureSurface>
    <div
      class="scene-controls px-4 justify-between"
      role="status"
    >
      <b>{{ t('activeContacts')(contacts.length) }}</b>
      <span>
        {{ t('mapCenter') }}　X {{ Math.round(center.x) }}　Y
        {{ Math.round(center.y) }}
      </span>
    </div>
  </div>
  <div
    class="scene-controls"
    role="group"
    :aria-label="t('wheelMode')"
  >
    <PlaygroundButton
      v-for="pad in [false, true]"
      :key="String(pad)"
      class="action"
      :icon="pad ? LucideTouchpad : LucideMouse"
      :aria-pressed="trackpad === pad"
      @click="trackpad = pad"
    >
      {{ t(pad ? 'padPan' : 'wheelZoom') }}
    </PlaygroundButton>
  </div>
</template>

<style scoped>
.map-surface {
  background: #98d8eb;
}
.station.compact {
  transform: scale(0.86);
}
@media (max-width: 580px) {
  .station:not(.compact) {
    transform: scale(1.4);
  }
}
.scene-controls strong {
  text-align: center;
  min-width: 45px;
}
@media (max-width: 480px) {
  .scene-controls {
    gap: 4px;
    padding-inline: 6px;
    font-size: 12px;
  }
  .scene-controls strong {
    min-width: 32px;
  }
  .scene-controls .action {
    min-width: 37px;
  }
}
</style>
