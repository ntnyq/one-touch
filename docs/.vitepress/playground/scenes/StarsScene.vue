<script setup lang="ts">
import { LucideLassoSelect, LucideSquareDashed, LucideX } from '@lucide/vue'
import { createSession, INPUT_TYPE } from 'one-touch/core'
import { createLasso, createSelection } from 'one-touch/interactions'
import type { Point, Rect } from 'one-touch/math'
import { getPathBounds } from 'one-touch/path'
import { createSpatialIndex } from 'one-touch/spatial'
import { computed, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { ARTWORK, mapBoundedPoint } from '../utils/artwork'

/**
 * Keep the same star field across reloads, locales and display sizes.
 */
const STAR_COUNT = 360
/**
 * Spatial index grid size in map units.
 */
const CELL_SIZE = 80
/**
 * Closed outline around a group of stars, shown before the first drag.
 */
const EXAMPLE = [
  {
    x: 178,
    y: 215,
  },
  {
    x: 210,
    y: 155,
  },
  {
    x: 290,
    y: 119,
  },
  {
    x: 410,
    y: 128,
  },
  {
    x: 565,
    y: 68,
  },
  {
    x: 680,
    y: 112,
  },
  {
    x: 736,
    y: 204,
  },
  {
    x: 651,
    y: 251,
  },
  {
    x: 536,
    y: 240,
  },
  {
    x: 475,
    y: 321,
  },
  {
    x: 325,
    y: 375,
  },
  {
    x: 224,
    y: 334,
  },
] as const
/**
 * Cap freehand geometry on long strokes.
 */
const MAX_VERTICES = 1024
/**
 * Require complete star bounds when using the rectangular marquee.
 */
const selectBox = createSelection({
  contain: true,
})

const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const lasso = shallowRef(true)
const committed = shallowRef<readonly Point[]>(EXAMPLE)
const preview = shallowRef<readonly Point[]>()
const index = createSpatialIndex<Rect & { id: number }>(CELL_SIZE)
const stars = Array.from(
  {
    length: STAR_COUNT,
  },
  (_, id) => {
    // Use deterministic fractional sequences so the illustration needs no data file.
    const radius = getStarRadius(id)
    const star = {
      id,
      x: 12 + (((Math.sin(id * 97) * 3953) % 1) + 1) * 462,
      y: 12 + (((Math.cos(id * 39) * 1987) % 1) + 1) * 232,
      width: radius * 2,
      height: radius * 2,
    }

    index.insert(star, star)

    return star
  },
)

const vertices = computed(() => preview.value ?? committed.value)
const bounds = computed(() => getPathBounds(vertices.value))
const outline = computed(() =>
  vertices.value.map(({ x, y }) => `${x},${y}`).join(' '),
)
const candidates = computed(() => {
  const rect = bounds.value

  if (!rect?.width || !rect.height) {
    return []
  }

  return index.queryRect(rect)
})
const selected = computed(() => {
  const rect = bounds.value

  if (!rect) {
    return new Set<number>()
  }

  const hits = lasso.value
    ? createLasso(vertices.value)(candidates.value)
    : selectBox(
        rect,
        {
          x: rect.x + rect.width,
          y: rect.y + rect.height,
        },
        candidates.value,
      ).selected

  return new Set(hits.map(star => star.id))
})

const gesture = createSession({
  mapPoint(point) {
    return canvas.value ? mapBoundedPoint(point, canvas.value) : point
  },
  onInput(frame) {
    if (frame.isFirst) {
      preview.value = []
    }

    if (frame.type === INPUT_TYPE.cancel || frame.points.length > 1) {
      preview.value = undefined
    }

    const path = preview.value

    if (!path) {
      return
    }

    preview.value = extendRegion(path, frame.center)

    if (frame.isLast) {
      committed.value = preview.value
      preview.value = undefined
    }
  },
})

function getStarRadius(id: number) {
  if (id % 17 === 0) {
    return 6
  }

  return id % 5 === 0 ? 4 : 2.5
}

function extendRegion(path: readonly Point[], point: Point) {
  if (!lasso.value) {
    return path[0] ? [path[0], point] : [point]
  }

  const previous = path.at(-1)

  if (previous?.x === point.x && previous.y === point.y) {
    return path
  }

  const kept =
    path.length >= MAX_VERTICES ? path.filter((_, i) => i % 2 === 0) : path

  return [...kept, point]
}

function setLasso(enabled: boolean) {
  if (enabled && !lasso.value && bounds.value && committed.value.length === 2) {
    const { x, y, width, height } = bounds.value

    committed.value = [
      {
        x,
        y,
      },
      {
        x: x + width,
        y,
      },
      {
        x: x + width,
        y: y + height,
      },
      {
        x,
        y: y + height,
      },
    ]
  }

  lasso.value = enabled
}
</script>

<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :icon="LucideLassoSelect"
        :aria-pressed="lasso"
        :disabled="!!preview"
        @click="setLasso(true)"
      >
        {{ t('lasso') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :icon="LucideSquareDashed"
        :aria-pressed="!lasso"
        :disabled="!!preview"
        @click="setLasso(false)"
      >
        {{ t('marquee') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action ml-auto"
        :icon="LucideX"
        :disabled="!!preview || !committed.length"
        @click="committed = []"
      >
        {{ t('clearSelection') }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      keyboard
      tabindex="0"
      class="star-surface artboard select-none cursor-crosshair"
      role="group"
      :aria-label="t('stars')"
      aria-describedby="scene-keys-help"
    >
      <svg
        ref="canvas"
        class="block w-full pointer-events-none"
        :viewBox="`0 0 ${ARTWORK.width} ${ARTWORK.height}`"
        aria-hidden="true"
      >
        <g
          fill="none"
          stroke="#baccff"
          stroke-opacity=".16"
        >
          <circle
            v-for="i in 6"
            :key="i"
            cx="480"
            cy="250"
            :r="i * 85"
          />
          <path
            v-for="i in 12"
            :key="'ray' + i"
            :transform="`rotate(${i * 15} 480 250)`"
            d="M-90 250 H1050"
          />
        </g>
        <rect
          v-if="bounds"
          v-bind="bounds"
          stroke-width="2"
          :stroke-dasharray="lasso ? '7 6' : undefined"
          :stroke="lasso ? '#c5d9ff' : '#65ffdc'"
          :fill="lasso ? 'none' : '#34e7be26'"
        />
        <polygon
          v-if="lasso"
          :points="outline"
          fill="#34e7be26"
          fill-rule="evenodd"
          stroke="#65ffdc"
          stroke-linejoin="round"
          stroke-width="3"
        />
        <g
          v-for="star in stars"
          :key="star.id"
          :transform="`translate(${star.x + star.width / 2} ${star.y + star.height / 2})`"
          :class="{ hit: selected.has(star.id) }"
        >
          <circle
            v-if="selected.has(star.id)"
            :r="star.width / 2 + 6"
            stroke="#65ffdc"
            stroke-width="1.5"
            fill="#184c60"
          />
          <path
            v-if="star.width > 9"
            d="M0 -13 L3 -3 L12 0 L3 3 L0 13 L-3 3 L-12 0 L-3 -3Z"
            fill="#ffe7a0"
          />
          <circle
            v-else
            :r="star.width / 2"
            :fill="
              selected.has(star.id)
                ? '#9affed'
                : star.id % 3 === 0
                  ? '#9ab8f4'
                  : '#f7faff'
            "
          />
        </g>
      </svg>
    </GestureSurface>
    <div
      class="scene-controls justify-around star-stats"
      role="status"
    >
      <span>
        {{ t('allStars') }}
        <b>{{ STAR_COUNT }}</b>
      </span>
      <span>
        {{ t('candidates') }}
        <b>{{ candidates.length }}</b>
      </span>
      <span class="baseline">
        {{ t('hits') }}
        <b>{{ selected.size }}</b>
      </span>
    </div>
  </div>
</template>

<style scoped>
.star-surface {
  background: radial-gradient(
    ellipse at 45% 65%,
    #213965,
    #121c40 64%,
    #0b1331
  );
}
.star-stats span {
  display: grid;
  text-align: center;
}
.star-stats b {
  font-size: 21px;
}
@media (max-width: 520px) {
  .star-stats {
    font-size: 12px;
    gap: 4px;
  }
  .scene-controls {
    padding-inline: 6px;
    gap: 5px;
  }
  .scene-controls :deep(.action span) {
    display: none;
  }
}
</style>
