<script setup lang="ts">
import { createSession, INPUT_TYPE } from 'one-touch/core'
import type { TouchPoint } from 'one-touch/core'
import { createRecorder } from 'one-touch/devtools'
import { bindHover } from 'one-touch/dom'
import {
  computed,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
  watchEffect,
} from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlayback } from '../composables/usePlayback'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { ARTWORK, mapArtworkPoint } from '../utils/artwork'
import { brush, paint, penSample } from './penBrush'
import PlaybackControls from './PlaybackControls.vue'

/**
 * Simulated pen axis ranges match Pointer Events units.
 */
const AXES = [
  ['pressure', 0, 1, 0.01],
  ['tiltX', -90, 90, 1],
  ['tiltY', -90, 90, 1],
  ['twist', 0, 359, 1],
  ['tangentialPressure', -1, 1, 0.01],
] as const
const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const recorder = createRecorder()
const frames = shallowRef(penSample())
const duration = computed(() => frames.value.at(-1)?.timeStamp ?? 0)
const playback = usePlayback(duration)
const controls = ref({
  pressure: 0.6,
  tiltX: 40,
  tiltY: 20,
  twist: 0,
  tangentialPressure: 0,
})
const simulate = ref(false)
const live = shallowRef<TouchPoint>()
const hover = shallowRef<TouchPoint>()
const lastSource = ref(
  'penExample' as 'penExample' | 'penHardware' | 'penModel',
)
const currentSource = ref<'penHardware' | 'penModel'>('penModel')
let last: TouchPoint | undefined

function enrich(point: TouchPoint): TouchPoint {
  if (point.pen && !simulate.value) {
    return point
  }

  const { pressure, ...pen } = controls.value

  return {
    ...point,
    pressure,
    pen,
  }
}

const replayed = shallowRef<TouchPoint>()
let drawn = 0
const reading = computed(() => live.value ?? hover.value ?? replayed.value)
const preview = computed(() => hover.value && brush(hover.value))

function clearPaper() {
  drawn = 0
  replayed.value = undefined
  const node = canvas.value
  const ctx = node?.getContext('2d')

  ctx?.clearRect(0, 0, ARTWORK.width, ARTWORK.height)
}

// Append during playback. Rebuild only after a backwards seek or a new stroke.
watchEffect(() => {
  if (live.value) {
    return
  }

  const ctx = canvas.value?.getContext('2d')

  if (ctx) {
    replayUntil(ctx, playback.elapsed.value)
  }
})

function replayUntil(ctx: CanvasRenderingContext2D, elapsed: number) {
  const recording = frames.value

  if ((recording[drawn - 1]?.timeStamp ?? 0) > elapsed) {
    clearPaper()
  }

  while (drawn < recording.length) {
    const frame = recording[drawn]

    if (!frame) {
      break
    }

    if (frame.timeStamp > elapsed) {
      break
    }

    const point = frame.points[0]

    if (point) {
      paint(ctx, point, replayed.value)
      replayed.value = point
    }

    drawn++
  }
}

function getSource(point?: TouchPoint) {
  return point?.pen && !simulate.value ? 'penHardware' : 'penModel'
}

function drawPoint(point?: TouchPoint) {
  if (point) {
    const ctx = canvas.value?.getContext('2d')

    if (ctx) {
      paint(ctx, point, last)
    }

    last = point
    live.value = point
  }
}

const gesture = createSession({
  mapPoint(point) {
    return canvas.value ? mapArtworkPoint(point, canvas.value) : point
  },
  onInput(frame) {
    if (frame.isFirst) {
      currentSource.value = getSource(frame.points[0])
      playback.pause()
      hover.value = undefined
      recorder.start()
      last = undefined
    }

    if (
      frame.type === INPUT_TYPE.cancel
      || frame.points.length > 1
      || (!frame.isFirst && !live.value)
    ) {
      recorder.stop()
      live.value = undefined

      return
    }

    if (frame.isFirst) {
      clearPaper()
    }

    const points = frame.points.map(enrich)

    recorder.onInput({
      ...frame,
      points,
      changedPoints: frame.changedPoints.map(enrich),
    })
    drawPoint(points[0])

    if (frame.isLast) {
      clearPaper()
      frames.value = recorder.stop().frames
      lastSource.value = getSource(frame.changedPoints[0])
      live.value = undefined
      playback.seek(duration.value)
    }
  },
})

