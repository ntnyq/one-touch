<script setup lang="ts">
import { ref, watch } from 'vue'
import { createTrack } from '../../../../examples/vanilla/playground.ts'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { DELETE_ACTION_WIDTH } from '../constants/playgroundScenes'
import type { GalleryImage } from '../types/playground'
import GestureSurface from './GestureSurface.vue'
import PlaygroundButton from './PlaygroundButton.vue'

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
/**
 * Reveal fraction between zero and one.
 */
const revealProgress = ref(0)
/**
 * Follow the pointer without easing during a drag.
 */
const isDragging = ref(false)
/**
 * Report only settled visibility changes to the parent.
 */
const trackController = createTrack({
  axis: 'x',
  last: 1,
  extent: () => DELETE_ACTION_WIDTH,
  render(nextProgress, isMoving) {
    revealProgress.value = nextProgress
    isDragging.value = isMoving

    if (!isMoving && Boolean(nextProgress) !== props.open) {
      emit('toggle', Boolean(nextProgress))
    }
  },
})

watch(
  () => props.open,
  isOpen => {
    if (Boolean(revealProgress.value) !== isOpen || isDragging.value) {
      trackController.select(Number(isOpen))
    }
  },
)
</script>

<template>
  <div
    class="slide-row relative overflow-hidden mt-3 rounded-xl"
    :class="{ 'is-dragging': isDragging }"
  >
    <button
      class="delete absolute inset-y-0 right-0 inline-flex items-center justify-center gap-1 bg-[#bd3045] text-white font-semibold"
      :aria-hidden="!open"
      :disabled="!open"
      :style="{ width: DELETE_ACTION_WIDTH + 'px' }"
      @click="emit('remove')"
    >
      <span
        aria-hidden="true"
        class="i-lucide-trash-2 shrink-0"
      />
      {{ t('remove') }}
    </button>
    <div
      class="front flex items-center gap-2.5 relative pr-2 bg-[var(--vp-c-bg)]"
      :class="{
        'motion-safe:(transition-transform duration-240 ease-[cubic-bezier(0.2,0.7,0.3,1)])':
          !isDragging,
      }"
      :style="{
        transform:
          'translateX(' + -revealProgress * DELETE_ACTION_WIDTH + 'px)',
      }"
    >
      <GestureSurface
        class="row-content flex flex-1 items-center p-3 gap-4 cursor-grab max-[540px]:pr-0 max-[540px]:gap-2 max-[540px]:text-sm"
        :gesture="trackController.gesture"
        action="pan-y pinch-zoom"
      >
        <img
          class="pointer-events-none flex-none object-cover w-[clamp(76px,24%,130px)] h-14 rounded-7px"
          :src="image.src"
          alt=""
        />
        <strong>{{ image.title }}</strong>
      </GestureSurface>
      <PlaygroundButton
        :icon="open ? 'i-lucide-x' : 'i-lucide-ellipsis'"
        class="!text-xl"
        :aria-label="t('actions')(image.title)"
        :aria-expanded="open"
        @click="trackController.select(open ? 0 : 1)"
      />
    </div>
  </div>
</template>
