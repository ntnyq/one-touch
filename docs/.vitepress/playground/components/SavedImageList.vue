<script setup lang="ts">
import { LucideBookmark, LucideUndo2 } from '@lucide/vue'
import { useArrayFilter } from '@vueuse/core'
import { nextTick, ref, useTemplateRef } from 'vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import type { GalleryImage } from '../types/playground'
import PlaygroundButton from './PlaygroundButton.vue'
import SwipeToDeleteRow from './SwipeToDeleteRow.vue'

const props = defineProps<{
  images: GalleryImage[]
}>()
const header = useTemplateRef<HTMLElement>('header')
const rows = useTemplateRef<InstanceType<typeof SwipeToDeleteRow>[]>('rows')

function focusRow(id: number) {
  rows.value?.find(row => row.imageId === id)?.focusActions()
}

const announcement = ref('')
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

async function removeImage(image: GalleryImage, index: number) {
  openRowId.value = -1
  removedImageIds.value.push(image.id)
  announcement.value = t('removed')(image.title)
  await nextTick()
  const next = savedImages.value[index] ?? savedImages.value[index - 1]

  if (next) {
    focusRow(next.id)
  } else {
    header.value?.querySelector('button')?.focus()
  }
}

async function undoRemoval() {
  const id = removedImageIds.value.pop()
  const restored = props.images.find(image => image.id === id)

  if (restored) {
    openRowId.value = -1
    announcement.value = t('restored')(restored.title)
    await nextTick()
    focusRow(restored.id)
  }
}
</script>
<template>
  <header
    ref="header"
    class="flex items-center justify-between gap-2.5"
  >
    <strong class="inline-flex items-center gap-1.5">
      <LucideBookmark
        :size="17"
        aria-hidden="true"
      />
      {{ t('saved') }} · {{ savedImages.length }}
    </strong>
    <PlaygroundButton
      :icon="LucideUndo2"
      :disabled="!removedImageIds.length"
      @click="undoRemoval"
    >
      {{ t('undo') }}
    </PlaygroundButton>
  </header>
  <span
    class="sr-only"
    role="status"
    aria-live="polite"
    aria-atomic="true"
    :aria-label="t('savedChanges')"
  >
    <template v-if="announcement">
      {{ announcement }} · {{ t('saved') }} {{ savedImages.length }}
    </template>
  </span>
  <ul
    v-if="savedImages.length"
    :aria-label="t('saved')"
    class="list-none m-0 p-0"
    role="list"
  >
    <SwipeToDeleteRow
      v-for="(image, index) in savedImages"
      ref="rows"
      :key="image.id"
      :image="image"
      :open="openRowId === image.id"
      @toggle="openRowId = $event ? image.id : -1"
      @remove="removeImage(image, index)"
    />
  </ul>
  <p
    class="my-2"
    v-else
  >
    {{ t('empty') }}
  </p>
</template>
