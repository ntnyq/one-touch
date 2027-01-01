<script setup lang="ts">
import { LucideMinus, LucidePlus } from '@lucide/vue'
import { snapToGrid } from 'one-touch/constraints'
import { createSession, INPUT_TYPE } from 'one-touch/core'
import { createAlignment, createGroupTransform } from 'one-touch/interactions'
import { containsPoint, getUnionRect } from 'one-touch/math'
import type { Point, Rect } from 'one-touch/math'
import { clamp } from 'one-touch/physics'
import { computed, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Select from '../ui/Select.vue'
import { ARTWORK, mapArtworkPoint } from '../utils/artwork'
import { getArrowDelta, isPlainKey } from '../utils/keyboard'

/**
 * Layer order matches SVG paint order.
 */
const LAYERS = ['headingLayer', 'printLayer', 'dateLayer'] as const
/**
 * Grid spacing in poster units.
 */
const GRID = 40
/**
 * Minimum selection height in poster units.
 */
const MIN_HEIGHT = 36
/**
 * Initial layer bounds in poster coordinates.
 */
const INITIAL = [
  {
    x: 60,
    y: 68,
    width: 420,
    height: 180,
  },
  {
    x: 530,
    y: 55,
    width: 370,
    height: 370,
  },
  {
    x: 60,
    y: 350,
    width: 400,
    height: 75,
  },
]
/**
 * Align edges or centers within ten poster units.
 */
const align = createAlignment({
  tolerance: 10,
})
const grid = snapToGrid({
  x: GRID,
  y: GRID,
})
const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const layers = shallowRef<Rect[]>(INITIAL)
const chosen = shallowRef(0)
const grouped = shallowRef(false)
const mode = shallowRef<'guidesMode' | 'gridMode' | 'free'>('guidesMode')
const guides = shallowRef<ReturnType<typeof align>['guides']>()
const drag = shallowRef<{ origin: Point; rects: Rect[] }>()
const selected = computed(() => getBounds(layers.value))

function getBounds(rects: Rect[]) {
  return grouped.value
    ? rects.reduce(getUnionRect)
    : (rects[chosen.value] ?? ARTWORK)
}

function apply(rects: Rect[], next: Rect) {
  const bounds = getBounds(rects)
  const transform = createGroupTransform(rects, bounds)
  const output = transform(next, next.width / bounds.width, 0)

  layers.value = rects.map((rect, i) =>
    grouped.value || i === chosen.value ? (output.rects[i] ?? rect) : rect,
  )
}

function move(rects: Rect[], delta: Point) {
  const base = getBounds(rects)
  const rect = {
    ...base,
    x: base.x + delta.x,
    y: base.y + delta.y,
  }
  const targets = rects.filter((_, i) => !grouped.value && i !== chosen.value)
  const snap = align(rect, [...targets, ARTWORK])

  guides.value = mode.value === 'guidesMode' ? snap.guides : undefined
  let point: Point = rect

  if (mode.value === 'gridMode') {
    point = grid(rect)
  }

  if (guides.value) {
    point = snap.rect
  }

  apply(rects, {
    ...rect,
    x: clamp(point.x, 0, ARTWORK.width - base.width),
    y: clamp(point.y, 0, ARTWORK.height - base.height),
  })
}

function resize(factor: number) {
  const { x, y, width, height } = selected.value
  const ratio = clamp(
    factor,
    MIN_HEIGHT / height,
    Math.min(ARTWORK.width / width, ARTWORK.height / height),
  )

  apply(layers.value, {
    x: clamp(x + (width * (1 - ratio)) / 2, 0, ARTWORK.width - width * ratio),
    y: clamp(
      y + (height * (1 - ratio)) / 2,
      0,
      ARTWORK.height - height * ratio,
    ),
    width: width * ratio,
    height: height * ratio,
  })
}

const gesture = createSession({
  mapPoint(point) {
    return canvas.value ? mapArtworkPoint(point, canvas.value) : point
  },
  onInput(frame) {
    if (frame.isFirst) {
      const hit = layers.value.findLastIndex(rect =>
        containsPoint(rect, frame.center),
      )

      if (
        hit < 0
        && !(grouped.value && containsPoint(selected.value, frame.center))
      ) {
        return
      }

      if (hit >= 0) {
        chosen.value = hit
      }

      drag.value = {
        origin: frame.center,
        rects: layers.value,
      }

      return
    }

    const start = drag.value

    if (!start) {
      return
    }

    if (frame.type === INPUT_TYPE.cancel || frame.points.length > 1) {
      layers.value = start.rects
    } else {
      move(start.rects, {
        x: frame.center.x - start.origin.x,
        y: frame.center.y - start.origin.y,
      })

      if (!frame.isLast) {
        return
      }
    }

    drag.value = undefined
    guides.value = undefined
  },
})

function handleKey(event: KeyboardEvent) {
  if (!isPlainKey(event)) {
    return
  }

  const delta = getArrowDelta(event.key)

  if (event.key === 'Escape') {
    gesture.cancel()
  }

  if (delta && !drag.value) {
    event.preventDefault()
    move(layers.value, delta)
  }
}
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <PlaygroundButton
        v-for="(name, i) in LAYERS"
        :key="name"
        class="action"
        :disabled="!!drag"
        :aria-pressed="!grouped && chosen === i"
        @click="
          chosen = i;
          grouped = false;
          guides = undefined
        "
      >
        {{ t(name) }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :disabled="!!drag"
        :aria-pressed="grouped"
        @click="
          grouped = !grouped;
          guides = undefined
        "
      >
        {{ t('allLayers') }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      tabindex="0"
      role="group"
      :aria-label="t('poster')"
      aria-describedby="scene-keys-help"
      class="poster-surface artboard select-none cursor-move"
      @keydown="handleKey"
      @blur="guides = undefined"
    >
      <svg
        ref="canvas"
        class="block w-full pointer-events-none"
        viewBox="0 0 960 500"
        aria-hidden="true"
      >
        <rect
          width="960"
          height="500"
          fill="#faf0da"
        />
        <g
          v-for="(rect, i) in layers"
          :key="i"
          :transform="`translate(${rect.x} ${rect.y})`"
        >
          <g
            v-if="i === 0"
            :transform="`scale(${rect.width / 420})`"
            fill="#112e40"
            font-size="90"
            font-weight="900"
            letter-spacing="-4"
          >
            <text
              y="80"
              textLength="416"
              lengthAdjust="spacingAndGlyphs"
            >
              OCEAN
            </text>
            <text
              y="166"
              textLength="416"
              lengthAdjust="spacingAndGlyphs"
            >
              WAVES
            </text>
          </g>
          <g
            v-else-if="i === 1"
            :transform="`scale(${rect.width / 370})`"
          >
            <circle
              cx="185"
              cy="185"
              r="184"
              fill="#ff643e"
            />
            <path
              d="M2 214Q75 120 185 201T368 214A185 185 0 0 1 2 214"
              fill="#006a70"
            />
            <path
              d="M14 255Q86 169 182 243T356 255A185 185 0 0 1 14 255"
              fill="#132e49"
            />
            <path
              d="M52 307Q118 240 185 296T318 311"
              stroke="#faf0da"
              stroke-width="10"
              fill="none"
            />
          </g>
          <g
            v-else
            :transform="`scale(${rect.width / 400})`"
            fill="#112e40"
          >
            <path
              d="M0 2H400"
              stroke="#112e40"
              stroke-width="4"
            />
            <text
              y="52"
              font-size="26"
              font-weight="700"
              letter-spacing="3"
            >
              08.16 — 08.23　 /　 PIER 9
            </text>
          </g>
        </g>
        <pattern
          id="poster-grid"
          :width="GRID"
          :height="GRID"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M40 0H0V40"
            stroke="#21344766"
            fill="none"
          />
        </pattern>
        <rect
          v-if="mode === 'gridMode'"
          width="960"
          height="500"
          fill="url(#poster-grid)"
        />
        <rect
          v-bind="selected"
          fill="none"
          stroke="#2454ed"
          stroke-width="3"
          stroke-dasharray="10 6"
        />
        <g
          stroke="#ce1461"
          stroke-width="3"
        >
          <path
            v-if="guides?.x !== undefined"
            :d="`M${guides.x} 0v500`"
          />
          <path
            v-if="guides?.y !== undefined"
            :d="`M0 ${guides.y}h960`"
          />
        </g>
      </svg>
    </GestureSurface>
    <div class="scene-controls px-3">
      <Select
        v-model="mode"
        :label="t('snapMode')"
        :disabled="!!drag"
        @update:model-value="guides = undefined"
        :options="
          (['guidesMode', 'gridMode', 'free'] as const).map(value => ({
            value,
            label: t(value),
          }))
        "
      />
      <PlaygroundButton
        class="action"
        :icon="LucideMinus"
        :aria-label="t('zoomOut')"
        :disabled="!!drag"
        @click="resize(0.9)"
      />
      <PlaygroundButton
        class="action"
        :icon="LucidePlus"
        :aria-label="t('zoomIn')"
        :disabled="!!drag"
        @click="resize(1.1)"
      />
      <span
        class="ml-auto"
        role="status"
      >
        X {{ Math.round(selected.x) }}　Y {{ Math.round(selected.y) }} ·
        {{ Math.round(selected.width) }} × {{ Math.round(selected.height) }}
      </span>
    </div>
  </div>
</template>
<style scoped>
@media (max-width: 540px) {
  .scene-controls {
    padding-inline: 5px;
    gap: 4px;
  }
  .scene-controls .action {
    padding-inline: 5px;
  }
}
</style>
