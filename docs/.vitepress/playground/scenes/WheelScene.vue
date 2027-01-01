<script setup lang="ts">
import {
  LucideChevronDown,
  LucideChevronUp,
  LucideChevronsUp,
} from '@lucide/vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import { animate } from 'one-touch/animation'
import { bindTrackpad } from 'one-touch/dom'
import { createManager } from 'one-touch/manager'
import { clamp, createSnap, createSpring } from 'one-touch/physics'
import { createPan, createTap } from 'one-touch/recognizers'
import {
  computed,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
} from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Switch from '../ui/Switch.vue'
import { getNavigationIndex, isPlainKey } from '../utils/keyboard'

/**
 * Distance between adjacent stations in CSS pixels.
 */
const PITCH = 56
/**
 * Wait for the trackpad scroll burst to finish before aligning the closest row.
 */
const IDLE_MS = 130
/**
 * Synthetic flick speed in CSS pixels per millisecond.
 */
const FLICK_SPEED = 1.6
const { t } = usePlaygroundI18n()
const stops = t('stations')
const positions = stops.map((_, i) => i * PITCH)
const snap = createSnap(positions)
const last = stops.length - 1
const reduced = usePreferredReducedMotion()
const track = useTemplateRef<HTMLDivElement>('track')
const predicted = shallowRef(true)
const offset = shallowRef(2 * PITCH)
const selected = computed(() => Math.round(offset.value / PITCH))
const target = shallowRef(selected.value)
const active = shallowRef(false)
let before = offset.value
let player: ReturnType<typeof animate> | undefined
let timer: ReturnType<typeof setTimeout> | undefined
let detach: (() => void) | undefined

function stop() {
  clearTimeout(timer)
  player?.cancel()
  player = undefined
}

function move(value: number) {
  offset.value = clamp(value, 0, last * PITCH)
  target.value = selected.value
}

function settle(index: number) {
  stop()
  target.value = clamp(index, 0, last)
  const end = target.value * PITCH

  if (reduced.value === 'reduce' || offset.value === end) {
    move(end)

    return
  }

  player = animate(createSpring(offset.value, end), {
    onUpdate(state) {
      offset.value = clamp(state.value, 0, last * PITCH)
    },
  })
}

function release(speed: number) {
  settle(snap(offset.value, predicted.value ? speed : 0) / PITCH)
}

function flick() {
  move(2.35 * PITCH)
  release(FLICK_SPEED)
}

const gesture = createManager({
  plugins: [
    createPan({
      axis: 'y',
    }),
    createTap(),
  ],
  onInput(frame) {
    active.value = !frame.isLast

    if (frame.isFirst) {
      stop()
      before = offset.value
      target.value = selected.value
    }

    if (frame.type === 'cancel') {
      settle(Math.round(before / PITCH))
    } else if (frame.isLast && !player) {
      settle(selected.value)
    }
  },
  onPan({ movement }) {
    move(before - movement.y)
  },
  onPanEnd({ releaseVelocity }) {
    release(-releaseVelocity.y)
  },
  onTap({ center }) {
    const bounds = track.value?.getBoundingClientRect()

    if (bounds) {
      settle(
        Math.round(
          (offset.value + center.y - bounds.top - bounds.height / 2) / PITCH,
        ),
      )
    }
  },
})

function key(event: KeyboardEvent) {
  if (!isPlainKey(event)) {
    return
  }

  if (event.key === 'Escape') {
    if (active.value) {
      gesture.cancel()
    } else {
      settle(selected.value)
    }

    return
  }

  if (active.value) {
    return
  }

  const name = event.key.replace('Up', 'Left').replace('Down', 'Right')
  const next = getNavigationIndex(name, target.value, last)

  if (next !== undefined) {
    event.preventDefault()
    settle(next)
  }
}

