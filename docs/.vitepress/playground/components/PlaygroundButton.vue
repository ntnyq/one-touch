<script setup lang="ts">
defineProps<{
  icon?: `i-${string}`
}>()
</script>

<template>
  <button
    type="button"
    class="inline-flex items-center justify-center gap-1.5 min-h-11 min-w-11 rounded-2.5 font-semibold text-15px text-[var(--vp-c-brand-1)] enabled:hover:bg-[var(--vp-c-brand-soft)] disabled:opacity-45 disabled:cursor-default focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset--3"
  >
    <span
      v-if="icon"
      :class="icon"
      class="shrink-0"
      aria-hidden="true"
    />
    <slot />
  </button>
</template>
