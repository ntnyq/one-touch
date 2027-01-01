<script setup lang="ts">
import { LucideMinus, LucidePlus } from '@lucide/vue'
import { createManager } from 'one-touch/manager'
import { createPressRepeat } from 'one-touch/recognizers'
import GestureSurface from '../../components/GestureSurface.vue'
import PlaygroundButton from '../../components/PlaygroundButton.vue'

defineProps<{ label: string; increase: boolean }>()
const emit = defineEmits<{ step: [] }>()
let repeated = false
const gesture = createManager({
  plugins: [createPressRepeat()],
  onInput(frame) {
    if (frame.isFirst) {
      repeated = false
    }
  },
  onPressRepeat() {
    repeated = true
    emit('step')
  },
})

function handleClick(event: MouseEvent) {
  if (!repeated || !event.detail) {
    emit('step')
  }
}
</script>
<template>
  <GestureSurface
    :gesture="gesture"
    action="none"
    @click="handleClick"
    @contextmenu.prevent
  >
    <PlaygroundButton
      class="action select-none"
      :icon="increase ? LucidePlus : LucideMinus"
      :aria-label="label"
    />
  </GestureSurface>
</template>
