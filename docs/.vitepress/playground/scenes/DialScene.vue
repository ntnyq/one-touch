<script setup lang="ts">
import { shallowRef } from 'vue'
import SceneSettings from '../components/SceneSettings.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Switch from '../ui/Switch.vue'
import RotaryDial from './instruments/RotaryDial.vue'

const { t } = usePlaygroundI18n()
const snap = shallowRef(true)
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <label class="flex items-center justify-between py-2">
        {{ t('dialSnap') }}
        <Switch
          v-model="snap"
          :aria-label="t('dialSnap')"
        />
      </label>
    </SceneSettings>
    <div class="rack">
      <RotaryDial
        :label="t('dialHeat')"
        :initial="24"
        :step="0.5"
        :min="16"
        :max="32"
        unit="°C"
        :snap="snap"
        style="--tone: var(--copper)"
      />
      <RotaryDial
        :label="t('dialLight')"
        :initial="70"
        :step="1"
        :min="0"
        :max="100"
        unit="%"
        :snap="snap"
        style="--tone: var(--reference)"
      />
      <RotaryDial
        :label="t('dialAngle')"
        :initial="135"
        :step="1"
        unit="°"
        :snap="snap"
        style="--tone: var(--accent)"
      />
    </div>
  </div>
</template>
<style scoped>
.rack {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  container-type: inline-size;
  background: var(--canvas);
  padding: 16px 0;
}
@media (max-width: 600px) {
  .rack {
    grid-template-columns: 1fr;
    padding: 0;
  }
}
</style>
