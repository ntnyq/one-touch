<script setup lang="ts">
import { LucideArrowDown, LucideArrowUp } from '@lucide/vue'
import { usePreferredReducedMotion, useRafFn } from '@vueuse/core'
import { createSession, INPUT_TYPE } from 'one-touch/core'
import { createManager, createNestedGesture } from 'one-touch/manager'
import { clamp } from 'one-touch/physics'
import { createPan } from 'one-touch/recognizers'
import { createScroll, createScrollInertia } from 'one-touch/scroll'
import { onUnmounted, shallowRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Switch from '../ui/Switch.vue'
import { feedSample } from '../utils/feedSample'

/**
 * Height of each stop in CSS pixels.
 */
const ROW_PX = 52
/**
 * Visible stops when the sheet is expanded.
 */
const VISIBLE = 4
/**
 * Leave a visible handle and one row when collapsed.
 */
const TRAVEL_PX = ROW_PX * 3
/**
 * Limit flick speed so the sheet transition remains visible on short drags.
 */
const MAX_SPEED = 1.8
/**
 * Initial speed in CSS pixels per millisecond for the repeatable release.
 */
const SAMPLE_SPEED = 0.88
/**
 * Ignore near-stationary releases in CSS pixels per millisecond.
 */
const MIN_SPEED = 0.05
/**
 * Sample past the decay endpoint when motion is reduced.
 */
const SETTLED_MS = 10000
const { t } = usePlaygroundI18n()
const list = shallowRef(ROW_PX * 2)
const sheet = shallowRef(0)
const owner = shallowRef<'stopList' | 'stopSheet'>('stopList')
const active = shallowRef(false)
let before = [list.value, sheet.value] as const

function createSegment(name: 'stopList' | 'stopSheet', direction: number) {
  const offset = name === 'stopList' ? list : sheet
  const limit =
    name === 'stopList' ? (t('stations').length - VISIBLE) * ROW_PX : TRAVEL_PX
  let last = 0
  const session = createSession({
    onInput(frame) {
      if (frame.type === INPUT_TYPE.move) {
        offset.value = clamp(
          offset.value + (frame.center.y - last) * direction,
          0,
          limit,
        )
        owner.value = name
      }

      last = frame.center.y
    },
  })

  onUnmounted(() => session.destroy())

  return {
    gesture: session,
    accepts(_frame: unknown, delta: { x: number; y: number }) {
      const used =
        clamp(delta.y * direction, -offset.value, limit - offset.value)
        * direction

      return (
        used === delta.y || {
          x: delta.x,
          y: used,
        }
      )
    },
  }
}

// Upward travel expands the sheet first. Downward travel scrolls the list first.
const expand = createSegment('stopSheet', 1)
const inner = createSegment('stopList', -1)
const collapse = createSegment('stopSheet', 1)
const router = createNestedGesture(
  [
    {
      ...expand,
      accepts(frame, delta) {
        return frame.isFirst || (delta.y < 0 && expand.accepts(frame, delta))
      },
    },
    inner,
    {
      gesture: collapse.gesture,
    },
  ],
  {
    reselectOnDirectionChange: true,
  },
)
const reduced = usePreferredReducedMotion()
const inertia = shallowRef(true)
const speed = shallowRef(0)
let release = 0
let sample: ReturnType<typeof createScrollInertia> | undefined
let start = 0
let down = true
const { pause, resume, isActive } = useRafFn(
  () => advance(performance.now() - start),
  {
    immediate: false,
  },
)

function stop() {
  pause()
  sample = undefined
  speed.value = 0
}

function advance(ms: number) {
  if (!sample) {
    return
  }

  const state = sample(ms)
  const [first, second] = state.states

  if (!first || !second) {
    return
  }

  const previous = sheet.value

  list.value = down ? first.offset : second.offset
  sheet.value = TRAVEL_PX - (down ? second.offset : first.offset)
  owner.value = (down ? sheet.value !== previous : list.value === 0)
    ? 'stopSheet'
    : 'stopList'
  speed.value = -state.velocity

  if (state.isDone) {
    stop()
  }
}

function coast(velocity: number) {
  if (!inertia.value || Math.abs(velocity) < MIN_SPEED) {
    return
  }

  const stops = createScroll(
    t('stations').length * ROW_PX,
    VISIBLE * ROW_PX,
    list.value,
  )
  // Use the expanded height as the outer offset. Both offsets then decrease on a downward flick.
  const panel = createScroll(TRAVEL_PX, 0, TRAVEL_PX - sheet.value)

  down = velocity > 0
  sample = createScrollInertia(
    down ? [stops, panel] : [panel, stops],
    -clamp(velocity, -MAX_SPEED, MAX_SPEED),
  )
  start = performance.now()

  if (reduced.value === 'reduce') {
    advance(SETTLED_MS)
  } else {
    resume()
  }
}

function demo() {
  stop()
  list.value = ROW_PX * 2
  sheet.value = 0
  owner.value = 'stopList'
  drag(ROW_PX)
  coast(SAMPLE_SPEED)
}

const gesture = createManager({
  plugins: [
    createPan({
      axis: 'y',
    }),
  ],
  onPanEnd(event) {
    release = event.releaseVelocity.y
  },
  onInput(frame) {
    if (frame.isFirst) {
      stop()
      release = 0
      before = [list.value, sheet.value]
    }

    active.value = !frame.isLast
    router.feed(frame)

    if (frame.type === INPUT_TYPE.end && frame.isLast && frame.rawEvent) {
      coast(release)
    }

    if (frame.type === INPUT_TYPE.cancel) {
      list.value = before[0]
      sheet.value = before[1]
      owner.value = sheet.value ? 'stopSheet' : 'stopList'
    }
  },
})

onUnmounted(() => router.destroy())

function drag(y: number) {
  feedSample(
    gesture,
    [
      [
        {
          x: 0,
          y: 0,
        },
      ],
      [
        {
          x: 0,
          y,
        },
      ],
    ],
    400,
  )
}
</script>

<template>
  <div class="stage">
    <GestureSurface
      @keydown.esc="stop"
      class="nested-surface select-none cursor-ns-resize"
      keyboard
      tabindex="0"
      role="group"
      :aria-label="t('nested')"
      aria-describedby="scene-keys-help"
      :gesture="gesture"
      action="none"
    >
      <div
        class="sheet"
        :style="{ transform: `translateY(${sheet}px)` }"
      >
        <div class="handle">
          <strong>{{ t('stopSheet') }}</strong>
          <span>{{ Math.round(sheet) }} px</span>
        </div>
        <div
          class="overflow-hidden"
          :style="{ height: ROW_PX * VISIBLE + 'px' }"
        >
          <div :style="{ transform: `translateY(-${list}px)` }">
            <div
              v-for="(stop, i) in t('stations')"
              :key="stop"
              class="stop"
              :style="{ height: ROW_PX + 'px' }"
            >
              <b>0{{ i + 1 }}</b>
              {{ stop }}
              <small class="ml-auto">{{ i * 4 }} min</small>
            </div>
          </div>
        </div>
      </div>
    </GestureSurface>
    <div
      class="scene-controls px-3 justify-around"
      role="status"
    >
      <strong :class="{ current: owner === 'stopList' }">
        {{ t('stopList') }} · {{ Math.round(list) }} px
      </strong>
      <strong :class="{ current: owner === 'stopSheet' }">
        {{ t('stopSheet') }} · {{ Math.round(sheet) }} px
      </strong>
    </div>
  </div>
  <div class="scene-controls">
    <PlaygroundButton
      class="action"
      :disabled="active"
      :icon="LucideArrowDown"
      @click="drag(TRAVEL_PX)"
    >
      {{ t('pullDown') }}
    </PlaygroundButton>
    <PlaygroundButton
      class="action"
      :disabled="active"
      :icon="LucideArrowUp"
      @click="drag(-TRAVEL_PX)"
    >
      {{ t('pushUp') }}
    </PlaygroundButton>
    <SceneSettings>
      <label class="flex items-center justify-between py-2">
        {{ t('coastMode') }}
        <Switch
          v-model="inertia"
          @update:model-value="stop"
          :aria-label="t('coastMode')"
        />
      </label>
    </SceneSettings>
    <PlaygroundButton
      class="action"
      :disabled="active"
      @click="isActive ? stop() : demo()"
    >
      {{ t(isActive ? 'coastStop' : 'coastDemo') }}
    </PlaygroundButton>
    <span>{{ speed.toFixed(2) }} px/ms</span>
  </div>
</template>

<style scoped>
.nested-surface {
  height: clamp(345px, 51vh, 550px);
  position: relative;
  overflow: hidden;
  background: #93cddd url('/playground/harbor.svg') center/auto 320%;
}
.sheet {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: min(94%, 520px);
  translate: -50% 0;
  background: var(--vp-c-bg);
  border-radius: 22px 22px 0 0;
  box-shadow: 0 0 28px #132a5430;
}
.handle,
.stop {
  display: flex;
  gap: 16px;
  align-items: center;
  padding: 0 22px;
  border-bottom: 1px solid var(--line);
}
.handle {
  height: 64px;
  justify-content: space-between;
  padding-top: 12px;
}
.handle:before {
  content: '';
  position: absolute;
  top: 10px;
  left: 45%;
  width: 10%;
  height: 4px;
  border-radius: 3px;
  background: var(--line);
}
.stop b {
  color: var(--accent);
  font-family: monospace;
}
</style>
