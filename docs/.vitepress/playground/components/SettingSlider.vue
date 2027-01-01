<script setup lang="ts">
import Slider from '../ui/Slider.vue'

const value = defineModel<number>({
  required: true,
})

defineProps<{
  label: string
  min: number
  max: number
  step?: number
  disabled?: boolean
}>()

function update(values: number[]) {
  if (values[0] !== undefined) {
    value.value = values[0]
  }
}
</script>
<template>
  <div class="setting-slider">
    <div class="flex items-center justify-between gap-2">
      <strong>{{ label }}</strong>
      <code class="rounded-md border border-solid border-input px-2 py-0.5">
        <slot>{{ value }}</slot>
      </code>
    </div>
    <Slider
      class="h-9"
      :label="label"
      :model-value="[value]"
      :min="min"
      :max="max"
      :step="step"
      :disabled="disabled"
      @update:model-value="update"
    />
  </div>
</template>
