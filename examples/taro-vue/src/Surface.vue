<script setup lang="ts">
import { useDidHide } from '@tarojs/taro'
import { useGestureSurface } from '../../shared/useGestureSurface.ts'

const { taps, holds, result, gesture, handlers } = useGestureSurface()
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
