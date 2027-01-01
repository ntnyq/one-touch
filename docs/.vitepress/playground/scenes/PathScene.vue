<script setup lang="ts">
import {
  LucideActivity,
  LucideBookmarkPlus,
  LucideCheck,
  LucideCircle,
  LucideMoveLeft,
  LucideMoveRight,
} from '@lucide/vue'
import { INPUT_TYPE } from 'one-touch/core'
import type { Point } from 'one-touch/core'
import { createManager } from 'one-touch/manager'
import { getPathLength } from 'one-touch/path'
import { createCircle, createPathGesture } from 'one-touch/recognizers'
import { computed, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { ARTWORK, mapBoundedPoint } from '../utils/artwork'
import { feedSample } from '../utils/feedSample'

/**
 * One full revolution with enough segments to check circle direction.
 */
const CIRCLE_STEPS = 48
/**
 * Ordered reference vertices in the original artwork coordinates.
 */
const TEMPLATES = [
  {
    key: 'checkMark',
    icon: LucideCheck,
    points: [
      {
        x: 192,
        y: 240,
      },
      {
        x: 400,
        y: 405,
      },
      {
        x: 768,
        y: 95,
      },
    ],
  },
  {
    key: 'zigzag',
    icon: LucideActivity,
    points: [
      {
        x: 125,
        y: 340,
      },
      {
        x: 302,
        y: 160,
      },
      {
        x: 480,
        y: 340,
      },
      {
        x: 658,
        y: 160,
      },
      {
        x: 835,
        y: 340,
      },
    ],
  },
  {
    key: 'circleShape',
    icon: LucideCircle,
    points: Array.from(
      {
        length: CIRCLE_STEPS + 1,
      },
      (_, i) => {
        const angle = (i * 2 * Math.PI) / CIRCLE_STEPS

        return {
          x: 480 + Math.sin(angle) * 175,
          y: 250 - Math.cos(angle) * 175,
        }
      },
    ),
  },
] as const
/**
 * Match the recognizer's minimum travel in artwork units.
 */
const MIN_PATH_LENGTH = 24
/**
 * Limit custom templates to the maximum the recognizer accepts.
 */
const MAX_POINTS = 2048
/**
 * Playback duration of a sample in milliseconds.
 */
const SAMPLE_DURATION_MS = 600
/**
 * Offset the sample inside its guide while preserving its aspect ratio.
 */
const SAMPLE_SCALE = 0.8

type Template = {
  key: (typeof TEMPLATES)[number]['key'] | 'customShape'
  points: readonly Point[]
}

const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const template = shallowRef<Template>(TEMPLATES[0])
const stroke = shallowRef<readonly Point[]>([])
const active = shallowRef(false)
const interrupted = shallowRef(false)
const error = shallowRef<number>()
const clockwise = shallowRef<boolean>()
const length = computed(() => getPathLength(stroke.value))
const isCircle = computed(() => template.value.key === 'circleShape')
const matched = computed(() =>
  isCircle.value ? clockwise.value !== undefined : error.value !== undefined,
)
const result = computed(() => {
  if (interrupted.value) {
    return t('cancelled')
  }

  if (active.value) {
    return t('drawing')
  }

  if (!stroke.value.length) {
    return t('traceGuide')
  }

  if (!matched.value) {
    return t('noMatch')
  }

  if (isCircle.value) {
    return clockwise.value ? t('clockwise') : t('anticlockwise')
  }

  return t('matchError')(error.value?.toFixed(3) ?? '')
})
const gesture = createManager({
  plugins: [
    createPathGesture({
      template: template.value.points,
      minLength: MIN_PATH_LENGTH,
    }),
    createCircle(),
  ],
  mapPoint(point) {
    return canvas.value ? mapBoundedPoint(point, canvas.value) : point
  },
  onPathGesture(event) {
    error.value = event.error
  },
  onCircle(event) {
    clockwise.value = event.clockwise
  },
  onInput(frame) {
    if (frame.isFirst) {
      clearStroke()
    }

    active.value = !frame.isLast

    if (frame.type === INPUT_TYPE.cancel || frame.points.length > 1) {
      interrupted.value = true
      stroke.value = []
    }

    if (interrupted.value) {
      return
    }

    const last = stroke.value.at(-1)

    if (frame.center.x !== last?.x || frame.center.y !== last.y) {
      if (stroke.value.length >= MAX_POINTS) {
        interrupted.value = true
        stroke.value = []

        return
      }

      stroke.value = [...stroke.value, frame.center]
    }
  },
})

function clearStroke() {
  stroke.value = []
  error.value = undefined
  clockwise.value = undefined
  interrupted.value = false
}

function setTemplate(next: Template) {
  if (active.value) {
    return
  }

  gesture.updateOptions({
    pathGesture: {
      template: next.points,
    },
  })
  template.value = next
  clearStroke()
}

function tryDirection(reverse: boolean) {
  const points = reverse
    ? template.value.points.toReversed()
    : template.value.points

  const ratio =
    getPathLength(points) * SAMPLE_SCALE > MIN_PATH_LENGTH ? SAMPLE_SCALE : 1

  // Offset and shrink the sample so both the template and the trace stay visible.
  feedSample(
    gesture,
    points.map(({ x, y }) => [
      {
        x: x * ratio + (1 - ratio) * 525,
        y: y * ratio + (1 - ratio) * 125,
      },
    ]),
    SAMPLE_DURATION_MS,
    canvas.value ?? undefined,
  )
}

function formatPath(points: readonly Point[]) {
  return points.map(({ x, y }) => `${x},${y}`).join(' ')
}
</script>

<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <PlaygroundButton
        v-for="item in TEMPLATES"
        :key="item.key"
        :icon="item.icon"
        class="action"
        :aria-pressed="template.key === item.key"
        :disabled="active"
        @click="setTemplate(item)"
      >
        {{ t(item.key) }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action ml-auto"
        :icon="LucideBookmarkPlus"
        :disabled="active || length < MIN_PATH_LENGTH"
        @click="setTemplate({ key: 'customShape', points: stroke })"
      >
        {{ t('useTemplate') }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      keyboard
      tabindex="0"
      class="path-surface artboard dotted cursor-crosshair select-none"
      role="group"
      :aria-label="t('path')"
      aria-describedby="scene-keys-help"
    >
      <svg
        ref="canvas"
        class="block w-full pointer-events-none"
        :viewBox="`0 0 ${ARTWORK.width} ${ARTWORK.height}`"
        aria-hidden="true"
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polyline
          :points="formatPath(template.points)"
          stroke="var(--accent)"
          stroke-width="48"
          opacity=".10"
        />
        <polyline
          :points="formatPath(template.points)"
          stroke="var(--accent)"
          stroke-width="4"
          stroke-dasharray="10 14"
        />
        <circle
          v-if="template.points[0]"
          :cx="template.points[0].x"
          :cy="template.points[0].y"
          r="14"
          fill="var(--accent)"
          stroke="var(--vp-c-bg)"
          stroke-width="4"
        />
        <polyline
          :points="formatPath(stroke)"
          :stroke="
            active
              ? 'currentColor'
              : matched
                ? 'var(--reference)'
                : 'var(--copper)'
          "
          stroke-width="9"
        />
      </svg>
    </GestureSurface>
    <div class="scene-controls px-4 justify-between tabular-nums">
      <strong
        role="status"
        :class="{
          baseline: matched,
          pending: !matched && stroke.length && !active,
        }"
      >
        {{ result }}
      </strong>
      <span>{{ t(template.key) }} · {{ Math.round(length) }} px</span>
    </div>
  </div>
  <div class="scene-controls">
    <PlaygroundButton
      class="action"
      :icon="LucideMoveRight"
      :disabled="active"
      @click="tryDirection(false)"
    >
      {{ t('traceForward') }}
    </PlaygroundButton>
    <PlaygroundButton
      class="action"
      :icon="LucideMoveLeft"
      :disabled="active"
      @click="tryDirection(true)"
    >
      {{ t('traceReverse') }}
    </PlaygroundButton>
  </div>
</template>

<style scoped>
@media (max-width: 580px) {
  .stage .scene-controls:first-child {
    gap: 5px;
    padding-inline: 7px;
  }
  .stage .action {
    padding: 0 6px;
  }
  .stage :deep(.action span) {
    display: none;
  }
}
</style>
