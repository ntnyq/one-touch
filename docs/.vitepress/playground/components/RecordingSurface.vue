<script setup lang="ts">
import {
  LucideCirclePlay,
  LucideFileUp,
  LucideKeyboard,
  LucideLightbulb,
  LucideMouse,
} from '@lucide/vue'
import { createGesture } from 'one-touch'
import { createRecorder } from 'one-touch/devtools'
import type { Recording } from 'one-touch/devtools'
import { shallowRef, useTemplateRef, watch } from 'vue'
import { mountSurface } from '../../../../examples/vanilla/mountSurface.ts'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { RECORDING_LIMIT } from '../constants/traceInspector'
import { bindLiveKeyboard } from '../utils/liveKeyboard'
import PlaygroundButton from './PlaygroundButton.vue'

const { t } = usePlaygroundI18n()
const emit = defineEmits<{
  record: [recording: Recording]
  sample: []
  importJson: []
  overflow: []
}>()
const surface = useTemplateRef<HTMLElement>('surface')
const contacts = shallowRef<{ x: number; y: number; id: number }[]>([])

watch(surface, (node, _, cleanup) => {
  if (!node) {
    return
  }

  const recorder = createRecorder()
  let count = 0
  const gesture = createGesture({
    onInput(frame) {
      if (frame.isFirst) {
        recorder.start()
        count = 0
      }

      const bounds = node.getBoundingClientRect()

      contacts.value = frame.points.map(({ id, x, y }) => ({
        id,
        x: x - bounds.left,
        y: y - bounds.top,
      }))
      count += frame.points.length + frame.changedPoints.length

      if (count > RECORDING_LIMIT) {
        recorder.stop()

        if (frame.isLast) {
          emit('overflow')
        }

        return
      }

      recorder.onInput(frame)

      if (frame.isLast) {
        const recording = recorder.stop()

        if (frame.type === 'end') {
          emit('record', recording)
        }
      }
    },
  })
  const dispose = mountSurface(node, gesture)
  const detach = bindLiveKeyboard(node, gesture)

  cleanup(() => {
    try {
      detach()
    } finally {
      dispose()
    }
  })
})
</script>
<template>
  <div class="record-stage dotted">
    <div
      class="capture-surface"
      ref="surface"
      role="group"
      tabindex="0"
      :aria-label="t('capture')"
      aria-describedby="record-keys"
    >
      <span
        class="contact"
        v-for="point in contacts"
        :key="point.id"
        :style="{ left: point.x + 'px', top: point.y + 'px' }"
      />
    </div>
    <div
      v-show="!contacts.length"
      class="capture-intro"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 380 154"
        fill="none"
      >
        <path
          d="M48 112C136 112 125 24 198 48S258 121 334 48"
          stroke="currentColor"
          stroke-width="4"
          stroke-linecap="round"
          stroke-dasharray="3 10"
        />
        <circle
          cx="48"
          cy="112"
          r="8"
          fill="var(--vp-c-bg)"
          stroke="currentColor"
          stroke-width="3"
        />
        <circle
          cx="334"
          cy="48"
          r="39"
          fill="currentColor"
          fill-opacity=".08"
          stroke="currentColor"
          stroke-opacity=".25"
        />
        <circle
          cx="334"
          cy="48"
          r="23"
          fill="currentColor"
          opacity=".18"
        />
        <circle
          cx="334"
          cy="48"
          r="12"
          fill="currentColor"
          stroke="white"
          stroke-width="3"
        />
      </svg>
      <h2>{{ t('capture') }}</h2>
      <p>{{ t('captureHint') }}</p>
      <div class="capture-actions">
        <PlaygroundButton
          class="action primary"
          :icon="LucideCirclePlay"
          @click="emit('sample')"
        >
          {{ t('sample') }}
        </PlaygroundButton>
        <PlaygroundButton
          class="action"
          :icon="LucideFileUp"
          @click="emit('importJson')"
        >
          {{ t('importJson') }}
        </PlaygroundButton>
      </div>
    </div>
    <div class="record-foot">
      <LucideMouse :size="17" />
      {{ t('inputHint') }}
      <details class="keyboard-help">
        <summary>
          <LucideKeyboard :size="17" />
          {{ t('keyboard') }}
        </summary>
        <p id="record-keys">{{ t('liveKeys') }}</p>
      </details>
    </div>
  </div>
  <div class="first-use">
    <LucideLightbulb :size="17" />
    <div>
      <strong>{{ t('intro') }}</strong>
      <p>{{ t('introHint') }}</p>
    </div>
  </div>
</template>
