<script setup lang="ts">
import { PopoverContent } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { cn } from './utils'

defineOptions({
  inheritAttrs: false,
})

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <PopoverContent
    data-slot="popover-content"
    :side-offset="4"
    v-bind="$attrs"
    :class="
      cn(
        'bg-popover text-popover-foreground z-50 w-72 max-w-(--reka-popover-content-available-width) rounded-xl border border-solid border-input p-4 shadow-md origin-(--reka-popover-content-transform-origin) outline-hidden',
        props.class,
      )
    "
  >
    <slot />
  </PopoverContent>
</template>
