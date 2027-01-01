<script setup lang="ts">
import { LucidePlay } from '@lucide/vue'
import type { TouchPoint } from 'one-touch/core'
import { createManager } from 'one-touch/manager'
import {
  createEdgeSwipe,
  createFlick,
  createForcePress,
  createLongPressZoom,
  createMultiFingerSwipe,
  createMultiFingerTap,
  createMultiFingerTransform,
  createPanHold,
} from 'one-touch/recognizers'
import { computed, onBeforeUnmount, shallowRef } from 'vue'
import ContactPaths from '../components/ContactPaths.vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { useContactPlot } from '../composables/useContactPlot'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Select from '../ui/Select.vue'

const { t } = usePlaygroundI18n()
const { canvas, paths, active, elapsed, plot, mapPoint } = useContactPlot()
const sample = shallowRef(0)
const velocity = shallowRef(0.5)
const events = shallowRef<string[]>([])
const count = shallowRef(0)
const pressure = shallowRef(0)
const distance = shallowRef(0)
let origin: TouchPoint | undefined
const slow = shallowRef(false)
const speed = computed(() =>
  elapsed.value ? distance.value / elapsed.value : 0,
)
const output = computed(
  () =>
    events.value.join(' · ')
    || (slow.value ? t('labSlow') : '')
    || t(active.value || !paths.value.size ? 'labWaiting' : 'labMiss'),
)
const gesture = createManager({
  plugins: [
    createMultiFingerTransform(),
    createMultiFingerSwipe({
      pointers: 3,
    }),
    createMultiFingerTap({
      pointers: 3,
    }),
    createEdgeSwipe(),
    createFlick(),
    createForcePress(),
    createPanHold(),
    createLongPressZoom(),
  ],
  mapPoint,
  trace(entry) {
    if (entry.kind === 'input' && entry.isFirst) {
      events.value = []
      pressure.value = 0
      distance.value = 0
      slow.value = false
      origin = undefined
      count.value = 0
    }

    if (
      entry.kind === 'failure'
      && entry.plugin === 'flick'
      && entry.reason === 'Insufficient release speed'
    ) {
      slow.value = true
    }

    if (entry.kind === 'event') {
      count.value++

      if (!events.value.includes(entry.event)) {
        events.value = [...events.value, entry.event]
      }
    }
  },
  onInput(frame) {
    if (frame.isLast) {
      clearTimeout(timer)
    }

    plot(frame)
    origin ??= frame.points[0]
    const first = origin
    const current = frame.points.find(p => p.id === first?.id)

    if (first && current) {
      distance.value = Math.hypot(current.x - first.x, current.y - first.y)
    }

    for (const point of frame.points) {
      pressure.value = Math.max(pressure.value, point.pressure ?? 0)
    }
  },
})

function configure() {
  gesture.updateOptions({
    flick: {
      velocity: velocity.value,
    },
  })
}

let timer: ReturnType<typeof setTimeout> | undefined

onBeforeUnmount(() => clearTimeout(timer))

function contacts(
  kind: number,
  bounds: DOMRect,
  progress: number,
): TouchPoint[] {
  return Array.from(
    {
      length: kind <= 2 ? 3 : 1,
    },
    (_, id) => {
      const angle = (id * Math.PI * 2) / 3 + (kind === 0 ? progress * 1.2 : 0)
      const radius = kind === 0 ? 90 + 100 * progress : 115
      let x = [3, 6].includes(kind) ? 300 : 480
      let y = 250

      if (kind <= 2) {
        x += Math.cos(angle) * radius
        y += Math.sin(angle) * radius
      }

      if (kind === 4) {
        x = 5
      }

      if ([1, 3, 4, 6].includes(kind)) {
        x += progress * 180
      }

      if (kind === 7) {
        y -= progress * 140
      }

      return {
        id,
        x: bounds.left + (x * bounds.width) / 960,
        y: bounds.top + (y * bounds.height) / 500,
        pressure: kind === 5 ? 0.95 : 0.3,
      }
    },
  )
}

function run() {
  if (!canvas.value || active.value) {
    return
  }

  const bounds = canvas.value.getBoundingClientRect()
  const kind = sample.value
  const start = performance.now()

  function send(type: 'start' | 'move' | 'end', progress: number, ms: number) {
    const points = contacts(kind, bounds, progress)

    gesture.feed({
      type,
      points: type === 'end' ? [] : points,
      changedPoints: points,
      timeStamp: start + ms,
    })
  }

  function move() {
    if (!gesture.getState()) {
      return
    }

    const offset = kind === 7 ? 560 : 0

    for (let i = 1; i <= 12; i++) {
      send('move', i / 12, offset + i * 12)
    }

    if (kind === 6) {
      timer = setTimeout(() => {
        if (gesture.getState()) {
          send('end', 1, 720)
        }
      }, 720)
    } else {
      send('end', 1, offset + 144)
    }
  }

  send('start', 0, 0)

  if (kind === 7) {
    timer = setTimeout(move, 560)
  } else {
    move()
  }
}
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <Select
        v-model="sample"
        :disabled="active"
        :label="t('labInput')"
        :options="t('labKinds').map((label, value) => ({ label, value }))"
      />
      <PlaygroundButton
        class="action"
        :icon="LucidePlay"
        :disabled="active"
        @click="run"
      >
        {{ t('labSample') }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      keyboard
      tabindex="0"
      class="artboard advanced-pad select-none"
      role="group"
      :aria-label="t('advanced')"
      aria-describedby="scene-keys-help"
    >
      <svg
        ref="canvas"
        viewBox="0 0 960 500"
        aria-hidden="true"
        class="block w-full pointer-events-none"
      >
        <ContactPaths :paths="paths" />
        <rect
          width="20"
          height="500"
          fill="var(--accent)"
          opacity=".18"
        />
        <g
          v-if="!paths.size"
          fill="var(--accent)"
        >
          <circle
            v-for="i in 3"
            :key="i"
            :transform="'rotate(' + i * 120 + ' 480 250)'"
            cx="480"
            cy="98"
            r="32"
            fill-opacity=".14"
            stroke="currentColor"
            stroke-dasharray="6 5"
            stroke-width="3"
          />
        </g>
      </svg>
    </GestureSurface>
    <div class="scene-controls px-4 justify-between">
      <strong
        role="status"
        class="break-all"
        style="color: var(--accent)"
      >
        {{ output }}
      </strong>
      <span>
        {{ t('labContacts') }} {{ paths.size }} · {{ t('labEvents') }}
        {{ count }} · {{ elapsed }} ms
      </span>
    </div>
    <div class="scene-controls px-4">
      <SceneSettings>
        <SettingSlider
          v-model="velocity"
          :label="t('labSpeed')"
          :min="0.1"
          :max="3"
          :step="0.1"
          :disabled="active"
          @update:model-value="configure"
        >
          {{ velocity.toFixed(1) }}
        </SettingSlider>
      </SceneSettings>
      <span class="ml-auto">
        {{ t('labDistance') }} {{ distance.toFixed(0) }} · {{ t('labMotion') }}
        {{ speed.toFixed(2) }} / ms · {{ t('labPressure') }}
        {{ pressure.toFixed(2) }}
      </span>
    </div>
  </div>
</template>
