<script setup lang="ts">
import { X } from '@lucide/vue'
import type { LucideIcon } from '@lucide/vue'
import { PopoverClose, PopoverRoot as Popover, PopoverTrigger } from 'reka-ui'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Button from '../ui/Button.vue'
import PopoverContent from '../ui/PopoverContent.vue'

defineProps<{ label: string; icon: LucideIcon; showLabel?: boolean }>()
const { t } = usePlaygroundI18n()
</script>
<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button
        :size="showLabel ? 'default' : 'icon'"
        :aria-label="label"
        :title="label"
      >
        <component
          :is="icon"
          :size="17"
          aria-hidden="true"
        />
        <template v-if="showLabel">{{ label }}</template>
      </Button>
    </PopoverTrigger>
    <PopoverContent
      :aria-label="label"
      :collision-padding="12"
      :side-offset="12"
      align="end"
      class="scene-popover"
    >
      <header class="flex items-center justify-between mb-2">
        <h2>{{ label }}</h2>
        <PopoverClose as-child>
          <Button
            size="icon"
            :aria-label="t('close')"
          >
            <X :size="16" />
          </Button>
        </PopoverClose>
      </header>
      <slot />
    </PopoverContent>
  </Popover>
</template>
