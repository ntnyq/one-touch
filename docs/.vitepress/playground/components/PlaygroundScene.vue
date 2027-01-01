<script setup lang="ts">
import {
  LucideArrowLeft,
  LucideArrowRight,
  LucideChevronDown,
  LucideChevronUp,
  LucideMinus,
  LucidePlus,
} from '@lucide/vue'
import { refDebounced } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { useSceneGestures } from '../composables/useSceneGestures'
import {
  DRAWER_COLORS,
  DRAWER_HEIGHT,
  GALLERY_IMAGE_NAMES,
} from '../constants/playgroundScenes'
import type { GalleryImage, PlaygroundSceneKey } from '../types/playground'
import {
  getArrowDelta,
  getNavigationIndex,
  isPlainKey,
} from '../utils/keyboard'
import GestureSurface from './GestureSurface.vue'
import PlaygroundButton from './PlaygroundButton.vue'
import SavedImageList from './SavedImageList.vue'

const { t } = usePlaygroundI18n()
const { mode: sceneKey } = defineProps<{
  mode: PlaygroundSceneKey
}>()
const stageRef = useTemplateRef<HTMLDivElement>('stage')
const {
  previewController,
  previewTransform,
  trackController,
  isDragging,
  trackPosition,
  settledIndex,
} = useSceneGestures(sceneKey, stageRef)
/**
 * Keep the original index as the row identity after deletion.
 */
const galleryImages = computed<GalleryImage[]>(() =>
  GALLERY_IMAGE_NAMES.map((imageName, id) => ({
    id,
    title: t(imageName),
    src: `/playground/${imageName}.svg`,
  })),
)

const previewStatus = refDebounced(
  computed(() => {
    const { scale, x, y } = previewTransform.value

    return `${Math.round(scale * 100)}% · X ${Math.round(x)} px · Y ${Math.round(y)} px`
  }),
  250,
)

function handlePreviewKey(event: KeyboardEvent) {
  if (!previewController || !isPlainKey(event)) {
    return
  }

  const { key } = event
  const { scale } = previewTransform.value
  const delta = getArrowDelta(key)

  if (delta && scale > 1) {
    previewController.gesture.cancel()
    previewController.translate(delta)
  } else if (key === '+' || key === '=') {
    previewController.resize(scale + 0.5)
  } else if (key === '-') {
    previewController.resize(scale - 0.5)
  } else if (key === '0') {
    previewController.resize(1)
  } else {
    return
  }

  event.preventDefault()
}

function handleCarouselKey(event: KeyboardEvent) {
  if (!isPlainKey(event)) {
    return
  }

  const next = getNavigationIndex(
    event.key,
    settledIndex.value,
    galleryImages.value.length - 1,
  )

  if (next !== undefined) {
    event.preventDefault()
    trackController?.select(next)
  }
}

function handleDrawerKey(event: KeyboardEvent) {
  if (!isPlainKey(event)) {
    return
  }

  if (
    event.key === 'ArrowUp'
    || event.key === 'ArrowDown'
    || (event.key === 'Escape' && settledIndex.value)
  ) {
    event.preventDefault()
    trackController?.select(Number(event.key === 'ArrowUp'))
  }
}
</script>

