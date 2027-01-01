<script setup lang="ts">
import { useElementSize, useRafFn } from '@vueuse/core'
import { createSession, INPUT_TYPE } from 'one-touch/core'
import type { Point } from 'one-touch/core'
import { createAutoScroll } from 'one-touch/interactions'
import { clamp } from 'one-touch/physics'
import { computed, ref, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { getArrowDelta, isPlainKey } from '../utils/keyboard'

/**
 * Card dimensions in world coordinates, shared by rendering and hit testing.
 */
const CARD = {
  width: 100,
  height: 70,
}
/**
 * Ignore long gaps after browser throttling.
 */
const MAX_DELTA_MS = 48
const { t } = usePlaygroundI18n()
const host = useTemplateRef<HTMLElement>('host')
const { width, height } = useElementSize(host)
const center = ref({
  x: 0,
  y: 0,
})
const scale = ref(1)
const threshold = ref(55)
const maxSpeed = ref(480)
const acceleration = ref(2)
const cards = ref([
  {
    x: -120,
    y: -84,
  },
  {
    x: 0,
    y: 0,
  },
  {
    x: 120,
    y: 84,
  },
  {
    x: 340,
    y: -110,
  },
  {
    x: -340,
    y: 128,
  },
])
const selected = ref(1)
const dragging = ref(false)
const velocity = ref({
  x: 0,
  y: 0,
})
const scroll = computed(() =>
  createAutoScroll({
    threshold: threshold.value,
    maxSpeed: maxSpeed.value,
    acceleration: acceleration.value,
  }),
)
const viewport = computed(() => ({
  x: center.value.x - width.value / 2 / scale.value,
  y: center.value.y - height.value / 2 / scale.value,
  width: width.value / scale.value,
  height: height.value / scale.value,
}))
const overview = computed(() => {
  const rect = viewport.value
  const xs = cards.value.map(p => p.x)
  const ys = cards.value.map(p => p.y)
  const left = Math.min(rect.x, ...xs) - 80
  const top = Math.min(rect.y, ...ys) - 80

  return [
    left,
    top,
    Math.max(rect.x + rect.width, ...xs) - left + 80,
    Math.max(rect.y + rect.height, ...ys) - top + 80,
  ].join(' ')
})

function world(p: Point) {
  return {
    x: viewport.value.x + p.x / scale.value,
    y: viewport.value.y + p.y / scale.value,
  }
}

let origin = center.value
let initial = center.value
let pointer = center.value
let start = center.value

function update() {
  const x = (pointer.x - start.x) / scale.value
  const y = (pointer.y - start.y) / scale.value

  if (dragging.value) {
    cards.value[selected.value] = {
      x: initial.x + x + (center.value.x - origin.x),
      y: initial.y + y + (center.value.y - origin.y),
    }
  } else {
    center.value = {
      x: origin.x - x,
      y: origin.y - y,
    }
  }
}

const { pause, resume } = useRafFn(
  ({ delta }) => {
    const dt = Math.min(delta, MAX_DELTA_MS)

    if (!dt) {
      return
    }

    const step = scroll.value(
      {
        x: 0,
        y: 0,
        width: width.value,
        height: height.value,
      },
      pointer,
      dt,
    )

    velocity.value = {
      x: Math.round((step.x * 1000) / dt),
      y: Math.round((step.y * 1000) / dt),
    }

    if (!step.x && !step.y) {
      return
    }

    center.value = {
      x: center.value.x + step.x / scale.value,
      y: center.value.y + step.y / scale.value,
    }
    update()
  },
  {
    immediate: false,
  },
)

function stop(cancel: boolean) {
  pause()

  if (cancel) {
    center.value = origin

    if (dragging.value) {
      cards.value[selected.value] = initial
    }
  }

  dragging.value = false
  velocity.value = {
    x: 0,
    y: 0,
  }
}

let interrupted = false
const gesture = createSession({
  mapPoint(p) {
    const rect = host.value?.getBoundingClientRect()

    return rect
      ? {
          x: p.x - rect.left,
          y: p.y - rect.top,
        }
      : p
  },
  onInput(frame) {
    if (frame.isFirst) {
      interrupted = false
      origin = center.value
      start = frame.center
      const p = world(start)
      const hit = cards.value.findLastIndex(
        card =>
          Math.abs(card.x - p.x) <= CARD.width / 2
          && Math.abs(card.y - p.y) <= CARD.height / 2,
      )
      const item = cards.value[hit]

      if (item) {
        selected.value = hit
        initial = item
        dragging.value = true
        pointer = start
        resume()
      }
    }

    if (interrupted) {
      return
    }

    if (frame.points.length > 1 || frame.type === INPUT_TYPE.cancel) {
      interrupted = true
      stop(true)

      return
    }

    pointer = frame.center
    update()

    if (frame.isLast) {
      stop(false)
    }
  },
})

function zoom(factor: number) {
  gesture.cancel()
  scale.value = clamp(scale.value * factor, 0.5, 2)
}

function home() {
  gesture.cancel()
  center.value = {
    x: 0,
    y: 0,
  }
  scale.value = 1
}

function key(event: KeyboardEvent) {
  if (!isPlainKey(event)) {
    return
  }

  const delta = getArrowDelta(event.key)

  if (delta && !gesture.getState()) {
    center.value = {
      x: center.value.x + delta.x / scale.value,
      y: center.value.y + delta.y / scale.value,
    }
  } else if (event.key === 'Home') {
    home()
  } else if (event.key === 'Escape') {
    gesture.cancel()
  } else {
    return
  }

  event.preventDefault()
}
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <SettingSlider
        v-model="threshold"
        :label="t('edgeBand')"
        :min="20"
        :max="120"
      >
        {{ threshold }} px
      </SettingSlider>
      <SettingSlider
        v-model="maxSpeed"
        :label="t('boardSpeed')"
        :min="100"
        :max="1200"
        :step="20"
      >
        {{ maxSpeed }} px/s
      </SettingSlider>
      <SettingSlider
        v-model="acceleration"
        :label="t('boardCurve')"
        :min="0.5"
        :max="4"
        :step="0.25"
      />
    </SceneSettings>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :aria-label="t('zoomLess')"
        :disabled="scale <= 0.5"
        @click="zoom(0.5)"
      >
        −
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        @click="home"
      >
        {{ t('boardHome') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :aria-label="t('zoomMore')"
        :disabled="scale >= 2"
        @click="zoom(2)"
      >
        +
      </PlaygroundButton>
      <code class="ml-auto">{{ scale * 100 }}%</code>
    </div>
    <div
      ref="host"
      class="plane"
    >
      <GestureSurface
        :gesture="gesture"
        action="none"
        class="field"
        role="group"
        tabindex="0"
        :aria-label="t('infinite')"
        aria-describedby="scene-keys-help"
        @keydown="key"
        :style="{
          backgroundSize: 32 * scale + 'px ' + 32 * scale + 'px',
          backgroundPosition:
            -viewport.x * scale + 'px ' + -viewport.y * scale + 'px',
        }"
      >
        <div
          v-if="dragging"
          class="margin-band"
          :style="{
            inset: Math.min(threshold, width / 2) + 'px',
            top: Math.min(threshold, height / 2) + 'px',
            bottom: Math.min(threshold, height / 2) + 'px',
          }"
        ></div>
        <div
          class="world"
          :style="{
            transform:
              'scale('
              + scale
              + ') translate('
              + -viewport.x
              + 'px,'
              + -viewport.y
              + 'px)',
          }"
        >
          <div
            v-for="(card, i) in cards"
            :key="i"
            class="note"
            :class="{ chosen: selected === i }"
            :style="{
              left: card.x + 'px',
              top: card.y + 'px',
              width: CARD.width + 'px',
              height: CARD.height + 'px',
            }"
          >
            <b>0{{ i + 1 }}</b>
            <span>{{ Math.round(card.x) }}, {{ Math.round(card.y) }}</span>
          </div>
        </div>
        <svg
          class="overview"
          :viewBox="overview"
          aria-hidden="true"
        >
          <rect
            v-bind="viewport"
            fill="#4caaaf33"
            stroke="#74e6dc"
            stroke-width="2"
            vector-effect="non-scaling-stroke"
          />
          <circle
            v-for="(p, i) in cards"
            :key="i"
            :cx="p.x"
            :cy="p.y"
            r="24"
            :fill="selected === i ? '#ffcc69' : '#fff'"
          />
        </svg>
      </GestureSurface>
    </div>
    <div class="coordinates">
      <span>
        {{ t('boardCenter') }} {{ Math.round(center.x) }},
        {{ Math.round(center.y) }}
      </span>
      <output>{{ velocity.x }}, {{ velocity.y }} px/s</output>
    </div>
  </div>
