<script setup lang="ts">
import { LucidePlay, LucidePointer } from '@lucide/vue'
import { createSession } from 'one-touch/core'
import type { TouchPoint, GestureFrame } from 'one-touch/core'
import { createManager } from 'one-touch/manager'
import { createTouchHandlers } from 'one-touch/miniprogram'
import { createNativeTouchHandlers } from 'one-touch/react-native'
import { createPan } from 'one-touch/recognizers'
import { onUnmounted, shallowRef } from 'vue'
import ContactPaths from '../components/ContactPaths.vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { useContactPlot } from '../composables/useContactPlot'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { feedSample } from '../utils/feedSample'

const METHODS = {
  start: 'onTouchStart',
  move: 'onTouchMove',
  end: 'onTouchEnd',
  cancel: 'onTouchCancel',
} as const
const { t } = usePlaygroundI18n()
const { canvas, paths, active, mapPoint, plot } = useContactPlot()
const frames = shallowRef(0)
const matching = shallowRef(true)

function platform(name: string, fields: string) {
  const events = shallowRef<string[]>([])
  const manager = createManager({
    plugins: [createPan()],
    trace(entry) {
      if (entry.kind === 'input' && entry.isFirst) {
        events.value = []
      }

      if (entry.kind === 'event' && events.value.at(-1) !== entry.event) {
        events.value = [...events.value.slice(-5), entry.event]
      }
    },
  })

  return {
    name,
    fields,
    events,
    manager,
  }
}

const web = platform(t('adapterWeb'), 'points · x, y')
const mini = platform(t('adapterMini'), 'touches · clientX, clientY')
const native = platform('React Native', 'nativeEvent.touches · pageX, pageY')
const platforms = [web, mini, native]
const miniHandlers = createTouchHandlers(mini.manager)
const nativeHandlers = createNativeTouchHandlers(native.manager)

function clientPoint({ x, y, id }: TouchPoint) {
  return {
    identifier: id,
    clientX: x,
    clientY: y,
  }
}

function nativePoint({ x, y, id }: TouchPoint) {
  return {
    identifier: String(id),
    pageX: x,
    pageY: y,
  }
}

function describe(frame?: GestureFrame) {
  if (!frame) {
    return '—'
  }

  return `${frame.type} · (${Math.round(frame.center.x)}, ${Math.round(
    frame.center.y,
  )}) · ${t('activeContacts')(frame.points.length)}`
}

const results = shallowRef<string[]>([])
const gesture = createSession({
  mapPoint,
  onInput(frame) {
    plot(frame)
    const { points, changedPoints, timeStamp, type } = frame
    const method = METHODS[type]
    const inputs = [
      web.manager.feed({
        points,
        changedPoints,
        timeStamp,
        type,
      }),
      miniHandlers[method]({
        timeStamp,
        touches: points.map(clientPoint),
        changedTouches: changedPoints.map(clientPoint),
      }),
      nativeHandlers[method]({
        nativeEvent: {
          timestamp: timeStamp,
          touches: points.map(nativePoint),
          changedTouches: changedPoints.map(nativePoint),
        },
      }),
    ]

    frames.value = frame.isFirst ? 1 : frames.value + 1
    results.value = inputs.map(describe)
    matching.value =
      (frame.isFirst || matching.value)
      && inputs.every(
        (input, i) =>
          input
          && input.type === type
          && input.points.length === points.length
          && input.center.x === frame.center.x
          && input.center.y === frame.center.y
          && platforms[i]?.events.value.join() === web.events.value.join(),
      )
  },
})

function sample(pair: boolean) {
  const steps = Array.from(
    {
      length: 17,
    },
    (_, i) => {
      const x = 160 + 40 * i
      const y = 210 + 88 * Math.cos((i * Math.PI) / 8)

      return pair
        ? [
            {
              x,
              y,
            },
            {
              x: x + 50,
              y: y + 100,
            },
          ]
        : [
            {
              x,
              y,
            },
          ]
    },
  )

  feedSample(gesture, steps, 320, canvas.value ?? undefined)
}

onUnmounted(() => {
  for (const item of platforms) {
    item.manager.destroy()
  }
})
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :icon="LucidePlay"
        :disabled="active"
        @click="sample(false)"
      >
        {{ t('labSample') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :icon="LucidePointer"
        :disabled="active"
        @click="sample(true)"
      >
        {{ t('adapterTwo') }}
      </PlaygroundButton>
      <span
        class="ml-auto"
        role="status"
      >
        {{
          frames
            ? t(matching ? 'adapterMatch' : 'adapterDiff')
            : t('labWaiting')
        }}
      </span>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      keyboard
      tabindex="0"
      class="artboard select-none"
      role="group"
      :aria-label="t('adapters')"
      aria-describedby="scene-keys-help"
    >
      <svg
        ref="canvas"
        viewBox="0 0 960 500"
        class="block w-full pointer-events-none"
        aria-hidden="true"
      >
        <ContactPaths :paths="paths" />
      </svg>
    </GestureSurface>
    <div
      class="readout"
      v-for="(item, i) in platforms"
      :key="item.name"
    >
      <strong>{{ item.name }}</strong>
      <span>{{ results[i] ?? '—' }}</span>
      <b>{{ item.events.value.join(' · ') || '—' }}</b>
    </div>
    <details class="p-3">
      <summary class="cursor-pointer">
        {{ t('adapterFields') }} · {{ t('adapterFrames') }} {{ frames }}
      </summary>
      <div
        v-for="item in platforms"
        :key="item.name"
      >
        {{ item.name }} ·
        <code>{{ item.fields }}</code>
      </div>
    </details>
  </div>
</template>
<style scoped>
.readout {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  padding: 9px 14px;
  font-variant-numeric: tabular-nums;
  border-bottom: 1px solid var(--grid);
  font-size: 13px;
}
.readout strong {
  min-width: 100px;
}
.readout b {
  margin-left: auto;
  color: var(--accent);
}
details {
  font-size: 13px;
  overflow-wrap: anywhere;
}
</style>
