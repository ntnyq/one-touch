<script setup lang="ts">
import type { LucideIcon } from '@lucide/vue'
import Button from '../ui/Button.vue'

defineProps<{ icon?: LucideIcon }>()
</script>
<template>
  <Button
    type="button"
    tabindex="0"
    class="text-[var(--vp-c-brand-1)]"
  >
    <component
      :is="icon"
      v-if="icon"
      :size="17"
      aria-hidden="true"
    />
    <slot />
  </Button>
</template>