onMounted(() => {
  if (!track.value) {
    return
  }

  detach = bindTrackpad(
    track.value,
    (sample, event) => {
      if (active.value || event.ctrlKey || !sample.deltaY) {
        return
      }

      if (event.cancelable) {
        event.preventDefault?.()
      }

      stop()
      move(offset.value + sample.deltaY)
      timer = setTimeout(() => settle(selected.value), IDLE_MS)
    },
    {
      passive: false,
    },
  )
})
onBeforeUnmount(() => {
  stop()
  detach?.()
})
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-4 justify-between">
      <SceneSettings>
        <label class="flex items-center justify-between py-2">
          {{ t('wheelProject') }}
          <Switch
            v-model="predicted"
            :disabled="active"
            :aria-label="t('wheelProject')"
          />
        </label>
      </SceneSettings>
      <PlaygroundButton
        class="action"
        :icon="LucideChevronsUp"
        :disabled="active"
        @click="flick"
      >
        {{ t('wheelRun') }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      role="spinbutton"
      :aria-label="t('wheel')"
      aria-describedby="scene-keys-help"
      :aria-valuemin="1"
      :aria-valuemax="stops.length"
      :aria-valuenow="selected + 1"
      :aria-valuetext="stops[selected]"
      tabindex="0"
      class="station-wheel select-none"
      @keydown="key"
    >
      <div
        ref="track"
        class="track"
        :style="{ '--pitch': PITCH + 'px' }"
        aria-hidden="true"
      >
        <div class="selection" />
        <div
          class="route"
          :style="{ transform: 'translateY(' + -offset + 'px)' }"
        >
          <div
            v-for="(stop, i) in stops"
            :key="stop"
            class="station-row"
            :class="{ chosen: i === selected }"
          >
            <span>0{{ i + 1 }}</span>
            <i />
            <b>{{ stop }}</b>
            <small>08:{{ String(i * 4).padStart(2, '0') }}</small>
          </div>
        </div>
      </div>
    </GestureSurface>
    <div class="scene-controls px-3 justify-between">
      <PlaygroundButton
        class="action"
        :icon="LucideChevronUp"
        :aria-label="t('wheelBack')"
        :disabled="active || target === 0"
        @click="settle(target - 1)"
      />
      <span role="status">
        {{ t('wheelTarget') }} ·
        <b>{{ stops[target] }}</b>
      </span>
      <PlaygroundButton
        class="action"
        :icon="LucideChevronDown"
        :aria-label="t('wheelNext')"
        :disabled="active || target === last"
        @click="settle(target + 1)"
      />
    </div>
  </div>
</template>
<style scoped>
.track {
  height: calc(5 * var(--pitch));
  position: relative;
  overflow: hidden;
  background: var(--canvas);
  cursor: ns-resize;
  font-variant-numeric: tabular-nums;
}
.track:after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    var(--canvas),
    transparent 30% 70%,
    var(--canvas)
  );
  pointer-events: none;
}
.route {
  padding-top: calc(2 * var(--pitch));
  max-width: 500px;
  margin: auto;
}
.station-row,
.selection {
  height: var(--pitch);
}
.selection {
  position: absolute;
  inset: 40% 10px auto;
  background: var(--vp-c-brand-soft);
  border-block: 1px solid var(--accent);
  border-radius: 10px;
}
.station-row {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 0 24px;
  color: var(--muted);
}
.station-row small {
  margin-left: auto;
  font-size: 14px;
}
.station-row i {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--vp-c-bg);
  border: 3px solid var(--reference);
  position: relative;
}
.station-row:not(:last-child) i:after {
  content: '';
  position: absolute;
  width: 3px;
  height: calc(var(--pitch) - 12px);
  top: 9px;
  left: 1.5px;
  background: var(--reference);
}
.chosen {
  color: var(--accent);
}
.chosen b {
  font-size: 19px;
}
.chosen i {
  background: var(--reference);
  box-shadow: 0 0 0 5px var(--vp-c-brand-soft);
}
</style>
