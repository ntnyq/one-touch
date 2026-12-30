<script setup lang="ts">
import { useDidHide } from '@tarojs/taro'
import { useGesture } from 'one-touch/vue'
import { ref } from 'vue'

const taps = ref(0)
const holds = ref(0)
const result = ref('Ready')
const { handlers, gesture } = useGesture({
  onTap() {
    taps.value++
    result.value = 'tap'
  },
  onLongPress() {
    holds.value++
    result.value = 'longPress'
  },
  onTransform({ matrix }) {
    result.value = matrix.map(value => value.toFixed(2)).join(' ')
  },
})
const { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel } = handlers

useDidHide(() => gesture.cancel())
</script>

<template>
  <view
    id="surface"
    style="height: 300px; padding: 24px; background: #e2f7f3; color: #19334b"
    @touchstart="onTouchStart"
    @touchmove="onTouchMove"
    @touchend="onTouchEnd"
    @touchcancel="onTouchCancel"
  >
    <view>Taro Vue · Tap {{ taps }} · Hold {{ holds }}</view>
    <view id="result">{{ result }}</view>
  </view>
</template>
