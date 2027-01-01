<script setup lang="ts" generic="T extends string | number | boolean">
import { Check, ChevronDown } from '@lucide/vue'
import {
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectIcon,
  SelectContent,
  SelectPortal,
  SelectViewport,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
} from 'reka-ui'

const value = defineModel<T>({
  required: true,
})
const props = defineProps<{
  label: string
  options: readonly { label: string; value: T }[]
  disabled?: boolean
}>()

function selectOption(key: unknown) {
  const option = props.options.find(item => String(item.value) === key)

  if (option) {
    value.value = option.value
  }
}
</script>
<template>
  <SelectRoot
    :model-value="String(value)"
    :disabled="disabled"
    @update:model-value="selectOption"
  >
    <SelectTrigger
      data-slot="select-trigger"
      :aria-label="label"
      class="flex h-10 items-center justify-between gap-3 rounded-lg border border-solid border-input bg-background px-3 disabled:opacity-50"
    >
      <SelectValue />
      <SelectIcon><ChevronDown :size="15" /></SelectIcon>
    </SelectTrigger>
    <SelectPortal to=".touch-lab">
      <SelectContent
        data-slot="select-content"
        position="popper"
        :side-offset="5"
        :collision-padding="10"
        class="z-50 max-h-(--reka-select-content-available-height) min-w-(--reka-select-trigger-width) overflow-auto rounded-lg border border-solid border-input bg-popover text-popover-foreground shadow-md"
      >
        <SelectViewport class="p-1">
          <SelectItem
            v-for="item in options"
            :key="String(item.value)"
            :value="String(item.value)"
            class="relative flex cursor-pointer items-center rounded-md py-2 pr-9 pl-3 outline-none select-none data-highlighted:bg-[var(--vp-c-brand-soft)]"
          >
            <SelectItemText>{{ item.label }}</SelectItemText>
            <SelectItemIndicator class="absolute right-2">
              <Check :size="16" />
            </SelectItemIndicator>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
