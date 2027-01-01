<script setup lang="ts">
import {
  modes,
  pluginNames,
} from '../../../../examples/vanilla/inspectPreset.ts'
import type { Policy } from '../../../../examples/vanilla/inspectPreset.ts'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'

const policy = defineModel<Policy>({
  required: true,
})
const { t } = usePlaygroundI18n()

const PLUGIN_SELECTORS = [
  {
    field: 'first',
    other: 'second',
  },
  {
    field: 'second',
    other: 'first',
  },
] as const

function togglePlugin(plugin: Policy['disabled'][number]) {
  const { disabled } = policy.value

  policy.value.disabled = disabled.includes(plugin)
    ? disabled.filter(name => name !== plugin)
    : [...disabled, plugin]
}
</script>
<template>
  <details>
    <summary>
      {{ t('plugins') }}
    </summary>
    <div class="flex flex-wrap items-center gap-3.5 mt-3">
      <label
        v-for="pluginName in pluginNames"
        :key="pluginName"
      >
        <input
          class="max-w-full align-middle accent-[var(--vp-c-brand-1)]"
          type="checkbox"
          :checked="!policy.disabled.includes(pluginName)"
          @change="togglePlugin(pluginName)"
        />
        {{ pluginName }}
      </label>
    </div>
  </details>
  <details>
    <summary>{{ t('rule') }}</summary>
    <div class="flex flex-wrap items-center gap-3.5 mt-3">
      <label>
        {{ t('rule') }}
        <select
          v-model="policy.mode"
          :aria-label="t('rule')"
        >
          <option
            v-for="mode in modes"
            :key="mode"
          >
            {{ mode }}
          </option>
        </select>
      </label>
      <label
        v-for="{ field, other } in PLUGIN_SELECTORS"
        :key="field"
      >
        {{ t(field) }}
        <select
          v-model="policy[field]"
          :aria-label="t(field)"
        >
          <option
            v-for="pluginName in pluginNames"
            :key="pluginName"
            :disabled="pluginName === policy[other]"
          >
            {{ pluginName }}
          </option>
        </select>
      </label>
    </div>
  </details>
  <details>
    <summary>{{ t('custom') }}</summary>
    <div class="flex flex-wrap items-center gap-3.5 mt-3">
      <label>
        travel.axis
        <select v-model="policy.axis">
          <option>x</option>
          <option>y</option>
        </select>
      </label>
      <label>
        travel.distance
        <input
          class="max-w-full align-middle accent-[var(--vp-c-brand-1)]"
          v-model.number="policy.distance"
          :aria-valuetext="`${policy.distance} px`"
          type="range"
          min="0"
          :max="Math.max(300, policy.distance)"
        />
        <span aria-hidden="true">{{ policy.distance }} px</span>
      </label>
    </div>
    <p class="my-2 text-sm text-[var(--vp-c-text-2)]">
      {{ t('travel') }}
    </p>
  </details>
</template>
