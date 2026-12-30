<script setup lang="ts">
import { ref, watch } from 'vue'
import { createTrack } from '../../../examples/vanilla/playground.ts'
import Surface from './Surface.vue'

/**
 * Row content and visibility controlled by the album.
 */
const props = defineProps<{
  /**
   * Local artwork and its translated caption.
   */
  image: { title: string; src: string }
  /**
   * Use the Chinese action labels.
   */
  zh: boolean
  /**
   * The parent keeps a single row open at a time.
   */
  open: boolean
}>()
/**
 * Request a visibility change or explicit deletion.
 */
const emit = defineEmits<{
  toggle: [open: boolean]
  remove: []
}>()
/**
 * Width of the delete action in CSS pixels.
 */
const width = 88
/**
 * Reveal fraction between zero and one.
 */
const position = ref(0)
/**
 * Follow the pointer without easing during a drag.
 */
const dragging = ref(false)
/**
 * Report only settled visibility changes to the parent.
 */
const track = createTrack({
  axis: 'x',
  last: 1,
  extent: () => width,
  render(value, moving) {
    position.value = value
    dragging.value = moving

    if (!moving && Boolean(value) !== props.open) {
      emit('toggle', Boolean(value))
    }
  },
})

watch(
  () => props.open,
  open => {
    if (Boolean(position.value) !== open || dragging.value) {
      track.select(Number(open))
    }
  },
)
</script>

<template>
  <div
    class="slide-row"
    :class="{ dragging }"
  >
    <button
      class="delete"
      :aria-hidden="!open"
      :disabled="!open"
      :style="{ width: width + 'px' }"
      @click="emit('remove')"
    >
      {{ zh ? '删除' : 'Delete' }}
    </button>
    <div
      class="front"
      :style="{ transform: 'translateX(' + -position * width + 'px)' }"
    >
      <Surface
        class="row-content"
        :gesture="track.gesture"
        action="pan-y"
      >
        <img
          :src="image.src"
          alt=""
        />
        <strong>{{ image.title }}</strong>
      </Surface>
      <button
        :aria-label="(zh ? '操作 ' : 'Actions for ') + image.title"
        :aria-expanded="open"
        @click="track.select(open ? 0 : 1)"
      >
        {{ open ? '×' : '•••' }}
      </button>
    </div>
  </div>
</template>
