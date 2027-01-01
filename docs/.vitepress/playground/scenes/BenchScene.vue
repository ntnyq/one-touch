<script setup lang="ts">
import { Play, RotateCcw, StepForward } from '@lucide/vue'
import { computed, shallowRef, watch } from 'vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { CHECKS, runCheck, timeline } from './gestureChecks'

const { t } = usePlaygroundI18n()
const check = shallowRef<(typeof CHECKS)[number]>(CHECKS[0])
const time = shallowRef(0)
const at = shallowRef<number>(check.value.at)
const delay = shallowRef(300)
const distance = shallowRef(8)
const threshold = shallowRef(8)
const settings = computed(() => ({
  check: check.value,
  at: at.value,
  delay: delay.value,
  distance: distance.value,
  threshold: threshold.value,
}))
const inputs = computed(() => timeline(settings.value))
const finish = computed(() => at.value + delay.value + 50)
const done = computed(() => time.value === finish.value)
const result = computed(() => runCheck(settings.value, time.value))
const next = computed(
  () =>
    [...inputs.value.map(p => p.at), delay.value - 1, delay.value]
      .filter(ms => ms > time.value)
      .toSorted((a, b) => a - b)[0] ?? finish.value,
)

function select(item: (typeof CHECKS)[number]) {
  check.value = item
  at.value = item.at
  delay.value = 300
  distance.value = 8
  threshold.value = 8
  time.value = 0
}

watch(settings, () => {
  time.value = 0
})
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <SettingSlider
        v-model="at"
        :label="t('benchTime')"
        :min="1"
        :max="600"
      >
        {{ at }} ms
      </SettingSlider>
      <SettingSlider
        v-if="check.key !== 'benchContact' && check.key !== 'benchLimit'"
        v-model="delay"
        :label="t('benchDelay')"
        :min="100"
        :max="600"
      >
        {{ delay }} ms
      </SettingSlider>
      <template v-if="check.action === 'benchMove'">
        <SettingSlider
          v-model="distance"
          :label="t('benchDistance')"
          :min="1"
          :max="36"
        >
          {{ distance }} px
        </SettingSlider>
        <SettingSlider
          v-model="threshold"
          :label="t('benchThreshold')"
          :min="1"
          :max="24"
        >
          {{ threshold }} px
        </SettingSlider>
      </template>
    </SceneSettings>
    <div class="scene-controls px-3">
      <PlaygroundButton
        v-for="item in CHECKS"
        :key="item.key"
        class="action"
        :aria-pressed="check.key === item.key"
        @click="select(item)"
      >
        {{ t(item.key) }}
      </PlaygroundButton>
    </div>
    <div class="clock">
      <div class="readings">
        <span>
          {{ t('benchClock') }}
          <strong>{{ time }} ms</strong>
        </span>
        <span>
          {{ t('benchTimers') }}
          <b>{{ result.pending }}</b>
        </span>
        <span>
          {{ t('benchTouch') }}
          <b>{{ result.contacts }}</b>
        </span>
      </div>
      <input
        v-model.number="time"
        type="range"
        :aria-label="t('benchClock')"
        min="0"
        :max="finish"
        :aria-valuetext="time + ' ms'"
      />
      <div class="steps">
        <button
          v-for="(input, i) in inputs"
          :key="i"
          type="button"
          :class="{ past: time >= input.at }"
          @click="time = input.at"
        >
          <small>{{ input.at }} ms</small>
          {{ t(input.label) }} {{ input.detail }}
        </button>
      </div>
    </div>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :icon="RotateCcw"
        :aria-label="t('benchRestart')"
        @click="time = 0"
      />
      <PlaygroundButton
        v-for="step in [1, 10]"
        :key="step"
        class="action"
        :disabled="done"
        @click="time = Math.min(time + step, finish)"
      >
        +{{ step }} ms
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :icon="StepForward"
        :disabled="done"
        @click="time = next"
      >
        {{ t('benchStep') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :icon="Play"
        :disabled="done"
        @click="time = finish"
      >
        {{ t('benchAll') }}
      </PlaygroundButton>
    </div>
    <div class="checks">
      <div>
        {{ t('benchExpected') }}
        <code>{{ check.expected.join(' → ') || t('benchNone') }}</code>
      </div>
      <div>
        {{ t('benchActual') }}
        <code>{{ result.events.join(' → ') || t('benchNone') }}</code>
      </div>
      <strong
        role="status"
        :class="{ failed: done && !result.passed }"
      >
        {{
          t(!done ? 'benchPending' : result.passed ? 'benchPass' : 'benchFail')
        }}
      </strong>
    </div>
  </div>
</template>
<style scoped>
.clock {
  background: var(--canvas);
  padding: 18px;
  font-variant-numeric: tabular-nums;
}
.readings,
.steps {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  font-size: 13px;
}
.readings span {
  display: grid;
  gap: 6px;
  align-content: space-between;
}
.readings strong,
.readings b {
  font-size: 21px;
  color: var(--accent);
  white-space: nowrap;
}
.clock input {
  width: 100%;
  margin: 14px 0;
  height: 30px;
  cursor: ew-resize;
}
.steps {
  gap: 5px;
}
.steps button {
  flex: 1;
  display: grid;
  align-content: start;
  border-top: 3px solid var(--grid);
  padding-top: 6px;
  overflow-wrap: anywhere;
}
.steps small {
  font-size: 12px;
}
.steps .past {
  border-color: var(--reference);
  color: var(--reference);
}
.checks {
  padding: 12px 16px;
  display: grid;
  gap: 8px;
  font-size: 14px;
  border-top: 1px solid var(--grid);
}
.checks div {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  justify-content: space-between;
}
.checks code {
  overflow-wrap: anywhere;
}
.checks strong {
  color: var(--reference);
}
.checks .failed {
  color: var(--copper);
}
</style>
