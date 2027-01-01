<script setup lang="ts">
import { Crosshair, Minus, Plus, RotateCw } from '@lucide/vue'
import { useEventListener } from '@vueuse/core'
import { createSession } from 'one-touch/core'
import { computed, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Switch from '../ui/Switch.vue'
import { getArrowDelta } from '../utils/keyboard'
import {
  ANCHORS,
  INITIAL,
  beginEdit,
  geometry,
  moveCard,
  resizeCard,
  rotateCard,
} from './editing/postcard'

const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const card = shallowRef(INITIAL)
const layout = computed(() => geometry(card.value))
const lock = shallowRef(false)
const snap = shallowRef(true)
const active = shallowRef(false)
let before = INITIAL
let edit: ReturnType<typeof beginEdit>
const gesture = createSession({
  mapPoint(point) {
    const matrix = canvas.value?.getScreenCTM()

    return matrix
      ? new DOMPoint(point.x, point.y).matrixTransform(matrix.inverse())
      : point
  },
  onInput(frame) {
    active.value = !frame.isLast

    if (frame.isFirst) {
      before = card.value
      edit = beginEdit(before, frame.center, lock.value, snap.value)
    }

    if (frame.type === 'cancel' || frame.points.length > 1) {
      card.value = before
      edit = undefined
    } else if (edit && frame.type !== 'start') {
      card.value = edit(frame.center)
    }

    if (frame.isLast) {
      edit = undefined
    }
  },
})

function centerPivot() {
  card.value = {
    ...card.value,
    pivot: INITIAL.pivot,
  }
}

function scale(factor: number) {
  const { width, height } = card.value

  card.value = resizeCard(
    card.value,
    {
      x: width * factor,
      y: height * factor,
    },
    true,
  )
}

function key(event: KeyboardEvent) {
  if (active.value || event.altKey || event.ctrlKey || event.metaKey) {
    return
  }

  const delta = getArrowDelta(event.key)

  if (delta) {
    const step = {
      x: delta.x / 2,
      y: delta.y / 2,
    }

    card.value = event.shiftKey
      ? resizeCard(card.value, step, lock.value)
      : moveCard(card.value, step, false)
  } else if (event.key === 'Home') {
    centerPivot()
  } else if (['[', ']'].includes(event.key)) {
    card.value = rotateCard(card.value, event.key === '[' ? -15 : 15)
  } else {
    return
  }

  event.preventDefault()
}

useEventListener('keydown', event => {
  if (event.key === 'Escape') {
    gesture.cancel()
  }
})
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <label class="flex items-center justify-between gap-4 py-2">
        {{ t('editLock') }}
        <Switch
          v-model="lock"
          :aria-label="t('editLock')"
        />
      </label>
      <label class="flex items-center justify-between gap-4 py-2">
        {{ t('editGuides') }}
        <Switch
          v-model="snap"
          :aria-label="t('editGuides')"
        />
      </label>
    </SceneSettings>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :disabled="active"
        :icon="Minus"
        :aria-label="t('editSmaller')"
        @click="scale(-0.1)"
      />
      <PlaygroundButton
        class="action"
        :disabled="active"
        :icon="Plus"
        :aria-label="t('editLarger')"
        @click="scale(0.1)"
      />
      <PlaygroundButton
        class="action"
        :disabled="active"
        :icon="RotateCw"
        :aria-label="t('editRotate')"
        @click="card = rotateCard(card, 15)"
      >
        15°
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :disabled="active"
        :icon="Crosshair"
        @click="centerPivot"
      >
        {{ t('editPivot') }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      role="group"
      tabindex="0"
      :aria-label="t('transform')"
      aria-describedby="scene-keys-help"
      class="editor select-none"
      @keydown="key"
    >
      <svg
        ref="canvas"
        viewBox="0 0 800 560"
        aria-hidden="true"
      >
        <g
          v-if="snap"
          fill="none"
          stroke-width="2"
          stroke="var(--grid)"
        >
          <path
            d="M400 0V560"
            :class="{ aligned: Math.abs(layout.center.x - 400) < 0.01 }"
          />
          <path
            d="M0 280H800"
            :class="{ aligned: Math.abs(layout.center.y - 280) < 0.01 }"
          />
          <g
            v-for="mark in ANCHORS"
            :key="mark.x + '-' + mark.y"
            :transform="'translate(' + mark.x + ' ' + mark.y + ')'"
          >
            <circle r="10" />
            <path d="M-16 0H16M0 -16V16" />
          </g>
        </g>
        <rect
          v-bind="layout.bounds"
          stroke="var(--muted)"
          stroke-width="2"
          stroke-dasharray="7 6"
          fill="none"
        />
        <g :transform="'matrix(' + card.matrix.join(' ') + ')'">
          <rect
            :width="card.width"
            :height="card.height"
            fill="white"
            stroke="var(--accent)"
            stroke-width="3"
          />
          <image
            href="/playground/coast.svg"
            x="9"
            y="9"
            :width="card.width - 18"
            :height="card.height - 18"
            preserveAspectRatio="xMidYMid slice"
          />
          <g
            stroke="var(--accent)"
            stroke-width="3"
            fill="var(--vp-c-bg)"
          >
            <line
              :x1="layout.knob.x"
              y1="0"
              :x2="layout.knob.x"
              :y2="layout.knob.y"
            />
            <circle
              :cx="layout.knob.x"
              :cy="layout.knob.y"
              r="15"
              class="turn"
            />
            <rect
              v-for="(h, i) in layout.handles"
              :key="i"
              :x="h.x - 9"
              :y="h.y - 9"
              width="18"
              height="18"
              rx="3"
              class="handle"
            />
          </g>
          <g
            :transform="'translate(' + layout.pin.x + ' ' + layout.pin.y + ')'"
            class="pin"
          >
            <circle
              r="13"
              fill="var(--copper)"
              stroke="white"
              stroke-width="3"
            />
            <path
              d="M-9 0H9M0 -9V9"
              stroke="white"
              stroke-width="3"
            />
          </g>
        </g>
      </svg>
    </GestureSurface>
    <div class="readout">
      <b>
        {{ t('editSize') }} {{ Math.round(card.width) }} ×
        {{ Math.round(card.height) }}
      </b>
      <span>{{ t('editAngle') }} {{ Math.round(card.angle) }}°</span>
      <span>
        {{ t('editBounds') }} {{ Math.round(layout.bounds.width) }} ×
        {{ Math.round(layout.bounds.height) }}
      </span>
      <code>
        {{ t('editMatrix') }} [{{
          card.matrix.map(v => Number(v.toFixed(2))).join(', ')
        }}]
      </code>
    </div>
  </div>
</template>
<style scoped>
.editor {
  background-color: var(--canvas);
  background-image: radial-gradient(var(--grid) 1px, transparent 1px);
  background-size: 18px 18px;
}
.editor svg {
  width: 100%;
  display: block;
  max-height: clamp(360px, 53vh, 620px);
  cursor: move;
}
.aligned {
  stroke: var(--reference);
  stroke-dasharray: 6 5;
}
.turn {
  cursor: grab;
}
.pin,
.handle {
  cursor: crosshair;
}
.readout {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 18px;
  padding: 12px 14px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.readout code {
  flex-basis: 100%;
  overflow-wrap: anywhere;
}
</style>