watch(canvas, (node, _, cleanup) => {
  if (node) {
    cleanup(
      bindHover(node, inside => {
        if (!inside) {
          hover.value = undefined
        }
      }),
    )
  }
})

function move(event: PointerEvent) {
  if (
    !canvas.value
    || event.buttons
    || event.pointerType === 'touch'
    || live.value
  ) {
    return
  }

  const { tiltX, tiltY, twist, tangentialPressure } = event

  hover.value = enrich({
    ...mapArtworkPoint(
      {
        x: event.clientX,
        y: event.clientY,
      },
      canvas.value,
    ),
    id: event.pointerId,
    pressure: controls.value.pressure,
    ...(event.pointerType === 'pen'
      ? {
          pen: {
            tiltX,
            tiltY,
            twist,
            tangentialPressure,
          },
        }
      : {}),
  })
}

function sample() {
  gesture.cancel()
  lastSource.value = 'penExample'
  clearPaper()
  frames.value = penSample()
  playback.seek(duration.value)
  playback.restart()
}
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <label>
        <input
          type="checkbox"
          v-model="simulate"
        />
        {{ t('penOverride') }}
      </label>
      <SettingSlider
        v-for="[axis, min, max, step] in AXES"
        :key="axis"
        v-model="controls[axis]"
        :label="axis"
        :min="min"
        :max="max"
        :step="step"
      />
    </SceneSettings>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        @click="sample"
      >
        {{ t('penDemo') }}
      </PlaygroundButton>
      <span class="text-xs ml-auto">
        {{ t(live ? currentSource : lastSource) }}
      </span>
    </div>
    <GestureSurface
      class="paper"
      action="none"
      :gesture="gesture"
    >
      <canvas
        ref="canvas"
        :width="ARTWORK.width"
        :height="ARTWORK.height"
        @pointermove="move"
        :aria-label="t('stylus')"
        role="img"
      />
      <svg
        v-if="hover && preview"
        viewBox="0 0 960 500"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <ellipse
          :rx="preview.rx"
          :ry="preview.ry"
          :transform="
            'translate('
            + hover.x
            + ' '
            + hover.y
            + ') rotate('
            + (preview.angle * 180) / Math.PI
            + ')'
          "
          :fill="preview.color"
          opacity=".6"
        />
      </svg>
    </GestureSurface>
    <div class="axes">
      <div
        v-for="[axis, min, max] in AXES"
        :key="axis"
      >
        <span>{{ axis }}</span>
        <b>
          {{
            (axis === 'pressure'
              ? reading?.pressure
              : reading?.pen?.[axis]
            )?.toFixed(max === 1 ? 2 : 0) ?? '—'
          }}
        </b>
        <meter
          :aria-label="axis"
          :min="min"
          :max="max"
          :value="
            (axis === 'pressure' ? reading?.pressure : reading?.pen?.[axis])
            ?? 0
          "
        />
      </div>
    </div>
    <PlaybackControls
      :playback="playback"
      :duration="duration"
    />
  </div>
</template>
<style scoped>
.paper {
  position: relative;
  background: repeating-linear-gradient(#fffcf4 0 31px, #e1e7e7 31px 32px);
  cursor: crosshair;
  user-select: none;
}
canvas,
svg {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 960/500;
}
svg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.axes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 12px;
  background: var(--vp-c-bg-soft);
  font: 12px/1.5 monospace;
}
.axes div {
  flex: 1 0 auto;
  display: grid;
  grid-template-columns: auto auto;
  gap: 0 6px;
}
.axes b {
  text-align: right;
}
meter {
  width: 100%;
  min-width: 0;
  grid-column: 1/-1;
  height: 9px;
}
</style>
