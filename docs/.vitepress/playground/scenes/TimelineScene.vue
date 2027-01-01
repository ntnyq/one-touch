<script setup lang="ts">
import { LucidePause, LucidePlay } from '@lucide/vue'
import {
  createTimeline,
  createAnimationController,
  parallel,
  sequence,
  delay,
  repeat,
} from 'one-touch/animation'
import { createSession } from 'one-touch/core'
import { createTween, createSpring } from 'one-touch/physics'
import {
  computed,
  shallowRef,
  onBeforeUnmount,
  watch,
  useTemplateRef,
} from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Switch from '../ui/Switch.vue'
import { mapBoundedPoint, ARTWORK } from '../utils/artwork'

const { t } = usePlaygroundI18n()
const span = 800
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const together = shallowRef(false)
const delayed = shallowRef(false)
const twice = shallowRef(false)
const spring = shallowRef(false)
const elapsed = shallowRef(0)
const playing = shallowRef(false)
const wait = computed(() => (delayed.value ? 300 : 0))
const cycle = computed(() => wait.value + span * (together.value ? 1 : 3))
const duration = computed(() => cycle.value * (twice.value ? 2 : 1))
const tween = createTween(0, 1, {
  duration: span,
})
const bounce = createSpring(0, 1, {
  frequency: 0.012,
  restDistance: 0.001,
})
// Rebuild the short timeline at each seek so reverse seeking also resets completed tracks.
const pose = computed(() => {
  const values: [number, number, number] = [0, 0, 0]
  const tracks = values.map((_, i) => {
    const render = createTimeline(spring.value ? bounce : tween, state => {
      values[i] = state.value
    })

    // End exactly on the track boundary even when the next frame arrives late.
    return () => {
      const step = render()

      return (ms: number) => {
        step(Math.min(ms, span))

        if (ms >= span) {
          values[i] = 1

          return span
        }

        return undefined
      }
    }
  })
  const group = together.value ? parallel(...tracks) : sequence(...tracks)
  const program = repeat(
    sequence(() => {
      values.fill(0)

      return delay(wait.value)()
    }, group),
    twice.value ? 2 : 1,
  )

  program()(elapsed.value)

  return {
    x: 140 + 680 * values[0],
    rotation: 270 * values[1],
    scale: 0.7 + 0.65 * values[2],
  }
})
let player: ReturnType<typeof createAnimationController> | undefined

function seek(ms: number) {
  player?.cancel()
  player = undefined
  playing.value = false
  elapsed.value = ms
}

function toggle() {
  if (playing.value) {
    player?.pause()
    playing.value = false

    return
  }

  playing.value = true

  if (player) {
    player.resume()

    return
  }

  const offset = elapsed.value >= duration.value ? 0 : elapsed.value

  player = createAnimationController(
    createTimeline(
      createTween(offset, duration.value, {
        duration: duration.value - offset,
      }),
      s => {
        elapsed.value = s.value
      },
    ),
    {
      onComplete() {
        playing.value = false
        player = undefined
      },
    },
  )
  player.play()
}

watch([together, delayed, twice, spring], () => seek(0))
onBeforeUnmount(() => player?.cancel())
let before = 0
const gesture = createSession({
  onInput(frame) {
    if (frame.isFirst) {
      before = elapsed.value
    }

    if (frame.type === 'cancel') {
      seek(before)
    } else if (canvas.value && frame.points.length) {
      seek(
        Math.round(
          (mapBoundedPoint(frame.center, canvas.value).x / ARTWORK.width)
            * duration.value,
        ),
      )
    }
  },
})
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <PlaygroundButton
        v-for="flag in [false, true]"
        :key="String(flag)"
        class="action"
        :aria-pressed="together === flag"
        @click="together = flag"
      >
        {{ t(flag ? 'tlParallel' : 'tlSeries') }}
      </PlaygroundButton>
      <SceneSettings>
        <label class="flex items-center justify-between py-2">
          {{ t('tlDelay') }}
          <Switch
            v-model="delayed"
            :aria-label="t('tlDelay')"
          />
        </label>
        <label class="flex items-center justify-between py-2">
          {{ t('tlRepeat') }}
          <Switch
            v-model="twice"
            :aria-label="t('tlRepeat')"
          />
        </label>
        <label class="flex items-center justify-between py-2">
          {{ t('tlSpring') }}
          <Switch
            v-model="spring"
            :aria-label="t('tlSpring')"
          />
        </label>
      </SceneSettings>
    </div>
    <GestureSurface
      class="artboard cursor-ew-resize"
      :gesture="gesture"
      action="none"
    >
      <svg
        ref="canvas"
        viewBox="0 0 960 320"
        class="block w-full pointer-events-none"
        aria-hidden="true"
      >
        <rect
          width="960"
          height="320"
          fill="var(--canvas)"
        />
        <path
          d="M140 160H820"
          stroke="var(--grid)"
          stroke-width="5"
          stroke-dasharray="10 10"
        />
        <circle
          v-for="x in [140, 820]"
          :key="x"
          :cx="x"
          cy="160"
          r="88"
          fill="none"
          stroke="var(--grid)"
          stroke-width="3"
        />
        <g
          :transform="
            'translate('
            + pose.x
            + ' 160) rotate('
            + pose.rotation
            + ') scale('
            + pose.scale
            + ')'
          "
        >
          <rect
            x="-66"
            y="-66"
            width="132"
            height="132"
            rx="34"
            fill="#365ade"
          />
          <path
            d="M-43 29L-8 -20L14 8L30 -9L55 29Z"
            fill="#a9f2dc"
          />
          <circle
            cx="26"
            cy="-31"
            r="13"
            fill="#ffdc85"
          />
        </g>
      </svg>
    </GestureSurface>
    <div class="tracks">
      <div
        v-for="(name, i) in t('tlTracks')"
        :key="name"
        class="track"
      >
        <span>{{ name }}</span>
        <div class="lane">
          <i
            v-for="pass in twice ? 2 : 1"
            :key="pass"
            :style="{
              left:
                (((pass - 1) * cycle + wait + (together ? 0 : i * span))
                  / duration)
                  * 100
                + '%',
              width: (span / duration) * 100 + '%',
            }"
          />
          <b :style="{ left: (elapsed / duration) * 100 + '%' }" />
        </div>
      </div>
    </div>
    <div class="scene-controls px-4">
      <PlaygroundButton
        class="primary"
        :icon="playing ? LucidePause : LucidePlay"
        :aria-label="t(playing ? 'pause' : 'play')"
        @click="toggle"
      />
      <input
        class="min-w-0 flex-1"
        type="range"
        min="0"
        :max="duration"
        :value="elapsed"
        :aria-label="t('elapsed')"
        @input="seek(($event.target as HTMLInputElement).valueAsNumber)"
      />
      <span>{{ Math.round(elapsed) }} / {{ duration }} ms</span>
    </div>
  </div>
</template>
<style scoped>
.tracks {
  padding: 16px 24px 0;
}
.track {
  display: grid;
  grid-template-columns: 5.5em 1fr;
  align-items: center;
  height: 30px;
}
.lane {
  height: 13px;
  background: var(--vp-c-bg-soft);
  position: relative;
  border-radius: 4px;
}
.lane i,
.lane b {
  position: absolute;
  border-radius: 4px;
  height: 100%;
  background: var(--accent);
  border-right: 1px solid var(--vp-c-bg);
}
.track:nth-child(2) i {
  background: var(--reference);
}
.track:last-child i {
  background: var(--copper);
}
.lane b {
  top: -9px;
  height: 31px;
  width: 3px;
  background: var(--vp-c-text-1);
}
</style>
