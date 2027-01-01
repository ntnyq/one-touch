<script setup lang="ts">
import { SlidersHorizontal } from '@lucide/vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import ScenePopover from './ScenePopover.vue'

const { t } = usePlaygroundI18n()
</script>
<template>
  <ClientOnly>
    <Teleport
      defer
      to="#scene-settings"
    >
      <ScenePopover
        :icon="SlidersHorizontal"
        :label="t('sceneSettings')"
      >
        <slot />
      </ScenePopover>
    </Teleport>
  </ClientOnly>
</template>
