<script setup lang="ts">
import { useGesture } from 'one-touch/vue'
import { ref, shallowRef } from 'vue'

let committed = 0
const x = ref(0)
const surface = shallowRef<HTMLElement | null>(null)

useGesture({
  target: surface,
  touchAction: 'pan-y',
  pan: {
    axis: 'x',
  },
  onPan({ movement }) {
    x.value = committed + movement.x
  },
  onPanEnd({ movement }) {
    committed += movement.x
    x.value = committed
  },
  onPanCancel() {
    x.value = committed
  },
})
</script>

<template>
  <div ref="surface">Horizontal offset: {{ x }}px</div>
</template>
