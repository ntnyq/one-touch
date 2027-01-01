<script setup lang="ts">
import { createSession, INPUT_TYPE } from 'one-touch/core'
import type { Point } from 'one-touch/core'
import { clamp } from 'one-touch/physics'
import { createSpatialIndex } from 'one-touch/spatial'
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { mapBoundedPoint } from '../utils/artwork'
import { getArrowDelta, isPlainKey } from '../utils/keyboard'

/**
 * Bounds extend this many artwork units from the center of each connection port.
 */
const BASE_HALF = 10
/**
 * Spatial hash cell size in the 960 by 500 drawing.
 */
const CELL = 64
/**
 * Repeat one batch of point queries to reduce timer rounding.
 */
const ROUNDS = 2000
const { t } = usePlaygroundI18n()
const plot = useTemplateRef<SVGSVGElement>('plot')
const density = ref(1)
const half = computed(() => BASE_HALF / density.value)
const radius = ref(66)
const moving = ref(false)
const cursor = ref({
  x: 506,
  y: 248,
})
const selected = ref(0)
const nodes = shallowRef(new Map<number, Point>())
const index = createSpatialIndex<number>(CELL)
const timings = ref('')
let serial = 0

function bounds(p: Point) {
  return {
    x: p.x - half.value,
    y: p.y - half.value,
    width: half.value * 2,
    height: half.value * 2,
  }
}

function add(p: Point) {
  const id = ++serial

  nodes.value.set(id, p)
  index.insert(id, bounds(p))

  return id
}

function populate() {
  index.clear()
  nodes.value = new Map()
  serial = 0

  const factor = density.value
  const columns = 12 * factor

  for (let i = 0; i < 96 * factor * factor; i++) {
    add({
      x: (44 + (i % columns) * 79 + Math.sin(i * 29) * 16) / factor,
      y: (40 + Math.floor(i / columns) * 60 + Math.cos(i * 19) * 14) / factor,
    })
  }

  selected.value = 1
  timings.value = ''
}

populate()
watch(density, populate)
const hits = computed(() => {
  const point = cursor.value
  const range = radius.value
  const count = nodes.value.size
  const direct = index.queryPoint(point)
  const near = index.nearest(point, range)
  const candidates = index.queryRect({
    x: point.x - range,
    y: point.y - range,
    width: range * 2,
    height: range * 2,
  })

  return {
    direct,
    near,
    candidates: new Set(candidates),
    count,
  }
})
const target = computed(() => nodes.value.get(hits.value.near ?? -1))

function insert() {
  selected.value = add({
    ...cursor.value,
  })
  nodes.value = new Map(nodes.value)
  timings.value = ''
}

function remove() {
  if (!index.remove(selected.value)) {
    return
  }

  nodes.value.delete(selected.value)
  nodes.value = new Map(nodes.value)
  selected.value = nodes.value.keys().next().value ?? 0
  timings.value = ''
}

function bounded(p: Point) {
  return {
    x: clamp(p.x, half.value, 960 - half.value),
    y: clamp(p.y, half.value, 500 - half.value),
  }
}

function move(id: number, p: Point) {
  if (!nodes.value.has(id)) {
    return
  }

  const position = bounded(p)

  index.update(id, bounds(position))
  nodes.value = new Map(nodes.value).set(id, position)
  timings.value = ''
}

function compare() {
  const points = Array.from(
    {
      length: ROUNDS,
    },
    (_, i) => ({
      x: (i * 113) % 960,
      y: (i * 53) % 500,
    }),
  )
  const list = [...nodes.value.values()]

  function measure(search: (p: Point) => number) {
    const start = performance.now()
    let count = 0

    for (const p of points) {
      count += search(p)
    }

    return {
      count,
      time: (performance.now() - start).toFixed(2),
    }
  }

  const hashed = measure(p => index.queryPoint(p).length)
  const extent = half.value
  const linear = measure(
    p =>
      list.filter(
        n => Math.abs(p.x - n.x) <= extent && Math.abs(p.y - n.y) <= extent,
      ).length,
  )

  timings.value = `${hashed.time} / ${linear.time} ms · ${hashed.count} / ${
    linear.count
  }`
}

let original: Point | undefined
let start: Point | undefined

function begin(point: Point) {
  start = point
  cursor.value = start
  const id = index.nearest(start, radius.value)

  if (id !== undefined) {
    selected.value = id
  }

  original = moving.value ? nodes.value.get(id ?? -1) : undefined
}

const gesture = createSession({
  mapPoint(p) {
    return plot.value ? mapBoundedPoint(p, plot.value) : p
  },
  onInput(frame) {
    if (frame.isFirst) {
      begin(frame.center)
    }

    if (!start) {
      return
    }

    if (frame.type === INPUT_TYPE.cancel || frame.points.length > 1) {
      if (original) {
        move(selected.value, original)
      }

      cursor.value = start
      start = undefined

      return
    }

    cursor.value = frame.center

    if (original) {
      move(selected.value, {
        x: original.x + frame.center.x - start.x,
        y: original.y + frame.center.y - start.y,
      })
    }

    if (frame.isLast) {
      if (!moving.value && hits.value.near !== undefined) {
        selected.value = hits.value.near
      }

      start = undefined
    }
  },
})

