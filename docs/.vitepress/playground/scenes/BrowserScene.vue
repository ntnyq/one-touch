<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { bindGesture, bindHover, consumeScroll } from 'one-touch/dom'
import { createManager } from 'one-touch/manager'
import { createPan } from 'one-touch/recognizers'
import { onBeforeUnmount, reactive, ref, useTemplateRef, watch } from 'vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Select from '../ui/Select.vue'

/**
 * Limit the event history to the latest transitions on narrow screens.
 */
const LOG_LENGTH = 6
/**
 * Browser button masks and their labels in the policy selector.
 */
const BUTTONS = [
  [1, 'btnLeft'],
  [2, 'btnRight'],
  [4, 'btnMiddle'],
  [7, 'btnAll'],
  [0, 'btnNone'],
] as const
const { t } = usePlaygroundI18n()
const target = useTemplateRef<HTMLElement>('target')
const strip = useTemplateRef<HTMLElement>('strip')
const enabled = ref(true)
const inside = ref(false)
const clicks = ref(0)
const devices = ref(['mouse', 'touch', 'pen'])
const buttons = ref(1)
const touchAction = ref('pan-y')
const flags = reactive({
  ignore: true,
  cancelOnLeave: false,
  preventClick: true,
  preventContextMenu: true,
})
const raw = ref<string[]>([])
const events = ref<string[]>([])
const distance = ref(0)
let start = 0

function append(log: string[], value: string) {
  if (log.at(-1) === value) {
    return
  }

  log.push(value)

  if (log.length > LOG_LENGTH) {
    log.shift()
  }
}

function record(event: Event) {
  append(
    raw.value,
    event.type + ('pointerType' in event ? ` ${event.pointerType}` : ''),
  )
}

function rollback() {
  if (strip.value) {
    strip.value.scrollLeft = start
  }

  distance.value = 0
}

const gesture = createManager({
  plugins: [
    createPan({
      axis: 'x',
    }),
  ],
  onInput(frame) {
    if (frame.isFirst) {
      start = strip.value?.scrollLeft ?? 0
      distance.value = 0
      events.value = ['start']
    }

    if (frame.isLast) {
      append(events.value, frame.type)
    }
  },
  onPanStart() {
    append(events.value, 'panStart')
  },
  onPan({ delta }) {
    if (strip.value) {
      distance.value += consumeScroll(strip.value, delta, 'x').x
    }

    append(events.value, 'pan')
  },
  onPanEnd() {
    append(events.value, 'panEnd')
  },
  onPanCancel() {
    rollback()
    append(events.value, 'panCancel')
  },
})
const stopBinding = watch(
  [target, enabled, devices, buttons, touchAction, flags],
  (_, __, cleanup) => {
    const node = target.value

    events.value = []
    raw.value = []
    inside.value = false
    distance.value = 0

    if (!node || !enabled.value) {
      return
    }

    const controller = new AbortController()

    bindGesture(node, gesture, {
      pointerTypes: [...devices.value],
      buttons: buttons.value,
      touchAction: touchAction.value,
      ...flags,
      ignore: flags.ignore ? 'button,input,a' : () => false,
      signal: controller.signal,
    })
    const hover = bindHover(node, value => {
      inside.value = value
    })

    cleanup(() => {
      gesture.cancel()
      hover()
      controller.abort()
    })
  },
  {
    deep: true,
    flush: 'post',
  },
)

function cancel() {
  gesture.cancel()
}

useEventListener('blur', cancel)
onBeforeUnmount(() => {
  stopBinding()
  gesture.destroy()
})
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <fieldset class="flex gap-3 flex-wrap">
        <legend>pointerTypes</legend>
        <label
          v-for="device in ['mouse', 'touch', 'pen']"
          :key="device"
        >
          <input
            v-model="devices"
            type="checkbox"
            :value="device"
          />
          {{ device }}
        </label>
      </fieldset>
      <div class="flex justify-between items-center">
        buttons
        <Select
          v-model="buttons"
          label="buttons"
          :options="BUTTONS.map(([value, key]) => ({ value, label: t(key) }))"
        />
      </div>
      <div class="flex justify-between items-center">
        touchAction
        <Select
          v-model="touchAction"
          label="touchAction"
          :options="
            ['none', 'pan-y', 'auto'].map(value => ({ value, label: value }))
          "
        />
      </div>
      <label
        v-for="(_, key) in flags"
        :key="key"
        class="block py-1"
      >
        <input
          v-model="flags[key]"
          type="checkbox"
        />
        {{ key }}
      </label>
    </SceneSettings>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        @click="enabled = !enabled"
      >
        {{ t(enabled ? 'unbindInput' : 'bindInput') }}
      </PlaygroundButton>
      <code>{{ enabled ? touchAction : '—' }}</code>
      <span class="ml-auto text-xs">
        {{ inside ? 'hover' : '—' }} · {{ Math.round(distance) }} px
      </span>
    </div>
    <div
      ref="target"
      class="target"
      :class="{ inside }"
      role="group"
      :aria-label="t('browser')"
      @pointerdown.capture="record"
      @pointermove.capture="
        e => {
          if (e.buttons) record(e)
        }
      "
      @pointerup.capture="record"
      @pointercancel.capture="record"
      @click.capture="record"
      @contextmenu.capture="record"
      @keydown.esc="cancel"
    >
      <div
        ref="strip"
        class="strip"
      >
        <img
          v-for="(image, i) in [
            'coast',
            'lake',
            'night',
            'coast',
            'lake',
            'night',
          ]"
          :key="i"
          alt=""
          draggable="false"
          :src="'/playground/' + image + '.svg'"
        />
      </div>
      <div class="form-row">
        <input
          :aria-label="t('inputNote')"
          :placeholder="t('inputNote')"
        />
        <button
          type="button"
          @click="clicks++"
        >
          {{ t('inputClick') }} · {{ clicks }}
        </button>
        <a href="#browser-events">{{ t('inputLog') }}</a>
      </div>
    </div>
    <div
      id="browser-events"
      class="events"
    >
      <div>
        <b>DOM</b>
        <code>{{ raw.join(' → ') || '—' }}</code>
      </div>
      <div>
        <b>One Touch</b>
        <code>{{ events.join(' → ') || '—' }}</code>
      </div>
    </div>
  </div>
</template>
<style scoped>
.target {
  border: 2px dashed var(--line);
  border-radius: 12px;
  margin: 6px 12px 14px;
  overflow: hidden;
  user-select: none;
}
.inside {
  border-color: var(--vp-c-brand-1);
}
.strip {
  display: flex;
  gap: 10px;
  overflow: hidden;
  cursor: grab;
  padding: 12px;
}
.strip:active {
  cursor: grabbing;
}
.strip img {
  width: clamp(144px, 32%, 330px);
  aspect-ratio: 1.2;
  object-fit: cover;
  flex-shrink: 0;
  border-radius: 8px;
  pointer-events: none;
}
.form-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 0 12px 12px;
  font-size: 14px;
}
.form-row input,
.form-row button {
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 6px 10px;
  min-height: 38px;
}
.form-row input {
  flex: 1 1 120px;
  min-width: 0;
  user-select: text;
}
.form-row a {
  text-decoration: underline;
}
.events {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1px;
  background: var(--line);
  font-size: 13px;
}
.events div {
  min-width: 0;
  background: var(--vp-c-bg-soft);
  padding: 14px;
}
.events code {
  display: block;
  overflow-wrap: anywhere;
  margin-top: 6px;
  line-height: 1.7;
}
</style>