</template>
<style scoped>
.plane {
  height: clamp(320px, 52dvh, 620px);
}
.field {
  height: 100%;
  position: relative;
  overflow: hidden;
  user-select: none;
  background: radial-gradient(
      circle at 1px 1px,
      var(--vp-c-text-3) 1px,
      transparent 1.5px
    )
    var(--vp-c-bg-soft);
  cursor: grab;
}
.world {
  transform-origin: 0 0;
}
.margin-band {
  position: absolute;
  box-shadow: 0 0 0 180px #15b89629;
  border: 1px dashed #119b87;
  pointer-events: none;
}
.note {
  background: #f9db8b;
  color: #2b3034;
  position: absolute;
  transform: translate(-50%, -50%);
  box-shadow: 0 4px 8px #15191920;
  border-radius: 3px 3px 14px;
  padding: 9px 12px;
  display: grid;
  line-height: 1.3;
}
.note:nth-child(3n + 1) {
  background: #acddcb;
}
.note:nth-child(3n) {
  background: #fac0a6;
}
.note b {
  font-size: 21px;
}
.note span {
  color: #243337;
  font: 12px monospace;
}
.chosen {
  outline: 2px solid #137c70;
  outline-offset: 3px;
}
.field:active {
  cursor: grabbing;
}
.overview {
  pointer-events: none;
  position: absolute;
  bottom: 6px;
  right: 10px;
  width: clamp(86px, 19%, 155px);
  height: 18%;
  background: #182d3bea;
  border-radius: 8px;
  padding: 6px;
}
.coordinates {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  padding: 12px 16px;
  font: 12px/1.6 monospace;
}
</style>
