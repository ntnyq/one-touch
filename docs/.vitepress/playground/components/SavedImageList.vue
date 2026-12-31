<script setup lang="ts">
import { useArrayFilter } from '@vueuse/core'
import { ref } from 'vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import type { GalleryImage } from '../types/playground'
import PlaygroundButton from './PlaygroundButton.vue'
import SwipeToDeleteRow from './SwipeToDeleteRow.vue'

const props = defineProps<{
  images: GalleryImage[]
}>()
const { t } = usePlaygroundI18n()
/**
 * Revealed row ID, or -1 when all actions are hidden.
 */
const openRowId = ref(-1)
/**
 * Deletion order for undo without mutating the gallery.
 */
const removedImageIds = ref<number[]>([])
const savedImages = useArrayFilter(
  () => props.images,
  image => !removedImageIds.value.includes(image.id),
)

/**
 * Hide a saved image and close the action tray.
 * @param imageId - Original image index.
 */
function removeImage(imageId: number) {
  openRowId.value = -1
  removedImageIds.value.push(imageId)
}
</script>
<template>
  <header class="flex items-center justify-between gap-2.5">
    <strong
      class="inline-flex items-center gap-1.5"
      aria-live="polite"
    >
      <span
        aria-hidden="true"
        class="i-lucide-bookmark shrink-0"
      />
      {{ t('saved') }} · {{ savedImages.length }}
    </strong>
    <PlaygroundButton
      icon="i-lucide-undo-2"
      :disabled="!removedImageIds.length"
      @click="removedImageIds.pop()"
    >
      {{ t('undo') }}
    </PlaygroundButton>
  </header>
  <SwipeToDeleteRow
    v-for="image in savedImages"
    :key="image.id"
    :image="image"
    :open="openRowId === image.id"
    @toggle="openRowId = $event ? image.id : -1"
    @remove="removeImage(image.id)"
  />
  <p
    class="my-2"
    v-if="!savedImages.length"
  >
    {{ t('empty') }}
  </p>
</template>
