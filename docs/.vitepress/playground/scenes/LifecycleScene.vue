<script setup lang="ts">
import { createSession } from 'one-touch/core'
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { feedSample } from '../utils/feedSample'
import { installChain } from './diagnostics/plugins'

/**
 * Keep the latest lifecycle transitions in reverse chronological order.
 */
const LIMIT = 32
const { t } = usePlaygroundI18n()
const direction = ref(true)
const accept = ref(true)
const enabled = ref(true)
const threshold = ref(60)
const active = ref(false)
const events = ref<{ id: number; name: string }[]>([])
const result = ref('—')
let serial = 0

function log(name: string) {
  events.value = [
    {
      id: ++serial,
      name,
    },
    ...events.value,
  ].slice(0, LIMIT)
}

function install() {
  return installChain(
    direction.value,
    log,
    value => {
      result.value = value
    },
    () => accept.value,
  )
}

const chain = shallowRef<ReturnType<typeof install> | undefined>(install())
const installed = ref(chain.value?.threshold())
const status = ref<
  'chainReady' | 'chainRollback' | 'chainStopped' | 'chainUpdated'
>('chainReady')
const edges = computed(() => chain.value?.graph.edges ?? [])
const gesture = createSession({
  onInput(frame) {
    if (frame.isFirst) {
      result.value = '—'
    }

    active.value = !frame.isLast
    chain.value?.manager.feed(frame)
  },
})

function run() {
  feedSample(
    gesture,
    [0, 30, 75, 120].map(x => [
      {
        x,
        y: 40,
      },
    ]),
    240,
  )
}

function stop() {
  gesture.cancel()
  chain.value?.manager.destroy()
  chain.value = undefined
  status.value = 'chainStopped'
  result.value = '—'
}

function restart() {
  stop()
  chain.value = install()
  enabled.value = true
  installed.value = chain.value.threshold()
  threshold.value = installed.value ?? 60
  status.value = 'chainReady'
}

function toggle() {
  if (!chain.value) {
    return
  }

  enabled.value = !enabled.value
  const manager = chain.value.manager

  if (enabled.value) {
    manager.enable('shortcut')
  } else {
    manager.disable('shortcut')
  }

  log(enabled.value ? 'shortcut.enable' : 'shortcut.disable')
  result.value = '—'
}

function update(reject: boolean) {
  if (!chain.value) {
    return
  }

  const next = reject ? threshold.value + 1 : threshold.value
  const success = chain.value.update(next, reject)

  installed.value = chain.value.threshold()
  status.value = success ? 'chainUpdated' : 'chainRollback'
  log(success ? 'commit' : 'rollback')
  result.value = '—'
}

onBeforeUnmount(stop)
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <SettingSlider
        v-model="threshold"
        :label="t('chainThreshold')"
        :min="10"
        :max="180"
        :step="10"
      >
        {{ threshold }} px
      </SettingSlider>
      <label class="block py-2">
        <input
          type="checkbox"
          v-model="accept"
        />
        {{ t('chainAccept') }}
      </label>
      <label class="block py-2">
        <input
          type="checkbox"
          v-model="direction"
          @change="restart"
        />
        {{ t('chainDirection') }}
      </label>
    </SceneSettings>
    <div class="chain-graph">
      <div
        v-for="edge in edges"
        :key="edge.provider"
        class="edge-row"
        :class="{ optional: !edge.required, missing: !edge.installed }"
      >
        <b>{{ edge.provider }}</b>
        <span>
          {{
            t(
              !edge.installed
                ? 'chainMissing'
                : edge.required
                  ? 'chainRequired'
                  : 'chainOptional',
            )
          }}
        </span>
        <b>{{ edge.consumer }}</b>
      </div>
      <div v-if="!chain">{{ t('chainStopped') }}</div>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="pan-y"
      class="chain-pad"
    >
      <span>{{ t('chainDrag') }}</span>
      <strong>{{ result }}</strong>
    </GestureSurface>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :disabled="!chain || active"
        @click="run"
      >
        {{ t('chainRun') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :disabled="!chain || active"
        @click="toggle"
      >
        {{ t(enabled ? 'chainDisable' : 'chainEnable') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :disabled="!chain || active"
        @click="update(false)"
      >
        {{ t('chainApply') }} {{ threshold }} px
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :disabled="!chain || active"
        @click="update(true)"
      >
        {{ t('chainFail') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :disabled="!chain || active"
        @click="log(chain?.diagnose() ?? t('validOrder'))"
      >
        {{ t('chainCheck') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        @click="chain ? stop() : restart()"
      >
        {{ t(chain ? 'chainDestroy' : 'chainInstall') }}
      </PlaygroundButton>
    </div>
    <output>
      {{ t(status) }}
      <span v-if="chain">· {{ installed }} px</span>
    </output>
    <ol class="chain-log">
      <li
        v-for="entry in events"
        :key="entry.id"
      >
        <span>#{{ entry.id }}</span>
        {{ entry.name }}
      </li>
    </ol>
  </div>
</template>
<style scoped>
.chain-graph {
  background: #11293b;
  color: #ecf5ff;
  display: grid;
  gap: 14px;
  padding: 18px clamp(10px, 4vw, 48px);
  font: 13px/1.5 monospace;
}
.edge-row {
  display: grid;
  grid-template-columns: 1fr 1.5fr 1fr;
  align-items: center;
  text-align: center;
}
.edge-row b {
  padding: 8px 3px;
  border: 1px solid #5886a0;
  border-radius: 9px;
}
.edge-row span {
  position: relative;
  color: #76e9c8;
  border-bottom: 2px solid;
  padding-bottom: 3px;
  font-size: 12px;
}
.edge-row span:after {
  content: '';
  position: absolute;
  right: 0;
  bottom: -5px;
  border: 4px solid transparent;
  border-left: 7px solid currentColor;
  border-right: 0;
}
.optional span {
  color: #ffc46c;
  border-bottom-style: dashed;
}
.missing b:first-child {
  text-decoration: line-through;
}
.chain-pad {
  padding: 20px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  background: var(--vp-c-brand-soft);
  font-size: 14px;
  cursor: ew-resize;
  user-select: none;
}
output {
  display: block;
  padding: 9px 14px;
  background: var(--vp-c-bg-soft);
  font-size: 14px;
}
.chain-log {
  max-height: 160px;
  overflow: auto;
  padding: 10px 16px;
  margin: 0;
  font: 13px/1.65 monospace;
  list-style: none;
}
.chain-log span {
  color: var(--vp-c-text-2);
  display: inline-block;
  width: 4ch;
}
</style>
