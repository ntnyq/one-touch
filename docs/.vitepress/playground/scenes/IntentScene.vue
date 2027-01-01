<script setup lang="ts">
import type { GestureFrame } from 'one-touch/core'
import { inspectRecording } from 'one-touch/devtools'
import { createManager } from 'one-touch/manager'
import type { GestureEventMap } from 'one-touch/plugin'
import { createPan } from 'one-touch/recognizers'
import { computed, ref, shallowRef, onBeforeUnmount } from 'vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { sample } from './diagnostics/trace'
import TracePad from './diagnostics/TracePad.vue'

/**
 * Separate signed motion components so direction reversals cross the zero line.
 */
const SERIES = [
  ['velocity', 'meanVelocity', '#68e0bd'],
  ['instantaneousVelocity', 'instantVelocity', '#fabe63'],
  ['releaseVelocity', 'endVelocity', '#b7acfa'],
] as const

type Pan = GestureEventMap['pan']
const { t } = usePlaygroundI18n()
const recording = shallowRef(sample('traceReverse'))
const index = ref(recording.value.frames.length - 1)
const threshold = ref(8)
const axisThreshold = ref(0)
const lock = ref(false)
const component = ref<'x' | 'y'>('x')

function pan() {
  return createPan({
    threshold: threshold.value,
    axisThreshold: axisThreshold.value,
    shouldLockAxis: lock.value,
  })
}

type Reading = { time: number; event: Pan | undefined }
const live = shallowRef<Reading[]>()

function createLiveManager() {
  return createManager({
    plugins: [pan()],
    onPan(event) {
      latest = event
    },
  })
}

let latest: Pan | undefined
let manager: ReturnType<typeof createLiveManager> | undefined

function track(frame: GestureFrame) {
  if (frame.isFirst) {
    manager = createLiveManager()
    live.value = []
  }

  latest = undefined
  manager?.feed(frame)

  if (frame.isLast) {
    manager?.destroy()
    manager = undefined
    live.value = undefined
  } else {
    live.value = [
      ...(live.value ?? []),
      {
        time: frame.duration,
        event: latest,
      },
    ]
  }
}

onBeforeUnmount(() => manager?.destroy())
const data = computed(() => {
  if (live.value) {
    return live.value
  }

  const values: Pan[] = []

  function capture(event: Pan) {
    values.push(event)
  }

  const steps = inspectRecording(recording.value, options =>
    createManager({
      ...options,
      plugins: [pan()],
      onPan: capture,
      onPanEnd: capture,
    }),
  )
  let next = 0

  return steps.map(({ frame, entries }) => ({
    time: frame.timeStamp,
    event: entries.some(
      e => e.kind === 'event' && (e.event === 'pan' || e.event === 'panEnd'),
    )
      ? values[next++]
      : undefined,
  }))
})
const events = computed(() => data.value.map(row => row.event))
const position = computed(() =>
  live.value ? live.value.length - 1 : index.value,
)
const current = computed(() => events.value[position.value])
const activation = computed(() => events.value.findIndex(Boolean))
const peak = computed(() => {
  let limit = 0.1

  for (const event of events.value) {
    if (event) {
      for (const [key] of SERIES) {
        limit = Math.max(limit, Math.abs(event[key][component.value]))
      }
    }
  }

  return limit
})

function time(i: number) {
  const frames = data.value

  return (600 * (frames[i]?.time ?? 0)) / (frames.at(-1)?.time || 1)
}

const lines = computed(() =>
  SERIES.map(([key, label, color]) => ({
    key,
    label,
    color,
    points: events.value
      .map((e, i) =>
        e
          ? `${time(i)},${70 - (e[key][component.value] * 58) / peak.value}`
          : '',
      )
      .join(' '),
  })),
)
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <SettingSlider
        v-model="threshold"
        :label="t('benchThreshold')"
        :min="1"
        :max="100"
      >
        {{ threshold }} px
      </SettingSlider>
      <SettingSlider
        v-model="axisThreshold"
        :label="t('decideAxis')"
        :min="0"
        :max="100"
      >
        {{ axisThreshold }} px
      </SettingSlider>
      <label>
        <input
          type="checkbox"
          v-model="lock"
        />
        {{ t('lockPan') }}
      </label>
    </SceneSettings>
    <TracePad
      @frame="track"
      v-model="recording"
      v-model:index="index"
      :examples="['traceReverse', 'traceDiagonal', 'tracePause', 'traceSlow']"
    />
    <div class="intent-info">
      <PlaygroundButton
        v-for="axis in ['x', 'y'] as const"
        :key="axis"
        :aria-pressed="component === axis"
        @click="component = axis"
      >
        {{ axis.toUpperCase() }}
      </PlaygroundButton>
      <output>
        {{
          current?.isIntentional
            ? current.initialDirection
              + ' → '
              + current.direction
              + ' · '
              + current.axis
            : t('pending')
        }}
      </output>
      <span v-if="activation >= 0">
        {{ t('intentStart') }} #{{ activation + 1 }}
      </span>
    </div>
    <div class="plot">
      <svg
        viewBox="0 0 600 140"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect
          v-if="activation >= 0"
          :width="time(activation)"
          height="140"
          fill="#ffffff12"
        />
        <path
          d="M0 70H600M0 12H600M0 128H600"
          stroke="#658091"
          stroke-dasharray="5 5"
        />
        <path
          :d="'M' + time(position) + ' 0v140'"
          stroke="#ffffff"
          stroke-width="3"
        />
        <polyline
          v-for="line in lines"
          :key="line.key"
          :points="line.points"
          :stroke="line.color"
          fill="none"
          stroke-width="2.5"
          stroke-linejoin="round"
          vector-effect="non-scaling-stroke"
        />
      </svg>
      <div class="metrics">
        <div
          v-for="line in lines"
          :key="line.key"
          :style="{ color: line.color }"
        >
          {{ t(line.label) }}
          <b>{{ current?.[line.key][component].toFixed(3) ?? '—' }}</b>
        </div>
        <span>px/ms</span>
      </div>
    </div>
  </div>
</template>
<style scoped>
.intent-info,
.metrics {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  font-size: 13px;
  padding: 10px 14px;
}
.intent-info span {
  margin-left: auto;
}
.intent-info button[aria-pressed='true'] {
  background: var(--vp-c-brand-soft);
  border-color: currentColor;
}
.plot {
  background: #142a3d;
  color: white;
  padding: 6px 12px;
}
.plot svg {
  display: block;
  width: 100%;
  height: clamp(108px, 18dvh, 168px);
}
.metrics {
  justify-content: space-between;
  padding-inline: 0;
  font-size: 12px;
}
.metrics b {
  display: block;
  font: 600 15px/1.6 monospace;
}
</style>
