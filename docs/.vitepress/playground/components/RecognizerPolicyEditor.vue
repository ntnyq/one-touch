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
</script>
<template>
  <details>
    <summary>
      {{ t('policy') }}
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
          @change="
            policy.disabled = policy.disabled.includes(pluginName)
              ? policy.disabled.filter(
                  disabledPluginName => disabledPluginName !== pluginName,
                )
              : [...policy.disabled, pluginName]
          "
        />
        {{ pluginName }}
      </label>
    </div>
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
      <label>
        {{ t('first') }}
        <select
          v-model="policy.first"
          :aria-label="t('first')"
        >
          <option
            v-for="pluginName in pluginNames"
            :key="pluginName"
            :disabled="pluginName === policy.second"
          >
            {{ pluginName }}
          </option>
        </select>
      </label>
      <label>
        {{ t('second') }}
        <select
          v-model="policy.second"
          :aria-label="t('second')"
        >
          <option
            v-for="pluginName in pluginNames"
            :key="pluginName"
            :disabled="pluginName === policy.first"
          >
            {{ pluginName }}
          </option>
        </select>
      </label>
    </div>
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
          type="range"
          min="0"
          :max="Math.max(300, policy.distance)"
        />
        {{ policy.distance }} px
      </label>
    </div>
    <p class="my-2 text-sm text-[var(--vp-c-text-2)]">
      {{ t('travel') }}
    </p>
  </details>
</template>