<template>
  <div
    ref="stage"
    class="stage relative isolate w-full overflow-hidden rounded-[18px] select-none bg-[var(--vp-c-bg-soft)]"
    :class="[
      { 'is-dragging': isDragging },
      sceneKey === 'swipe'
        ? 'pt-3.5 px-[clamp(12px,4vw,36px)] pb-7.5 min-h-[350px]'
        : 'scene-image',
      {
        'max-[540px]:min-h-[344px]': sceneKey === 'drawer',
        'max-[540px]:min-h-[264px]':
          sceneKey === 'preview' || sceneKey === 'carousel',
      },
    ]"
  >
    <GestureSurface
      v-if="previewController"
      role="group"
      tabindex="0"
      :aria-label="t('preview')"
      aria-describedby="preview-position scene-keys-help"
      @keydown="handlePreviewKey"
      class="preview h-full cursor-grab"
      :gesture="previewController.gesture"
      action="none"
    >
      <img
        class="w-full h-full object-cover pointer-events-none"
        :src="galleryImages[0]?.src"
        :alt="galleryImages[0]?.title"
        :style="{
          transform: `translate(${previewTransform.x}px,${previewTransform.y}px) scale(${previewTransform.scale})`,
        }"
      />
    </GestureSurface>
    <GestureSurface
      v-else-if="sceneKey === 'carousel' && trackController"
      role="group"
      tabindex="0"
      :aria-label="t('carousel')"
      aria-describedby="slide-position scene-keys-help"
      @keydown="handleCarouselKey"
      class="carousel h-full cursor-grab"
      :gesture="trackController.gesture"
      action="pan-y"
    >
      <div
        class="flex h-full"
        :class="{
          'motion-safe:(transition-transform duration-240 ease-[cubic-bezier(0.2,0.7,0.3,1)])':
            !isDragging,
        }"
        :style="{ transform: `translateX(${-trackPosition * 100}%)` }"
      >
        <img
          class="w-full h-full object-cover pointer-events-none flex-none"
          v-for="image in galleryImages"
          :key="image.id"
          :src="image.src"
          :alt="image.title"
          :aria-hidden="settledIndex !== image.id"
        />
      </div>
    </GestureSurface>
    <template v-else-if="sceneKey === 'drawer' && trackController">
      <img
        class="w-full h-full object-cover pointer-events-none"
        :src="galleryImages[2]?.src"
        :alt="galleryImages[2]?.title"
      />
      <div
        class="border border-solid border-[var(--vp-c-divider)] absolute inset-x-0 bottom-0 px-5.5 bg-[var(--vp-c-bg)] rounded-[18px]"
        :class="{
          'motion-safe:(transition-transform duration-240 ease-[cubic-bezier(0.2,0.7,0.3,1)])':
            !isDragging,
        }"
        :style="{
          transform: `translateY(${(1 - trackPosition) * DRAWER_HEIGHT}px)`,
        }"
      >
        <GestureSurface
          class="drawer-handle cursor-ns-resize pt-6.5 pr-15 pb-4 text-lg"
          :gesture="trackController.gesture"
          action="pan-x pinch-zoom"
        >
          <span
            aria-hidden="true"
            class="absolute top-[10px] left-1/2 -translate-x-1/2 w-[48px] h-[5px] rounded-[8px] bg-[var(--vp-c-divider)]"
          />
          <strong>{{ galleryImages[2]?.title }}</strong>
        </GestureSurface>
        <PlaygroundButton
          :icon="settledIndex ? LucideChevronDown : LucideChevronUp"
          class="absolute top-4.5 right-3.5"
          aria-controls="drawer-details"
          aria-describedby="scene-keys-help"
          @keydown="handleDrawerKey"
          :aria-expanded="!!settledIndex"
          @click="trackController.select(1 - settledIndex)"
        >
          {{ t(settledIndex ? 'close' : 'open') }}
        </PlaygroundButton>
        <div
          :style="{ height: `${DRAWER_HEIGHT}px` }"
          id="drawer-details"
          role="region"
          :aria-label="t('drawerDetailsLabel')"
          :aria-hidden="!settledIndex"
        >
          <p class="my-2">
            {{ t('description') }}
          </p>
          <div class="flex h-9 mt-4.5 overflow-hidden rounded-lg">
            <i
              class="flex-1"
              v-for="color in DRAWER_COLORS"
              :key="color"
              :style="{ background: color }"
            />
          </div>
        </div>
      </div>
    </template>
    <SavedImageList
      v-else
      :images="galleryImages"
    />
    <div
      v-if="previewController"
      class="tools flex items-center justify-center mt-3.5 gap-2.5"
    >
      <span
        role="status"
        aria-live="polite"
        aria-atomic="true"
        :aria-label="t('zoomPosition')"
        class="sr-only"
      >
        <span id="preview-position">
          {{ galleryImages[0]?.title }} · {{ previewStatus }}
        </span>
      </span>
      <PlaygroundButton
        :icon="LucideMinus"
        aria-describedby="preview-position"
        class="border border-solid border-[var(--vp-c-divider)] !text-xl"
        :disabled="previewTransform.scale <= 1"
        :aria-label="t('zoomOut')"
        @click="previewController.resize(previewTransform.scale - 0.5)"
      />
      <output
        aria-hidden="true"
        class="min-w-19 text-center tabular-nums font-semibold"
      >
        {{ Math.round(previewTransform.scale * 100) }}%
      </output>
      <PlaygroundButton
        :icon="LucidePlus"
        aria-describedby="preview-position"
        class="border border-solid border-[var(--vp-c-divider)] !text-xl"
        :disabled="previewTransform.scale >= 4"
        :aria-label="t('zoomIn')"
        @click="previewController.resize(previewTransform.scale + 0.5)"
      />
    </div>
    <div
      v-if="sceneKey === 'carousel' && trackController"
      class="tools flex items-center justify-center mt-3.5 gap-2.5"
    >
      <PlaygroundButton
        :icon="LucideArrowLeft"
        aria-describedby="slide-position"
        class="border border-solid border-[var(--vp-c-divider)] !text-xl"
        :disabled="!settledIndex"
        :aria-label="t('previous')"
        @click="trackController.select(settledIndex - 1)"
      />
      <output
        :aria-label="t('slide')"
        aria-live="polite"
        aria-atomic="true"
        class="min-w-19 text-center tabular-nums font-semibold"
      >
        <span id="slide-position">
          {{ galleryImages[settledIndex]?.title }} · {{ settledIndex + 1 }} /
          {{ galleryImages.length }}
        </span>
      </output>
      <PlaygroundButton
        :icon="LucideArrowRight"
        aria-describedby="slide-position"
        class="border border-solid border-[var(--vp-c-divider)] !text-xl"
        :disabled="settledIndex === galleryImages.length - 1"
        :aria-label="t('next')"
        @click="trackController.select(settledIndex + 1)"
      />
    </div>
  </div>
  <div
    class="position"
    v-if="previewController"
  >
    <strong>{{ galleryImages[0]?.title }}</strong>
    <span>X　{{ Math.round(previewTransform.x) }} px</span>
    <span>Y　{{ Math.round(previewTransform.y) }} px</span>
  </div>
</template>
