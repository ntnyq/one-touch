<script setup lang="ts">
import { createSession, INPUT_TYPE } from 'one-touch/core'
import type { Point } from 'one-touch/core'
import {
  createExclusiveRule,
  createManager,
  createRaceRule,
  createSequenceRule,
  createSimultaneousRule,
} from 'one-touch/manager'
import { getDistance } from 'one-touch/math'
import { createPan, createSwipe } from 'one-touch/recognizers'
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { feedSample } from '../utils/feedSample'

/**
 * Raise the pan threshold above the swipe distance so a short flick skips pan.
 */
const PAN_DISTANCE_PX = 100
/**
 * Display displacement up to twice the pan threshold in CSS pixels.
 */
const RULER_WIDTH_PX = PAN_DISTANCE_PX * 2
/**
 * Identical recognizers run in four independent managers.
 */
const RULES = [
  createSimultaneousRule('pan', 'swipe'),
  createRaceRule('pan', 'swipe'),
  createExclusiveRule('swipe', 'pan'),
  createSequenceRule('pan', 'swipe'),
] as const
/**
 * Distance in CSS pixels and duration in milliseconds for repeatable comparisons.
 */
const EXAMPLES = [
  {
    label: 'longFlick',
    distance: 180,
    duration: 180,
  },
  {
    label: 'shortFlick',
    distance: 60,
    duration: 100,
  },
  {
    label: 'slowDrag',
    distance: 180,
    duration: 720,
  },
] as const
/**
 * Recognizer callbacks shown in delivery order.
 */
const EVENTS = ['panStart', 'panEnd', 'swipe'] as const

interface Delivery {
  event: (typeof EVENTS)[number]
  time: number
}

const { t } = usePlaygroundI18n()
const distance = shallowRef(0)
const elapsed = shallowRef(0)
const active = shallowRef(false)
const cancelled = shallowRef(false)
let origin: Point = {
  x: 0,
  y: 0,
}

const rows = RULES.map(rule => {
  const deliveries = shallowRef<Delivery[]>([])

  // Delivery can be delayed until a higher priority recognizer fails.
  function record(event: Delivery['event']) {
    deliveries.value = [
      ...deliveries.value,
      {
        event,
        time: elapsed.value,
      },
    ]
  }

  const manager = createManager({
    plugins: [
      createPan({
        threshold: PAN_DISTANCE_PX,
      }),
      createSwipe(),
    ],
    rules: [rule],
    onPanStart: () => record('panStart'),
    onPanEnd: () => record('panEnd'),
    onSwipe: () => record('swipe'),
  })

  return {
    mode: rule.mode,
    manager,
    deliveries,
  }
})

const gesture = createSession({
  onInput(frame) {
    if (frame.isFirst) {
      origin = frame.center
      cancelled.value = false
    }

    active.value = !frame.isLast
    elapsed.value = Math.round(frame.duration)
    distance.value = Math.round(getDistance(origin, frame.center))
    cancelled.value ||=
      frame.type === INPUT_TYPE.cancel || frame.points.length > 1

    for (const { manager, deliveries } of rows) {
      if (frame.isFirst || cancelled.value) {
        deliveries.value = []
      }

      if (cancelled.value) {
        manager.cancel()
      } else {
        manager.feed(frame)
      }
    }
  },
})

function runExample(example: (typeof EXAMPLES)[number]) {
  feedSample(
    gesture,
    [0, 0.2, 0.4, 0.6, 0.8, 1].map(progress => [
      {
        x: example.distance * progress,
        y: 0,
      },
    ]),
    example.duration,
  )
}

onMounted(() => runExample(EXAMPLES[0]))
onBeforeUnmount(() => {
  for (const { manager } of rows) {
    manager.destroy()
  }
})
</script>

<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <PlaygroundButton
        v-for="example in EXAMPLES"
        :key="example.label"
        class="action"
        :disabled="active"
        @click="runExample(example)"
      >
        {{ t(example.label) }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      keyboard
      tabindex="0"
      class="rules-surface dotted select-none cursor-ew-resize"
      role="group"
      :aria-label="t('rules')"
      aria-describedby="scene-keys-help"
    >
      <div class="flex items-center justify-between gap-2 tabular-nums">
        <strong>{{ cancelled ? t('cancelled') : t('dragHere') }}</strong>
        <span>{{ distance }} px · {{ elapsed }} ms</span>
      </div>
      <div class="ruler">
        <div
          :style="{ width: Math.min(distance / RULER_WIDTH_PX, 1) * 100 + '%' }"
        />
        <span>0</span>
        <span :style="{ left: (PAN_DISTANCE_PX / RULER_WIDTH_PX) * 100 + '%' }">
          pan · {{ PAN_DISTANCE_PX }} px
        </span>
        <span>{{ RULER_WIDTH_PX }}+</span>
      </div>
    </GestureSurface>
    <div
      class="outcomes"
      role="status"
    >
      <div
        v-for="row in rows"
        :key="row.mode"
        class="outcome"
      >
        <div>
          <strong>{{ t(row.mode) }}</strong>
          <p>{{ t(`${row.mode}Order`) }}</p>
        </div>
        <div class="events">
          <span
            v-for="item in row.deliveries.value"
            :key="item.event"
            :class="{ flick: item.event === 'swipe' }"
          >
            <code>{{ item.event }}</code>
            <small>{{ item.time }} ms</small>
          </span>
          <p v-if="!row.deliveries.value.length">
            {{ active ? '…' : t('none') }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rules-surface {
  padding: 22px clamp(14px, 4vw, 42px) 42px;
  border-block: 1px solid var(--line);
}
.ruler {
  margin: 28px 0 10px;
  height: 8px;
  border-radius: 4px;
  background: var(--grid);
  position: relative;
}
.ruler div {
  background: var(--accent);
  height: 100%;
  border-radius: inherit;
}
.ruler div:after {
  content: '';
  float: right;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--accent);
  border: 3px solid var(--vp-c-bg);
  box-shadow: 0 0 0 2px var(--accent);
  transform: translate(50%, -6px);
}
.ruler span {
  position: absolute;
  top: 18px;
  font-size: 13px;
}
.ruler span:nth-child(3) {
  transform: translateX(-50%);
  color: var(--accent);
  font-weight: 600;
}
.ruler span:last-child {
  right: 0;
}
.outcome {
  display: grid;
  grid-template-columns: minmax(142px, 30%) 1fr;
  align-items: center;
  padding: 17px clamp(14px, 3vw, 32px);
  gap: 10px;
}
.outcome + .outcome {
  border-top: 1px solid var(--line);
}
.outcome p {
  font-size: 13px;
}
.events {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  align-items: center;
  min-height: 54px;
}
.events span {
  display: grid;
  text-align: center;
  border-radius: 7px;
  padding: 4px;
  color: var(--accent);
  background: var(--vp-c-brand-soft);
}
.events .flick {
  color: var(--reference);
  background: color-mix(in srgb, var(--reference) 10%, var(--vp-c-bg));
}
.events code {
  font-size: 13px;
  font-weight: 600;
}
.events p {
  grid-column: 1/-1;
}
@media (max-width: 600px) {
  .outcome {
    grid-template-columns: 1fr;
    padding: 10px 12px;
    gap: 6px;
  }
  .outcome > div:first-child {
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .events {
    gap: 5px;
  }
  .events code {
    font-size: 12px;
  }
  .scene-controls {
    gap: 5px;
    padding-inline: 6px;
  }
}
</style>
