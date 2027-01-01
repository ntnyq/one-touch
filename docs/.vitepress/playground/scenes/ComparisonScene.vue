<script setup lang="ts">
import { useObjectUrl } from '@vueuse/core'
import { inspectRecording } from 'one-touch/devtools'
import {
  createManager,
  createRaceRule,
  createSimultaneousRule,
} from 'one-touch/manager'
import { createPan, createLongPress, createSwipe } from 'one-touch/recognizers'
import { computed, ref, shallowRef } from 'vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { sample } from './diagnostics/trace'
import TracePad from './diagnostics/TracePad.vue'

const { t } = usePlaygroundI18n()
const recording = shallowRef(sample('traceHold'))
const index = ref(recording.value.frames.length - 1)
const configs = ref([
  {
    name: 'A',
    threshold: 8,
    delay: 300,
    race: false,
  },
  {
    name: 'B',
    threshold: 24,
    delay: 500,
    race: true,
  },
])
const editing = ref(0)
const settings = computed(() => configs.value[editing.value])

function run(config: (typeof configs.value)[number]) {
  const rule = config.race ? createRaceRule : createSimultaneousRule

  return inspectRecording(recording.value, options =>
    createManager({
      ...options,
      plugins: [
        createLongPress({
          delay: config.delay,
        }),
        createPan({
          threshold: config.threshold,
        }),
        createSwipe(),
      ],
      // Timer recognizers only schedule work for subscribed events.
      onLongPress: () => undefined,
      rules: [rule('pan', 'swipe')],
    }),
  ).map(step =>
    step.entries
      .filter(e => e.kind === 'event' || e.kind === 'failure')
      .map(e => ({
        time: e.timeStamp,
        name: e.kind === 'event' ? e.event : e.plugin,
        reason: e.kind === 'failure' ? e.reason : '',
      })),
  )
}

const runs = computed(() => configs.value.map(run))
const differences = computed(() =>
  recording.value.frames.map(
    (_, i) =>
      JSON.stringify(runs.value[0]?.[i]) !== JSON.stringify(runs.value[1]?.[i]),
  ),
)
const first = computed(() => differences.value.indexOf(true))

function recent(rows: ReturnType<typeof run>) {
  return rows
    .slice(0, index.value + 1)
    .flatMap((events, i) =>
      events.map(event => ({
        ...event,
        frame: i,
      })),
    )
    .slice(-6)
}

const streams = computed(() => runs.value.map(recent))
const download = useObjectUrl(
  computed(
    () =>
      new Blob(
        [
          JSON.stringify(
            {
              recording: recording.value,
              configs: configs.value,
              results: runs.value,
            },
            null,
            2,
          ),
        ],
        {
          type: 'application/json',
        },
      ),
  ),
)

function align() {
  const [a, b] = configs.value

  if (a && b) {
    Object.assign(b, {
      ...a,
      name: 'B',
    })
  }
}
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <div class="config-picker flex gap-2">
        <PlaygroundButton
          v-for="(config, i) in configs"
          :key="config.name"
          :aria-pressed="editing === i"
          @click="editing = i"
        >
          {{ t('compareConfig') }} {{ config.name }}
        </PlaygroundButton>
      </div>
      <template v-if="settings">
        <SettingSlider
          v-model="settings.threshold"
          :label="t('benchThreshold')"
          :min="1"
          :max="100"
        >
          {{ settings.threshold }} px
        </SettingSlider>
        <SettingSlider
          v-model="settings.delay"
          :label="t('holdDelay')"
          :min="100"
          :max="800"
          :step="10"
        >
          {{ settings.delay }} ms
        </SettingSlider>
        <label>
          <input
            v-model="settings.race"
            type="checkbox"
          />
          pan + swipe · {{ t('race') }}
        </label>
      </template>
    </SceneSettings>
    <TracePad
      v-model="recording"
      v-model:index="index"
      :examples="['traceHold', 'tracePause', 'traceReverse']"
    />
    <div class="compare-actions">
      <PlaygroundButton
        class="action"
        :disabled="first < 0"
        @click="index = first"
      >
        {{ first < 0 ? t('identical') : t('difference')(first + 1) }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        @click="align"
      >
        A → B
      </PlaygroundButton>
      <a
        :href="download"
        download="gesture-comparison.json"
      >
        {{ t('savePair') }}
      </a>
    </div>
    <div class="twins">
      <section
        v-for="(config, i) in configs"
        :key="config.name"
      >
        <header>
          <strong>{{ config.name }}</strong>
          <span>
            {{ config.threshold }} px · {{ config.delay }} ms
            <br />
            {{ config.race ? t('race') : t('simultaneous') }}
          </span>
        </header>
        <p v-if="!streams[i]?.length">{{ t('noEvents') }}</p>
        <button
          v-for="(entry, j) in streams[i]"
          :key="j"
          :class="{
            divergent: differences[entry.frame],
            selected: entry.frame === index,
          }"
          @click="index = entry.frame"
        >
          <small>{{ Math.round(entry.time) }} ms</small>
          <b>{{ entry.name }}</b>
          <span v-if="entry.reason">
            {{ t('failureReason')(entry.reason) }}
          </span>
        </button>
      </section>
    </div>
  </div>
</template>
<style scoped>
.config-picker button[aria-pressed='true'] {
  background: var(--vp-c-brand-soft);
  border-color: currentColor;
}
.compare-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 10px 12px;
}
.compare-actions a {
  margin-left: auto;
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  font-size: 13px;
}
.twins {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  background: var(--vp-c-bg-soft);
  gap: 1px;
}
.twins section {
  background: var(--vp-c-bg);
  min-width: 0;
  font: 12px/1.5 monospace;
}
.twins header {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--vp-c-bg-soft);
  padding: 10px 12px;
}
.twins strong {
  font-size: 21px;
  color: var(--vp-c-brand-1);
}
.twins button {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 2px 10px;
  text-align: left;
  width: 100%;
  padding: 6px 10px;
  border-left: 3px solid transparent;
  overflow-wrap: anywhere;
}
.twins .divergent {
  border-color: #d9893e;
  background: color-mix(in srgb, #d9893e 9%, transparent);
}
.twins .selected,
.twins button:hover {
  background: var(--vp-c-brand-soft);
}
.twins small {
  font: inherit;
  color: var(--vp-c-text-1);
}
.twins button span {
  width: 100%;
  font-family: var(--vp-font-family-base);
}
.twins p {
  padding: 8px;
}
</style>
