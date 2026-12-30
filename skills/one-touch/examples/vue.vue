<script setup lang="ts">
import { useGesture } from 'one-touch/vue'
import { ref } from 'vue'

let committed = 0
const x = ref(0)
const { ref: bind } = useGesture({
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
  <div :ref="bind">Horizontal offset: {{ x }}px</div>
</template>
