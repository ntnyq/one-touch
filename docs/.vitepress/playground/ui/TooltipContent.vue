<script setup lang="ts">
import { TooltipArrow, TooltipContent, TooltipPortal } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { cn } from './utils'

defineOptions({
  inheritAttrs: false,
})

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <TooltipPortal>
    <TooltipContent
      data-slot="tooltip-content"
      :side-offset="4"
      v-bind="$attrs"
      :class="
        cn(
          'bg-foreground text-background z-[100] w-fit rounded-md px-3 py-1.5 text-xs text-balance',
          props.class,
        )
      "
    >
      <slot />

      <TooltipArrow
        class="bg-foreground fill-foreground z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-xs"
      />
    </TooltipContent>
  </TooltipPortal>
</template>
