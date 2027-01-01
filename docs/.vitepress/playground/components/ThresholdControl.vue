<script setup lang="ts">
const value = defineModel<number>({
  required: true,
})
const props = withDefaults(
  defineProps<{
    label: string
    option: string
    max: number
    unit: string
    step?: number
  }>(),
  {
    step: 1,
  },
)

function commitValue(event: Event) {
  const input = event.target as HTMLInputElement

  if (Number.isFinite(input.valueAsNumber) && input.valueAsNumber >= 0) {
    value.value = input.valueAsNumber
  }

  input.value = String(value.value)
}
</script>
<template>
  <div class="threshold">
    <div>
      <strong>{{ label }}</strong>
      <small>{{ option }}</small>
    </div>
    <div class="control-row">
      <input
        type="range"
        :aria-label="props.option"
        min="0"
        :step="step"
        :style="{ '--progress': (100 * value) / Math.max(max, value) + '%' }"
        :max="Math.max(max, value)"
        v-model.number="value"
        :aria-valuetext="`${value} ${unit}`"
      />
      <label>
        <input
          type="number"
          :aria-label="label"
          min="0"
          :step="step"
          :value="value"
          @change="commitValue"
          @keydown.enter="commitValue"
        />
        {{ unit }}
      </label>
    </div>
  </div>
</template>
