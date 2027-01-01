<script setup lang="ts">
import { LucideArrowLeftRight } from '@lucide/vue'
import { createManager, validatePlugins } from 'one-touch/manager'
import { definePlugin, event } from 'one-touch/plugin'
import { createPan } from 'one-touch/recognizers'
import { computed, shallowRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { feedSample } from '../utils/feedSample'

/**
 * Track length and maximum threshold in CSS pixels.
 */
const RANGE_PX = 240
/**
 * Keep the most recent lifecycle and delivery events visible.
 */
const HISTORY_SIZE = 7
const { t } = usePlaygroundI18n()
const threshold = shallowRef(100)
const enabled = shallowRef(true)
const reversed = shallowRef(false)
const active = shallowRef(false)
const distance = shallowRef(0)
const hit = shallowRef<number>()
const log = shallowRef<string[]>([])

function record(name: string) {
  log.value = [...log.value, name].slice(-HISTORY_SIZE)
}

const pan = createPan({
  axis: 'x',
})
const milestone = definePlugin({
  name: 'milestone',
  requires: [pan],
  defaults: {
    distance: threshold.value,
  },
  events: {
    reached: event<number>(),
  },
  setup({ subscribe, options, emit, onReset }) {
    let fired = false

    record('setup')
    subscribe('pan', motion => {
      const travel = Math.abs(motion.movement.x)

      if (!fired && travel >= options.distance) {
        fired = true
        emit('reached', Math.round(travel))
      }
    })
    onReset(() => record('reset'))

    return {
      onStart() {
        fired = false
        record('start')
      },
      onEnd() {
        record('end')
      },
    }
  },
})
const issue = computed(
  () =>
    validatePlugins(reversed.value ? [milestone, pan] : [pan, milestone])[0],
)
const gesture = createManager({
  plugins: [pan, milestone],
  onInput(frame) {
    active.value = !frame.isLast

    if (frame.isFirst) {
      clear()
    }
  },
  onPanStart() {
    record('panStart')
  },
  onPan({ movement }) {
    distance.value = Math.round(Math.abs(movement.x))
  },
  onPanCancel() {
    clear()
    record('cancel')
  },
  onReached(value) {
    hit.value = value
    record('reached')
  },
})

function clear() {
  distance.value = 0
  hit.value = undefined
}

function configure() {
  clear()
  gesture.updateOptions({
    milestone: {
      distance: threshold.value,
    },
  })
}

function toggle() {
  enabled.value = !enabled.value
  clear()

  if (enabled.value) {
    gesture.enable('milestone')
  } else {
    gesture.disable('milestone')
  }

  record(enabled.value ? 'enable' : 'disable')
}

function run() {
  feedSample(
    gesture,
    [0, 40, 80, 120, 160, 180].map(x => [
      {
        x,
        y: 0,
      },
    ]),
    300,
  )
}
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :aria-pressed="enabled"
        :disabled="active"
        @click="toggle"
      >
        {{ t('milestoneLabel') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :disabled="active"
        @click="run"
      >
        {{ t('samplePlugin') }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="pan-y"
      class="plugin-surface dotted cursor-ew-resize select-none"
      keyboard
      tabindex="0"
      role="group"
      :aria-label="t('plugin')"
      aria-describedby="scene-keys-help"
    >
      <div class="flex justify-between gap-2 flex-wrap">
        <b>pan · {{ distance }} px</b>
        <strong
          role="status"
          :class="{ baseline: hit !== undefined }"
        >
          {{ hit === undefined ? t('none') : 'reached · ' + hit + ' px' }}
        </strong>
      </div>
      <div class="meter">
        <div :style="{ width: Math.min(distance / RANGE_PX, 1) * 100 + '%' }" />
        <b :style="{ left: (threshold / RANGE_PX) * 100 + '%' }">
          {{ threshold }}
        </b>
      </div>
    </GestureSurface>
    <SceneSettings>
      <SettingSlider
        v-model="threshold"
        :label="t('limitLabel')"
        :min="40"
        :max="RANGE_PX"
        :step="20"
        :disabled="active"
        @update:model-value="configure"
      >
        {{ threshold }} px
      </SettingSlider>
    </SceneSettings>
    <div class="inspect">
      <strong>{{ t('eventsLabel') }}</strong>
      <div class="flex flex-wrap items-center gap-2 my-3">
        <code
          v-for="(entry, i) in log"
          :key="i"
          :class="{ baseline: entry === 'reached' }"
        >
          {{ entry }}
        </code>
      </div>
      <div class="scene-controls">
        <b>{{ t('checkOrder') }}</b>
        <PlaygroundButton
          class="action"
          :icon="LucideArrowLeftRight"
          :aria-pressed="reversed"
          @click="reversed = !reversed"
        >
          {{ t('swapOrder') }}
        </PlaygroundButton>
      </div>
      <div
        class="flex gap-3 items-center flex-wrap"
        role="status"
      >
        <code>{{ reversed ? 'milestone → pan' : 'pan → milestone' }}</code>
        <b :class="issue ? 'pending' : 'baseline'">
          {{ issue?.code ?? t('validOrder') }}
        </b>
      </div>
    </div>
  </div>
</template>
<style scoped>
.plugin-surface {
  padding: 32px 26px 60px;
  border-block: 1px solid var(--line);
}
.meter {
  height: 10px;
  background: var(--grid);
  position: relative;
  margin-top: 32px;
}
.meter div {
  height: 100%;
  background: var(--accent);
}
.meter b {
  position: absolute;
  top: 20px;
  transform: translateX(-50%);
  color: var(--copper);
}
.meter b:before {
  content: '';
  position: absolute;
  top: -30px;
  height: 28px;
  left: 50%;
  border-left: 3px solid;
}
.inspect {
  border-top: 1px solid var(--line);
  padding: 22px;
}
code {
  padding: 5px 9px;
  background: var(--canvas);
  border: 1px solid var(--line);
  border-radius: 5px;
  font-size: 13px;
}
</style>
