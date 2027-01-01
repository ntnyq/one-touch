<script setup lang="ts">
import { defaultDocument, useEventListener } from '@vueuse/core'
import type { GestureInstance } from 'one-touch'
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { mountSurface } from '../../../../examples/vanilla/playground.ts'
import { bindLiveKeyboard } from '../utils/liveKeyboard'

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
  /**
   * Feed keyboard contacts to the same session as pointer input.
   */
  keyboard?: boolean
}>()
/**
 * Capture input on the stationary wrapper.
 */
const surfaceRef = useTemplateRef<HTMLDivElement>('surface')

/**
 * Roll back unfinished interaction when the page loses focus.
 */
function cancelGesture() {
  props.gesture.cancel()
}

useEventListener('blur', cancelGesture)
useEventListener(defaultDocument, 'visibilitychange', cancelGesture)

onMounted(() => {
  if (surfaceRef.value) {
    const dispose = mountSurface(surfaceRef.value, props.gesture, props.action)
    let detach: (() => void) | undefined

    onBeforeUnmount(() => {
      try {
        detach?.()
      } finally {
        dispose()
      }
    })

    if (props.keyboard) {
      detach = bindLiveKeyboard(surfaceRef.value, props.gesture)
    }
  }
})
</script>

<template>
  <div ref="surface">
    <slot />
  </div>
</template>
