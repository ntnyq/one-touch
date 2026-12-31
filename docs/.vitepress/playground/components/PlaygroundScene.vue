<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { useSceneGestures } from '../composables/useSceneGestures'
import {
  DRAWER_COLORS,
  DRAWER_HEIGHT,
  GALLERY_IMAGE_NAMES,
} from '../constants/playgroundScenes'
import type { GalleryImage, PlaygroundSceneKey } from '../types/playground'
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
</script>

<template>
  <div
    ref="stage"
    class="stage relative isolate w-full overflow-hidden rounded-18px select-none bg-[var(--vp-c-bg-soft)]"
    :class="[
      { 'is-dragging': isDragging },
      sceneKey === 'swipe'
        ? 'pt-3.5 px-[clamp(12px,4vw,36px)] pb-7.5 min-h-350px'
        : 'aspect-[1.92] min-h-292px max-[540px]:aspect-[1.18]',
      {
        'max-[540px]:min-h-344px': sceneKey === 'drawer',
        'max-[540px]:min-h-264px':
          sceneKey === 'preview' || sceneKey === 'carousel',
      },
    ]"
  >
    <GestureSurface
      v-if="previewController"
      class="preview h-full cursor-grab"
      :gesture="previewController.gesture"
      action="none"
    >
      <img
        class="w-full h-full object-cover pointer-events-none"
        :src="galleryImages[0]?.src"
        :alt="galleryImages[0]?.title"
        :style="{
          transform:
            'translate('
            + previewTransform.x
            + 'px,'
            + previewTransform.y
            + 'px) scale('
            + previewTransform.scale
            + ')',
        }"
      />
    </GestureSurface>
    <GestureSurface
      v-else-if="sceneKey === 'carousel' && trackController"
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
        :style="{ transform: 'translateX(' + -trackPosition * 100 + '%)' }"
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
        class="border border-solid border-[var(--vp-c-divider)] absolute inset-x-0 bottom-0 px-5.5 bg-[var(--vp-c-bg)] rounded-18px"
        :class="{
          'motion-safe:(transition-transform duration-240 ease-[cubic-bezier(0.2,0.7,0.3,1)])':
            !isDragging,
        }"
        :style="{
          transform:
            'translateY(' + (1 - trackPosition) * DRAWER_HEIGHT + 'px)',
        }"
      >
        <GestureSurface
          class="drawer-handle cursor-ns-resize pt-6.5 pr-15 pb-4 text-lg"
          :gesture="trackController.gesture"
          action="pan-x pinch-zoom"
        >
          <span
            aria-hidden="true"
            class="absolute top-10px left-1/2 -translate-x-1/2 w-48px h-5px rounded-8px bg-[var(--vp-c-divider)]"
          />
          <strong>{{ galleryImages[2]?.title }}</strong>
        </GestureSurface>
        <PlaygroundButton
          :icon="settledIndex ? 'i-lucide-chevron-down' : 'i-lucide-chevron-up'"
          class="absolute top-4.5 right-3.5"
          :aria-expanded="!!settledIndex"
          @click="trackController.select(1 - settledIndex)"
        >
          {{ t(settledIndex ? 'close' : 'open') }}
        </PlaygroundButton>
        <div
          :style="{ height: DRAWER_HEIGHT + 'px' }"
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
  </div>
  <div
    v-if="previewController"
    class="tools flex items-center justify-center mt-3.5 gap-2.5"
  >
    <PlaygroundButton
      icon="i-lucide-zoom-out"
      class="border border-solid border-[var(--vp-c-divider)] !text-xl"
      :disabled="previewTransform.scale <= 1"
      :aria-label="t('zoomOut')"
      @click="previewController.resize(previewTransform.scale - 0.5)"
    />
    <output class="min-w-19 text-center tabular-nums font-semibold">
      {{ Math.round(previewTransform.scale * 100) }}%
    </output>
    <PlaygroundButton
      icon="i-lucide-zoom-in"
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
      icon="i-lucide-arrow-left"
      class="border border-solid border-[var(--vp-c-divider)] !text-xl"
      :disabled="!settledIndex"
      :aria-label="t('previous')"
      @click="trackController.select(settledIndex - 1)"
    />
    <output class="min-w-19 text-center tabular-nums font-semibold">
      {{ galleryImages[settledIndex]?.title }} · {{ settledIndex + 1 }} /
      {{ galleryImages.length }}
    </output>
    <PlaygroundButton
      icon="i-lucide-arrow-right"
      class="border border-solid border-[var(--vp-c-divider)] !text-xl"
      :disabled="settledIndex === galleryImages.length - 1"
      :aria-label="t('next')"
      @click="trackController.select(settledIndex + 1)"
    />
  </div>
</template>