function hover(e: PointerEvent) {
  if (!start && !e.buttons && e.pointerType !== 'touch' && plot.value) {
    cursor.value = mapBoundedPoint(
      {
        x: e.clientX,
        y: e.clientY,
      },
      plot.value,
    )
  }
}

function key(e: KeyboardEvent) {
  if (!isPlainKey(e)) {
    return
  }

  const delta = getArrowDelta(e.key)

  if (delta) {
    const base = moving.value
      ? (nodes.value.get(selected.value) ?? cursor.value)
      : cursor.value

    cursor.value = bounded({
      x: base.x + delta.x,
      y: base.y + delta.y,
    })

    if (moving.value) {
      move(selected.value, cursor.value)
    }
  } else if (e.key === 'Enter' && hits.value.near !== undefined) {
    selected.value = hits.value.near
  } else if (e.key === 'Escape') {
    gesture.cancel()
  } else {
    return
  }

  e.preventDefault()
}
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <SettingSlider
        v-model="radius"
        :label="t('queryRadius')"
        :min="10"
        :max="180"
      />
      <SettingSlider
        v-model="density"
        :label="t('queryDensity')"
        :min="1"
        :max="4"
      >
        {{ 96 * density * density }} {{ t('queryNodes') }}
      </SettingSlider>
    </SceneSettings>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :aria-pressed="moving"
        @click="moving = !moving"
      >
        {{ t('queryMove') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        @click="insert"
      >
        {{ t('queryAdd') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :disabled="!selected"
        @click="remove"
      >
        {{ t('queryRemove') }} #{{ selected }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      tabindex="0"
      role="group"
      :aria-label="t('spatial')"
      aria-describedby="scene-keys-help"
      @keydown="key"
      @pointermove="hover"
    >
      <svg
        ref="plot"
        viewBox="0 0 960 500"
        preserveAspectRatio="none"
        :class="{ moving }"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id="port-grid"
            :width="CELL"
            :height="CELL"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M64 0H0V64"
              stroke="#365368"
              fill="none"
              stroke-width="2"
            />
          </pattern>
        </defs>
        <rect
          width="960"
          height="500"
          fill="url(#port-grid)"
        />
        <rect
          :x="cursor.x - radius"
          :y="cursor.y - radius"
          :width="2 * radius"
          :height="2 * radius"
          fill="none"
          stroke="#6de8d4"
          opacity=".55"
          stroke-width="2"
        />
        <circle
          :cx="cursor.x"
          :cy="cursor.y"
          :r="radius"
          fill="#42dac41c"
          stroke="#6de8d4"
          stroke-width="2"
          stroke-dasharray="6 5"
        />
        <path
          :d="
            'M0 250H'
            + (target?.x ?? cursor.x) / 2
            + 'V'
            + (target?.y ?? cursor.y)
            + 'H'
            + (target?.x ?? cursor.x)
          "
          fill="none"
          :stroke="target ? '#ffca64' : '#9eafc0'"
          stroke-width="5"
        />
        <rect
          v-for="[id, p] in nodes"
          :key="id"
          v-bind="bounds(p)"
          rx="5"
          :fill="hits.candidates.has(id) ? '#62e2ce' : '#87a1b9'"
          :stroke="selected === id ? 'white' : 'none'"
          stroke-width="4"
        />
        <circle
          v-if="target"
          :cx="target.x"
          :cy="target.y"
          r="15"
          fill="#ffca64"
        />
        <path
          :transform="'translate(' + cursor.x + ' ' + cursor.y + ')'"
          d="M-15 0H15M0 -15V15"
          stroke="white"
          stroke-width="4"
        />
      </svg>
    </GestureSurface>
    <output class="results">
      {{ hits.count }} {{ t('queryNodes') }} · {{ t('queryHit') }}
      {{ hits.direct.length }} · {{ t('queryNearby') }}
      {{ hits.candidates.size }} · {{ t('querySnap') }}
      {{ hits.near ? '#' + hits.near : '—' }}
    </output>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        @click="compare"
      >
        {{ t('queryCompare') }}
      </PlaygroundButton>
      <code v-if="timings">{{ timings }}</code>
    </div>
  </div>
</template>
<style scoped>
svg {
  display: block;
  background: #102435;
  width: 100%;
  height: auto;
  aspect-ratio: 960/500;
  user-select: none;
  cursor: crosshair;
}
svg.moving {
  cursor: grab;
}
.results {
  display: block;
  background: #102435;
  color: #eefafa;
  padding: 10px 14px;
  font: 13px/1.65 monospace;
}
</style>
