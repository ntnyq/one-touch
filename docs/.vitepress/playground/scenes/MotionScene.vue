<script setup lang="ts">
import { createManager } from 'one-touch/manager'
import { clamp, createFriction, createInertia } from 'one-touch/physics'
import { createPan } from 'one-touch/recognizers'
import { computed, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlayback } from '../composables/usePlayback'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import PlaybackControls from './PlaybackControls.vue'

/**
 * Track positions and snap stops in the same logical pixels on every screen.
 */
const STOPS = [0, 250, 500, 750, 1000] as const
/**
 * Comparison window in milliseconds, including the tail of the decay.
 */
const DURATION_MS = 1500
/**
 * Horizontal resolution of the position curves.
 */
const PLOT_STEPS = 100
/**
 * Constant deceleration in track pixels per millisecond squared.
 */
const DECELERATION = 0.013
/**
 * Initial release in track pixels and pixels per millisecond.
 */
const SAMPLE = {
  x: 165,
  velocity: 2.1,
}
const { t } = usePlaygroundI18n()
const track = useTemplateRef<HTMLElement>('track')
const release = shallowRef(SAMPLE)
const dragging = shallowRef<number>()
const playback = usePlayback(computed(() => DURATION_MS))
const { elapsed } = playback
const extent = Math.max(...STOPS)
const models = computed(() => {
  const { x, velocity } = release.value
  const bounds = {
    min: 0,
    max: extent,
  }
  const friction = createFriction(x, velocity, DECELERATION)

  return [
    {
      name: t('inertia'),
      color: 'var(--accent)',
      sample: createInertia(x, velocity, bounds),
    },
    {
      name: t('friction'),
      color: 'var(--reference)',
      sample(time: number) {
        return {
          value: clamp(friction(time).value, 0, extent),
        }
      },
    },
    {
      name: t('snapping'),
      color: 'var(--copper)',
      sample: createInertia(x, velocity, {
        ...bounds,
        snapPoints: STOPS,
      }),
    },
  ].map(model => ({
    name: model.name,
    sample: model.sample,
    color: model.color,
    curve: Array.from(
      {
        length: PLOT_STEPS + 1,
      },
      (_, i) => {
        const time = (DURATION_MS * i) / PLOT_STEPS

        return `${time},${extent - model.sample(time).value}`
      },
    ).join(' '),
  }))
})
const lanes = computed(() =>
  models.value.map(model => ({
    name: model.name,
    color: model.color,
    curve: model.curve,
    x: dragging.value ?? model.sample(elapsed.value).value,
  })),
)

const gesture = createManager({
  plugins: [
    createPan({
      axis: 'x',
      shouldLockAxis: true,
    }),
  ],
  mapPoint({ x, y }) {
    const rect = track.value?.getBoundingClientRect()

    if (!rect?.width) {
      return {
        x,
        y,
      }
    }

    return {
      x: ((x - rect.left) * extent) / rect.width,
      y: ((y - rect.top) * extent) / rect.width,
    }
  },
  onPanStart: playback.pause,
  onPan({ center }) {
    dragging.value = clamp(center.x, 0, extent)
  },
  onPanCancel() {
    dragging.value = undefined
  },
  onPanEnd({ center, releaseVelocity }) {
    dragging.value = undefined
    release.value = {
      x: clamp(center.x, 0, extent),
      velocity: releaseVelocity.x,
    }
    playback.restart()
  },
})

function setSpeed(velocity: number) {
  gesture.cancel()
  release.value = {
    ...release.value,
    velocity,
  }
  playback.seek(DURATION_MS)
}
</script>

<template>
  <div class="stage">
    <GestureSurface
      :gesture="gesture"
      action="pan-y"
      class="motion-tracks cursor-ew-resize select-none"
    >
      <div
        ref="track"
        class="grid gap-5"
      >
        <div
          v-for="lane in lanes"
          :key="lane.name"
          :style="{ color: lane.color }"
        >
          <div
            class="flex items-center justify-between font-semibold tabular-nums"
          >
            {{ lane.name }}
            <span>{{ Math.round(lane.x) }} px</span>
          </div>
          <div class="rail">
            <i
              v-for="stop in STOPS"
              :key="stop"
              :style="{ left: (stop / extent) * 100 + '%' }"
            />
            <span :style="{ left: (lane.x / extent) * 100 + '%' }" />
          </div>
        </div>
      </div>
    </GestureSurface>
    <div class="motion-graph dotted">
      <div class="flex items-center justify-between mb-2 text-[13px]">
        <strong>{{ t('trajectory') }}</strong>
        <span>0 – {{ extent }} px</span>
      </div>
      <svg
        class="block w-full"
        :viewBox="`0 0 ${DURATION_MS} ${extent}`"
        preserveAspectRatio="none"
        role="img"
        :aria-label="t('trajectory')"
      >
        <polyline
          v-for="lane in lanes"
          :key="lane.name"
          :points="lane.curve"
          :stroke="lane.color"
          vector-effect="non-scaling-stroke"
          stroke-width="2.5"
          fill="none"
        />
        <line
          :x1="elapsed"
          :x2="elapsed"
          y1="0"
          :y2="extent"
          stroke="currentColor"
          vector-effect="non-scaling-stroke"
          stroke-dasharray="4 3"
        />
      </svg>
    </div>
    <PlaybackControls
      :playback="playback"
      :duration="DURATION_MS"
    />
  </div>
  <SceneSettings>
    <SettingSlider
      :model-value="release.velocity"
      :label="t('releaseSpeed')"
      :min="Math.min(-3, release.velocity)"
      :max="Math.max(3, release.velocity)"
      :step="0.1"
      @update:model-value="setSpeed"
    >
      {{ release.velocity.toFixed(2) }} px/ms
    </SettingSlider>
  </SceneSettings>
</template>

<style scoped>
.motion-tracks,
.motion-graph {
  padding: 22px clamp(24px, 4vw, 54px);
}
.rail {
  position: relative;
  background: var(--line);
  height: 4px;
  margin: 21px 0 14px;
}
.rail i,
.rail span {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: currentColor;
}
.rail i {
  width: 8px;
  height: 8px;
}
.rail span {
  width: 26px;
  height: 26px;
  border: 3px solid var(--vp-c-bg);
  box-shadow: 0 0 0 1.5px currentColor;
}
.motion-graph {
  border-top: 1px solid var(--line);
}
.motion-graph svg {
  height: clamp(114px, calc(var(--available) - 600px), 320px);
  overflow: visible;
}
@media (max-width: 650px) {
  .motion-tracks,
  .motion-graph {
    padding-block: 14px;
  }
  .motion-tracks > div {
    gap: 10px;
  }
}
</style>
