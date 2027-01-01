<script setup lang="ts">
import {
  LucideEraser,
  LucidePenTool,
  LucideTrash2,
  LucideUndo2,
} from '@lucide/vue'
import { createSession, INPUT_TYPE } from 'one-touch/core'
import type { GestureFrame, Point } from 'one-touch/core'
import { hitTestStroke } from 'one-touch/ink'
import type { InkSample } from 'one-touch/ink'
import { resamplePath } from 'one-touch/path'
import { clamp } from 'one-touch/physics'
import { computed, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlayback } from '../composables/usePlayback'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { ARTWORK } from '../utils/artwork'
import PlaybackControls from './PlaybackControls.vue'
import { createInkSample, makeStroke, replayDrawing } from './strokes'
import type { Stroke } from './strokes'

/**
 * Hit radius in artboard units, also used to fill gaps between eraser samples.
 */
const ERASER_RADIUS = 22
/**
 * Retain recent edits without duplicating the underlying stroke geometry.
 */
const UNDO_LIMIT = 30
const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const strokes = shallowRef(createInkSample())
const history = shallowRef<Stroke[][]>([])
const brushWidth = shallowRef(24)
const erasing = shallowRef(false)
const cursor = shallowRef<Point>()
const preview = shallowRef<Stroke[]>()
const samples: InkSample[] = []
const duration = computed(() =>
  strokes.value.reduce((total, stroke) => total + stroke.duration, 0),
)
const playback = usePlayback(duration)
const visible = computed(
  () => preview.value ?? replayDrawing(strokes.value, playback.elapsed.value),
)
const gesture = createSession({
  mapPoint(point) {
    // Account for the margins around the centered SVG view box.
    const matrix = canvas.value?.getScreenCTM()

    return matrix
      ? new DOMPoint(point.x, point.y).matrixTransform(matrix.inverse())
      : point
  },
  onInput: handleInput,
})

function commit(next: Stroke[]) {
  history.value = [...history.value, strokes.value].slice(-UNDO_LIMIT)
  strokes.value = next
  playback.seek(duration.value)
}

function undo() {
  const previous = history.value.at(-1)

  if (previous) {
    strokes.value = previous
    history.value = history.value.slice(0, -1)
    playback.seek(duration.value)
  }
}

function erase(point: Point) {
  const path = cursor.value
    ? resamplePath([cursor.value, point], ERASER_RADIUS)
    : [point]

  cursor.value = point
  preview.value = preview.value?.filter(
    stroke =>
      !path.some(center => hitTestStroke(stroke.points, center, ERASER_RADIUS)),
  )
}

function draw(frame: GestureFrame) {
  const point = frame.points[0] ?? frame.changedPoints[0]

  if (!point) {
    return
  }

  if (erasing.value) {
    erase(point)

    return
  }

  samples.push({
    x: point.x,
    y: point.y,
    pressure: clamp(point.pressure ?? 0.5, 0, 1),
    time: frame.duration,
  })
  preview.value = [...strokes.value, makeStroke(samples, brushWidth.value)]
}

function handleInput(frame: GestureFrame) {
  if (frame.isFirst) {
    playback.seek(duration.value)
    preview.value = strokes.value
  }

  if (frame.type === INPUT_TYPE.cancel || frame.points.length > 1) {
    preview.value = undefined
  }

  if (preview.value) {
    draw(frame)

    if (frame.isLast && preview.value.length !== strokes.value.length) {
      commit(preview.value)
    }
  }

  if (!preview.value || frame.isLast) {
    preview.value = undefined
    cursor.value = undefined
    samples.length = 0
  }
}
</script>

<template>
  <div class="stage ink-stage">
    <div class="ink-toolbar flex items-center">
      <PlaygroundButton
        :icon="LucidePenTool"
        :aria-pressed="!erasing"
        :disabled="!!preview"
        @click="erasing = false"
        :title="t('brush')"
        :aria-label="t('brush')"
      />
      <PlaygroundButton
        :icon="LucideEraser"
        :aria-pressed="erasing"
        :disabled="!!preview"
        @click="erasing = true"
        :title="t('eraser')"
        :aria-label="t('eraser')"
      />
      <PlaygroundButton
        :icon="LucideUndo2"
        :disabled="!!preview || !history.length"
        @click="undo"
        :title="t('undoStroke')"
        :aria-label="t('undoStroke')"
      />
      <PlaygroundButton
        :icon="LucideTrash2"
        :disabled="!!preview || !strokes.length"
        @click="commit([])"
        :title="t('clearInk')"
        :aria-label="t('clearInk')"
      />
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      keyboard
      class="ink-surface artboard dotted cursor-crosshair select-none"
      role="group"
      tabindex="0"
      :aria-label="t('ink')"
      aria-describedby="scene-keys-help"
    >
      <svg
        ref="canvas"
        class="block w-full pointer-events-none"
        :viewBox="`0 0 ${ARTWORK.width} ${ARTWORK.height}`"
        aria-hidden="true"
      >
        <polygon
          v-for="(stroke, i) in visible"
          :key="i"
          :points="stroke.polygon"
          :fill="stroke.color"
          fill-rule="nonzero"
        />
        <circle
          v-if="cursor"
          :cx="cursor.x"
          :cy="cursor.y"
          :r="ERASER_RADIUS"
          fill="var(--vp-c-bg)"
          stroke="currentColor"
          stroke-width="2"
        />
      </svg>
    </GestureSurface>
    <PlaybackControls
      :playback="playback"
      :duration="duration"
    >
      <span role="status">{{ t('strokes')(strokes.length) }}</span>
    </PlaybackControls>
  </div>
  <SceneSettings>
    <SettingSlider
      v-model="brushWidth"
      :label="t('brushWidth')"
      :min="4"
      :max="60"
      :disabled="!!preview || erasing"
    >
      {{ brushWidth }} px
    </SettingSlider>
  </SceneSettings>
</template>

<style scoped>
.ink-stage {
  position: relative;
}
.ink-stage .ink-toolbar {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1;
  border: 1px solid var(--line);
  border-radius: 12px;
  box-shadow: 0 3px 12px #13254514;
  padding: 4px;
  gap: 3px;
  flex-wrap: nowrap;
}
.ink-toolbar button {
  min-width: 36px;
  min-height: 36px;
  color: inherit;
}
.ink-toolbar [aria-pressed='true'] {
  background: var(--vp-c-brand-soft);
  color: var(--accent);
}
.ink-stage .ink-surface {
  max-width: none;
  overflow: hidden;
  height: clamp(360px, calc(var(--available) - 240px), 850px);
}
.ink-surface svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}
@media (max-width: 1139px) {
  .ink-stage .ink-toolbar {
    top: auto;
    bottom: 80px;
  }
}
</style>
