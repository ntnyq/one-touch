<script setup lang="ts">
import { ChevronLeft, ChevronRight, Play, Pause } from '@lucide/vue'
import { useElementSize } from '@vueuse/core'
import { createSession, INPUT_TYPE } from 'one-touch/core'
import type { Point, GestureFrame } from 'one-touch/core'
import { createRecorder } from 'one-touch/devtools'
import type { Recording } from 'one-touch/devtools'
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import GestureSurface from '../../components/GestureSurface.vue'
import PlaygroundButton from '../../components/PlaygroundButton.vue'
import { usePlayback } from '../../composables/usePlayback'
import { usePlaygroundI18n } from '../../composables/usePlaygroundI18n'
import { sample } from './trace'
import type { Example } from './trace'

const emit = defineEmits<{ frame: [frame: GestureFrame] }>()
const recording = defineModel<Recording>({
  required: true,
})
const index = defineModel<number>('index', {
  required: true,
})

defineProps<{ examples: Example[] }>()
const { t } = usePlaygroundI18n()
const pad = useTemplateRef<HTMLElement>('pad')
const { width, height } = useElementSize(pad)
const frames = computed(() => recording.value.frames)
const duration = computed(() => frames.value.at(-1)?.timeStamp ?? 0)
const { elapsed, isActive, pause, play, seek } = usePlayback(duration)
const recorder = createRecorder()
const active = ref(false)
const trail = shallowRef<Point[]>([])
let invalid = false
const gesture = createSession({
  mapPoint(p) {
    const box = pad.value?.getBoundingClientRect()

    return box
      ? {
          x: p.x - box.left,
          y: p.y - box.top,
        }
      : p
  },
  onInput(frame) {
    if (frame.isFirst) {
      pause()
      active.value = true
      trail.value = []
      invalid = false
      recorder.start()
    }

    invalid ||= frame.points.length > 1 || frame.type === INPUT_TYPE.cancel
    recorder.onInput(frame)
    emit('frame', frame)
    trail.value = [...trail.value, frame.center]

    if (frame.isLast) {
      active.value = false
      const capture = recorder.stop()

      if (!invalid) {
        recording.value = capture
        index.value = capture.frames.length - 1
      }
    }
  },
})
const points = computed(() =>
  frames.value.flatMap(
    frame => frame.points[0] ?? frame.changedPoints[0] ?? [],
  ),
)
const path = computed(() => (active.value ? trail.value : points.value))
const cursor = computed(() =>
  active.value ? trail.value.at(-1) : path.value[index.value],
)

function line(data: readonly Point[]) {
  return data.map(p => `${p.x},${p.y}`).join(' ')
}

const viewBox = computed(() => {
  if (active.value) {
    return [0, 0, width.value || 1, height.value || 1].join(' ')
  }

  let x = 0
  let y = 0
  let right = 240
  let bottom = 140

  for (const p of points.value) {
    x = Math.min(x, p.x - 15)
    y = Math.min(y, p.y - 15)
    right = Math.max(right, p.x + 15)
    bottom = Math.max(bottom, p.y + 15)
  }

  return [x, y, right - x, bottom - y].join(' ')
})

function select(value: number) {
  pause()
  index.value = value
}

function run(example: Example) {
  gesture.cancel()
  const capture = sample(example)

  recording.value = capture
  select(capture.frames.length - 1)
}

function toggle() {
  if (isActive.value) {
    pause()

    return
  }

  const start = index.value === frames.value.length - 1 ? 0 : index.value

  seek(frames.value[start]?.timeStamp ?? 0)
  play()
}

watch(elapsed, time => {
  index.value = Math.max(
    0,
    frames.value.findLastIndex(frame => frame.timeStamp <= time),
  )
})
watch(index, () => {
  if (
    isActive.value
    && index.value
      !== frames.value.findLastIndex(frame => frame.timeStamp <= elapsed.value)
  ) {
    pause()
  }
})
</script>
<template>
  <div class="scene-controls px-3">
    <PlaygroundButton
      v-for="example in examples"
      :key="example"
      class="action"
      @click="run(example)"
    >
      {{ t(example) }}
    </PlaygroundButton>
    <slot />
  </div>
  <div
    ref="pad"
    class="trace-pad"
  >
    <GestureSurface
      class="h-full"
      :gesture="gesture"
      action="none"
    >
      <svg
        :viewBox="viewBox"
        :preserveAspectRatio="active ? 'none' : 'xMidYMid meet'"
        aria-hidden="true"
      >
        <polyline
          :points="line(path)"
          stroke="#517489"
          stroke-width="3"
          fill="none"
          vector-effect="non-scaling-stroke"
        />
        <polyline
          :points="line(active ? path : path.slice(0, index + 1))"
          stroke="#60dfc3"
          stroke-width="4"
          fill="none"
          vector-effect="non-scaling-stroke"
        />
        <circle
          v-if="cursor"
          :cx="cursor.x"
          :cy="cursor.y"
          r="5"
          fill="#ffc468"
          stroke="#132d42"
          stroke-width="1"
        />
      </svg>
    </GestureSurface>
    <span>{{ active ? t('traceLive') : t('traceDraw') }}</span>
  </div>
  <div class="transport">
    <PlaygroundButton
      :icon="isActive ? Pause : Play"
      :aria-label="t(isActive ? 'pause' : 'play')"
      :disabled="active || !duration"
      @click="toggle"
    />
    <PlaygroundButton
      :icon="ChevronLeft"
      :aria-label="t('tracePrev')"
      :disabled="active || !index"
      @click="select(index - 1)"
    />
    <input
      type="range"
      :aria-label="t('currentFrame')"
      :min="0"
      :max="frames.length - 1"
      :value="index"
      :disabled="active"
      @input="select(($event.target as HTMLInputElement).valueAsNumber)"
    />
    <PlaygroundButton
      :icon="ChevronRight"
      :aria-label="t('nextFrame')"
      :disabled="active || index >= frames.length - 1"
      @click="select(index + 1)"
    />
    <code>
      {{ index + 1 }}/{{ frames.length }} ·
      {{ Math.round(frames[index]?.timeStamp ?? 0) }} ms
    </code>
  </div>
</template>
<style scoped>
.trace-pad {
  position: relative;
  background:
    radial-gradient(#345065 1px, transparent 1px) center/18px 18px,
    #122b3e;
  cursor: crosshair;
  user-select: none;
  height: clamp(140px, 22dvh, 235px);
}
.trace-pad svg {
  display: block;
  width: 100%;
  height: 100%;
}
.trace-pad span {
  position: absolute;
  bottom: 6px;
  right: 12px;
  color: #e5f3fc;
  font-size: 12px;
  pointer-events: none;
}
.transport {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 10px 12px;
  font-size: 12px;
  background: var(--vp-c-bg-soft);
}
.transport input {
  flex: 1;
  min-width: 64px;
  width: 0;
  accent-color: var(--vp-c-brand-1);
}
.transport button {
  padding: 6px;
}
.transport code {
  margin-left: auto;
}
</style>
