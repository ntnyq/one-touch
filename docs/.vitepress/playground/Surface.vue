<script setup lang="ts">
import type { GestureInstance } from 'one-touch'
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { mountSurface } from '../../../examples/vanilla/playground.ts'

/**
 * One binding per mounted input area.
 */
const props = defineProps<{
  /**
   * Manager owned by this surface until unmount.
   */
  gesture: GestureInstance
  /**
   * Native scrolling policy applied while bound.
   */
  action: string
}>()
/**
 * Capture input on the stationary wrapper.
 */
const surface = useTemplateRef<HTMLDivElement>('surface')
let dispose: (() => void) | undefined

/**
 * Roll back unfinished interaction when the page loses focus.
 */
function cancel() {
  props.gesture.cancel()
}

onMounted(() => {
  if (surface.value) {
    dispose = mountSurface(surface.value, props.gesture, props.action)
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('blur', cancel)
  document.removeEventListener('visibilitychange', cancel)
  dispose?.()
})
</script>

<template>
  <div ref="surface"><slot /></div>
</template>
