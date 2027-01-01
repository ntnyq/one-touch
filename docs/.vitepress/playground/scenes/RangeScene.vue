<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { createSession } from 'one-touch/core'
import { createRange } from 'one-touch/interactions'
import { computed, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Select from '../ui/Select.vue'
import { isPlainKey } from '../utils/keyboard'

/**
 * Sample boardings per hour, starting at midnight.
 */
const COUNTS = [
  9, 5, 3, 7, 18, 46, 95, 178, 220, 148, 102, 98, 117, 109, 93, 116, 158, 212,
  197, 136, 103, 68, 47, 23,
]
const HOURS = COUNTS.length
const PEAK = Math.max(...COUNTS)
const HANDLES = [0, 1] as const

type Thumb = (typeof HANDLES)[number]
type Interval = [number, number]
const { t } = usePlaygroundI18n()
const chart = useTemplateRef<HTMLElement>('chart')
const interval = shallowRef<Interval>([7, 10])
const step = shallowRef(1)
const range = computed(() =>
  createRange({
    min: 0,
    max: HOURS,
    step: step.value,
  }),
)
const total = computed(() =>
  COUNTS.slice(...interval.value).reduce((a, b) => a + b, 0),
)
const owners = new Map<number, Thumb>()
let before = interval.value
const active = shallowRef(false)

function time(hour: number) {
  return `${String(hour).padStart(2, '0')}:00`
}

function adjust(index: Thumb, hour: number) {
  interval.value = range.value(interval.value, hour / HOURS, index)
}

function claim(id: number, hour: number, upper: boolean) {
  if (owners.size >= 2) {
    return
  }

  const [low, high] = interval.value
  const nearOverlap = low === high && Math.abs(hour - low) < 0.5
  const start = nearOverlap ? upper : hour < (low + high) / 2
  let thumb: Thumb = start ? 0 : 1

  if ([...owners.values()].includes(thumb)) {
    thumb = thumb === 0 ? 1 : 0
  }

  owners.set(id, thumb)
}

const gesture = createSession({
  onInput(frame) {
    const bounds = chart.value?.getBoundingClientRect()

    if (!bounds) {
      return
    }

    if (frame.isFirst) {
      before = interval.value
    }

    active.value = !frame.isLast

    if (frame.type === 'cancel') {
      interval.value = before
      owners.clear()

      return
    }

    for (const point of frame.changedPoints) {
      const hour = (HOURS * (point.x - bounds.left)) / bounds.width

      if (frame.type === 'start') {
        claim(point.id, hour, point.y < bounds.top + bounds.height / 2)
      }

      const index = owners.get(point.id)

      if (index !== undefined) {
        adjust(index, hour)
      }

      if (frame.type === 'end') {
        owners.delete(point.id)
      }
    }

    if (frame.isLast) {
      owners.clear()
    }
  },
})

useEventListener('keydown', event => {
  if (active.value && event.key === 'Escape') {
    gesture.cancel()
  }
})

function key(event: KeyboardEvent, index: Thumb) {
  if (!isPlainKey(event) || active.value) {
    return
  }

  const value = interval.value[index]
  const values: Record<string, number> = {
    ArrowLeft: value - step.value,
    ArrowDown: value - step.value,
    ArrowRight: value + step.value,
    ArrowUp: value + step.value,
    Home: 0,
    End: HOURS,
  }
  const next = values[event.key]

  if (next !== undefined) {
    event.preventDefault()
    adjust(index, next)
  }
}

function setStep(size: number) {
  step.value = size
  const [start, end] = interval.value

  interval.value = [
    range.value(start, start / HOURS),
    range.value(end, end / HOURS),
  ]
}
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-4 justify-between">
      <strong>{{ time(interval[0]) }} – {{ time(interval[1]) }}</strong>
      <span role="status">
        {{ t('rangeCount') }} ·
        <b>{{ total }}</b>
      </span>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="pan-y"
      class="time-chart select-none"
    >
      <div
        ref="chart"
        class="bars"
      >
        <div
          v-for="(count, i) in COUNTS"
          :key="i"
          :style="{ height: (count / PEAK) * 90 + '%' }"
          :class="{ included: i >= interval[0] && i < interval[1] }"
        />
        <div
          class="band"
          :style="{
            left: (interval[0] / HOURS) * 100 + '%',
            right: ((HOURS - interval[1]) / HOURS) * 100 + '%',
          }"
        />
        <span
          v-for="index in HANDLES"
          :key="index"
          role="slider"
          tabindex="0"
          :aria-label="t(index ? 'rangeEnd' : 'rangeStart')"
          :aria-valuemin="index ? interval[0] : 0"
          :aria-valuemax="index ? HOURS : interval[1]"
          :aria-valuenow="interval[index]"
          :aria-valuetext="time(interval[index])"
          class="thumb"
          :style="{ left: (interval[index] / HOURS) * 100 + '%' }"
          @keydown="key($event, index)"
        >
          <i />
        </span>
      </div>
      <div
        class="hours"
        aria-hidden="true"
      >
        <span
          v-for="hour in [0, 6, 12, 18, 24]"
          :key="hour"
        >
          {{ time(hour) }}
        </span>
      </div>
    </GestureSurface>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :disabled="active"
        @click="interval = [0, HOURS]"
      >
        {{ t('rangeDay') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :disabled="active"
        @click="
          step = 1;
          interval = [7, 10]
        "
      >
        {{ t('rangePeak') }}
      </PlaygroundButton>
      <div class="ml-auto">
        {{ t('rangeStep') }}
        <Select
          :model-value="step"
          :disabled="active"
          :label="t('rangeStep')"
          :options="[1, 2].map(value => ({ label: value + ' h', value }))"
          @update:model-value="setStep"
        />
      </div>
    </div>
  </div>
</template>
<style scoped>
.time-chart {
  background: var(--canvas);
  padding: 26px 26px 12px;
  cursor: ew-resize;
}
.bars {
  position: relative;
  display: flex;
  align-items: end;
  height: clamp(170px, 32vh, 330px);
  gap: clamp(2px, 0.42vw, 7px);
  background: repeating-linear-gradient(
    to top,
    var(--grid) 0 1px,
    transparent 1px 25%
  );
}
.bars > div:not(.band) {
  flex: 1;
  min-height: 3px;
  background: var(--grid);
  border-radius: 4px 4px 0 0;
}
.bars > div.included {
  background: var(--reference);
}
.band {
  position: absolute;
  inset-block: 0;
  background: var(--vp-c-brand-soft);
}
.thumb {
  position: absolute;
  inset-block: 0;
  width: 3px;
  translate: -50%;
  background: var(--accent);
}
.thumb i {
  position: absolute;
  top: 29%;
  left: 50%;
  translate: -50% -50%;
  width: 23px;
  height: 42px;
  border-radius: 8px;
  background: var(--accent);
  border: 2px solid var(--vp-c-bg);
}
.thumb:last-child i {
  top: 70%;
}
.thumb i:after {
  content: '';
  position: absolute;
  inset: 11px 7px;
  border-inline: 1px solid var(--vp-c-bg);
}
.thumb:focus-visible i {
  outline: 3px solid var(--vp-c-text-1);
  outline-offset: 3px;
}
.hours {
  display: flex;
  justify-content: space-between;
  font-variant-numeric: tabular-nums;
  margin: 12px -15px 0;
  font-size: 12px;
}
</style>
