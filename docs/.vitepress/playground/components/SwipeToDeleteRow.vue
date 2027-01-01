<script setup lang="ts">
import { LucideTrash2, LucideEllipsis, LucideX } from '@lucide/vue'
import { useId, useTemplateRef, watch } from 'vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { useTrackGesture } from '../composables/useTrackGesture'
import { DELETE_ACTION_WIDTH } from '../constants/playgroundScenes'
import type { GalleryImage } from '../types/playground'
import { isPlainKey } from '../utils/keyboard'
import GestureSurface from './GestureSurface.vue'
import PlaygroundButton from './PlaygroundButton.vue'

const deleteId = useId()
const row = useTemplateRef<HTMLElement>('row')
const { t } = usePlaygroundI18n()
/**
 * Row content and visibility controlled by the album.
 */
const props = defineProps<{
  /**
   * Local artwork and its translated caption.
   */
  image: GalleryImage
  /**
   * The parent keeps a single row open at a time.
   */
  open: boolean
}>()
/**
 * Request a visibility change or explicit deletion.
 */
const emit = defineEmits<{
  toggle: [isOpen: boolean]
  remove: []
}>()
const {
  trackController,
  trackPosition: revealProgress,
  isDragging,
} = useTrackGesture(
  {
    axis: 'x',
    last: 1,
    extent: () => DELETE_ACTION_WIDTH,
  },
  position => {
    const isOpen = Boolean(position)

    if (isOpen !== props.open) {
      emit('toggle', isOpen)
    }
  },
)

function focusActions() {
  row.value?.querySelector<HTMLButtonElement>('[aria-expanded]')?.focus()
}

defineExpose({
  imageId: props.image.id,
  focusActions,
})

function handleRowKey(event: KeyboardEvent) {
  if (props.open && event.key === 'Escape' && isPlainKey(event)) {
    event.preventDefault()
    focusActions()
    trackController.select(0)
  }
}

watch(
  () => props.open,
  isOpen => {
    if (!isOpen && row.value?.querySelector('.delete:focus')) {
      focusActions()
    }

    if (Boolean(revealProgress.value) !== isOpen || isDragging.value) {
      trackController.select(Number(isOpen))
    }
  },
)
</script>

<template>
  <li
    ref="row"
    @keydown="handleRowKey"
    class="slide-row relative overflow-hidden mt-3 rounded-xl"
    :class="{ 'is-dragging': isDragging }"
  >
    <div
      class="front z-1 flex items-center gap-2.5 relative pr-2 bg-[var(--vp-c-bg)]"
      :class="{
        'motion-safe:(transition-transform duration-240 ease-[cubic-bezier(0.2,0.7,0.3,1)])':
          !isDragging,
      }"
      :style="{
        transform: `translateX(${-revealProgress * DELETE_ACTION_WIDTH}px)`,
      }"
    >
      <GestureSurface
        class="row-content flex flex-1 items-center p-3 gap-4 cursor-grab max-[540px]:pr-0 max-[540px]:gap-2 max-[540px]:text-sm"
        :gesture="trackController.gesture"
        action="pan-y pinch-zoom"
      >
        <img
          class="pointer-events-none flex-none object-cover w-[clamp(76px,24%,130px)] h-14 rounded-[7px]"
          :src="image.src"
          alt=""
        />
        <strong>{{ image.title }}</strong>
      </GestureSurface>
      <PlaygroundButton
        :icon="open ? LucideX : LucideEllipsis"
        class="!text-xl"
        :aria-label="t('actions')(image.title)"
        :aria-controls="deleteId"
        :aria-expanded="open"
        @click="trackController.select(open ? 0 : 1)"
      />
    </div>
    <button
      type="button"
      tabindex="0"
      :id="deleteId"
      :aria-label="`${t('remove')} ${image.title}`"
      class="delete absolute inset-y-0 right-0 inline-flex items-center justify-center gap-1 bg-[#bd3045] text-white font-semibold"
      :aria-hidden="!open"
      :disabled="!open"
      :style="{ width: `${DELETE_ACTION_WIDTH}px` }"
      @click="emit('remove')"
    >
      <LucideTrash2
        :size="17"
        aria-hidden="true"
      />
      {{ t('remove') }}
    </button>
  </li>
</template>
