<script setup lang="ts">
import { LucideMove, LucideScaling } from '@lucide/vue'
import { useEventListener } from '@vueuse/core'
import {
  createKeyboardDrag,
  createKeyboardResize,
} from 'one-touch/accessibility'
import type { Rect } from 'one-touch/math'
import { clamp } from 'one-touch/physics'
import { createImageCropPreset } from 'one-touch/presets'
import { computed, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { ARTWORK, mapArtworkPoint } from '../utils/artwork'
import { isPlainKey } from '../utils/keyboard'

/**
 * Keep a usable interior drag area on narrow screens, in source pixels.
 */
const MIN_SIZE = {
  width: 160,
  height: 160,
}
/**
 * Width of the inward handle hit area, in source pixels.
 */
const HANDLE_PX = 46
/**
 * Arrow key increment in source pixels.
 */
const STEP_PX = 10
/**
 * A free crop omits the aspect constraint entirely.
 */
const RATIOS = {
  free: undefined,
  '1:1': 1,
  '4:3': 4 / 3,
  '16:9': 16 / 9,
}
/**
 * Keyboard operations share the pointer selection and its constraints.
 */
const EDITORS = ['moveCrop', 'resizeCrop'] as const

type Editor = (typeof EDITORS)[number]

const { t } = usePlaygroundI18n()
const image = useTemplateRef<HTMLImageElement>('image')
const ratio = shallowRef<keyof typeof RATIOS>('free')
const selection = shallowRef<Rect>({
  x: 230,
  y: 60,
  width: 580,
  height: 380,
})
const editing = shallowRef<Editor>()
const revision = shallowRef(0)
const constraints = computed(() => {
  const aspectRatio = RATIOS[ratio.value]

  return {
    bounds: ARTWORK,
    minSize: MIN_SIZE,
    ...(aspectRatio !== undefined && {
      aspectRatio,
    }),
  }
})
const editors = computed(() => ({
  moveCrop: createKeyboardDrag(STEP_PX, constraints.value),
  resizeCrop: createKeyboardResize(STEP_PX, {
    ...constraints.value,
    edges: {
      right: true,
      bottom: true,
    },
  }),
}))
const gesture = shallowRef(createCrop())
const frameStyle = computed(() => {
  const { x, y, width, height } = selection.value

  return {
    left: `${(x / ARTWORK.width) * 100}%`,
    top: `${(y / ARTWORK.height) * 100}%`,
    width: `${(width / ARTWORK.width) * 100}%`,
    height: `${(height / ARTWORK.height) * 100}%`,
  }
})

function createCrop() {
  return createImageCropPreset(
    {
      ...constraints.value,
      initial: selection.value,
      handleSize: HANDLE_PX,
      render(rect) {
        selection.value = rect
      },
    },
    {
      mapPoint(point) {
        return image.value ? mapArtworkPoint(point, image.value) : point
      },
      onInput(frame) {
        if (frame.isFirst) {
          cancelEdit()
        }
      },
    },
  )
}

// The preset captures its starting rectangle. Replace it only after an external edit.
function commitSelection() {
  gesture.value = createCrop()
  revision.value++
}

function selectRatio(next: keyof typeof RATIOS) {
  gesture.value.cancel()
  cancelEdit()
  ratio.value = next
  const aspect = RATIOS[next]

  if (aspect) {
    const rect = selection.value
    const height = Math.max(
      MIN_SIZE.height,
      Math.min(rect.height, rect.width / aspect),
    )
    const width = height * aspect

    selection.value = {
      width,
      height,
      x: clamp(rect.x + (rect.width - width) / 2, 0, ARTWORK.width - width),
      y: clamp(rect.y + (rect.height - height) / 2, 0, ARTWORK.height - height),
    }
  }

  commitSelection()
}

function cancelEdit() {
  if (editing.value) {
    const change = editors.value[editing.value].cancel()

    if (change) {
      selection.value = change.initial
    }

    editing.value = undefined
  }
}

function toggleEdit(editor: Editor) {
  gesture.value.cancel()

  if (editing.value !== editor) {
    cancelEdit()
  }

  const change = editors.value[editor].handle('Enter', selection.value)

  if (change?.phase === 'start') {
    editing.value = editor
  } else if (change?.phase === 'commit') {
    editing.value = undefined
    commitSelection()
  }
}

function handleEditKey(event: KeyboardEvent) {
  if (!isPlainKey(event)) {
    return
  }

  if (event.key === 'Escape') {
    cancelEdit()
    gesture.value.cancel()
  } else if (editing.value && event.key.startsWith('Arrow')) {
    event.preventDefault()
    const change = editors.value[editing.value].handle(
      event.key,
      selection.value,
    )

    if (change) {
      selection.value = change.value
    }
  }
}

useEventListener('blur', cancelEdit)
</script>

<template>
  <div class="stage">
    <div
      class="scene-controls px-3"
      role="group"
      :aria-label="t('ratio')"
    >
      <strong class="mr-auto max-[520px]:hidden">{{ t('ratio') }}</strong>
      <PlaygroundButton
        v-for="(_, key) in RATIOS"
        :key="key"
        class="action"
        :aria-pressed="ratio === key"
        @click="selectRatio(key)"
      >
        {{ key === 'free' ? t('free') : key }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      class="crop-surface relative overflow-hidden select-none artboard"
      :key="revision"
      :gesture="gesture"
      action="none"
    >
      <img
        ref="image"
        class="block w-full pointer-events-none"
        src="/playground/coast.svg"
        :alt="t('coast')"
        width="960"
        height="500"
      />
      <div
        class="crop-frame"
        :style="frameStyle"
      >
        <i
          v-for="i in 4"
          :key="i"
        />
      </div>
    </GestureSurface>
    <div class="crop-result">
      <div class="crop-thumbnail">
        <svg
          :viewBox="`${selection.x} ${selection.y} ${selection.width} ${selection.height}`"
          role="img"
          :aria-label="t('cropResult')"
          :style="{ '--ratio': selection.width / selection.height }"
        >
          <image
            href="/playground/coast.svg"
            :width="ARTWORK.width"
            :height="ARTWORK.height"
          />
        </svg>
      </div>
      <div
        role="status"
        class="tabular-nums"
      >
        <strong>
          {{ Math.round(selection.width) }} ×
          {{ Math.round(selection.height) }} px
        </strong>
        <p>X {{ Math.round(selection.x) }}　Y {{ Math.round(selection.y) }}</p>
      </div>
      <div
        class="scene-controls"
        @keydown="handleEditKey"
      >
        <PlaygroundButton
          v-for="editor in EDITORS"
          :key="editor"
          class="action"
          :icon="editor === 'moveCrop' ? LucideMove : LucideScaling"
          :aria-pressed="editing === editor"
          aria-describedby="scene-keys-help"
          @click="toggleEdit(editor)"
          @blur="cancelEdit"
        >
          {{ t(editor) }}
        </PlaygroundButton>
      </div>
      <p
        v-if="editing"
        role="status"
        class="w-full text-right text-[13px]"
      >
        {{ t('adjustCrop') }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.crop-frame {
  position: absolute;
  display: grid;
  grid-template-columns: 1fr 1fr;
  justify-items: start;
  align-items: start;
  border: 2px solid white;
  box-shadow: 0 0 0 120vmax #11182c9c;
  cursor: move;
}
.crop-frame::before,
.crop-frame::after {
  position: absolute;
  content: '';
  inset: 0 33.33%;
  border-inline: 1px solid #ffffffb8;
}
.crop-frame::after {
  inset: 33.33% 0;
  border: 0;
  border-block: 1px solid #ffffffb8;
}
.crop-frame i {
  width: 16px;
  height: 16px;
  border: solid white;
  border-width: 4px 0 0 4px;
  cursor: nwse-resize;
}
.crop-frame i:nth-child(even) {
  justify-self: end;
  transform: scaleX(-1);
}
.crop-frame i:nth-child(n + 3) {
  align-self: end;
  scale: 1 -1;
}
.crop-frame i:nth-child(2),
.crop-frame i:nth-child(3) {
  cursor: nesw-resize;
}
.crop-result {
  display: flex;
  align-items: center;
  gap: 10px 20px;
  flex-wrap: wrap;
  padding: 14px;
}
.crop-thumbnail {
  height: 84px;
  width: min(34%, 180px);
  display: grid;
  place-items: center;
  background: var(--canvas);
  border-radius: 6px;
}
.crop-result svg {
  width: min(100%, calc(84px * var(--ratio)));
  aspect-ratio: var(--ratio);
  overflow: hidden;
}
.crop-result .scene-controls {
  padding: 0;
  margin-left: auto;
}
</style>
