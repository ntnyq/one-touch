<script setup lang="ts">
import { LucidePlay, LucideSquare } from '@lucide/vue'
import { useEventListener, useRafFn } from '@vueuse/core'
import type { Point } from 'one-touch/core'
import { createManager } from 'one-touch/manager'
import { getDistance } from 'one-touch/math'
import {
  clamp,
  createBounce,
  createDecay,
  createFollow,
  getDecayTarget,
} from 'one-touch/physics'
import { createPan } from 'one-touch/recognizers'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { ARTWORK, mapArtworkPoint } from '../utils/artwork'

const MODES = ['simBounce', 'simDecay', 'simFollow'] as const
const START = {
  x: 210,
  y: 340,
}
const WALL = 34
const MAX_SPEED = 2.5
const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const mode = shallowRef<(typeof MODES)[number]>('simBounce')
const follow = computed(() => mode.value === 'simFollow')
const decay = computed(() => mode.value === 'simDecay')
const ball = shallowRef(START)
const secondary = shallowRef(START)
const target = shallowRef<Point>()
const trail = shallowRef<Point[]>([])
const active = shallowRef(false)
const restitution = shallowRef(0.72)
const friction = shallowRef(0.005)
const half = shallowRef(125)
let update: (elapsed: number, delta: number) => boolean
let started = 0
let last = 0
const { resume, pause, isActive } = useRafFn(
  () => {
    const now = performance.now()
    const done = update(now - started, now - last)

    last = now
    trail.value = [...trail.value.slice(-65), ball.value]

    if (done) {
      pause()
    }
  },
  {
    immediate: false,
  },
)

function play(step: typeof update) {
  update = step
  started = performance.now()
  last = started
  resume()
}

function followPoint(point: Point, delay: number) {
  const x = createFollow(point.x, delay)
  const y = createFollow(point.y, delay)

  return (goal: Point, delta: number) => ({
    x: x(goal.x, delta),
    y: y(goal.y, delta),
  })
}

function track() {
  const fast = followPoint(ball.value, half.value)
  const slow = followPoint(secondary.value, half.value * 3)

  play((_, delta) => {
    const goal = target.value

    if (!goal) {
      return true
    }

    ball.value = fast(goal, delta)
    secondary.value = slow(goal, delta)

    if (
      getDistance(secondary.value, goal) > 0.25
      || getDistance(ball.value, goal) > 0.25
    ) {
      return false
    }

    ball.value = goal
    secondary.value = goal

    return !active.value
  })
}

function decaySpeed(position: number, speed: number, extent: number) {
  const rate = friction.value

  return clamp(
    speed,
    (WALL - position) * rate,
    (extent - WALL - position) * rate,
  )
}

function predict(velocity: Point) {
  const options = {
    friction: friction.value,
  }

  target.value = {
    x: getDecayTarget(
      ball.value.x,
      decaySpeed(ball.value.x, velocity.x, ARTWORK.width),
      options,
    ),
    y: getDecayTarget(
      ball.value.y,
      decaySpeed(ball.value.y, velocity.y, ARTWORK.height),
      options,
    ),
  }
}

function axis(position: number, speed: number, extent: number) {
  if (decay.value) {
    return createDecay(position, decaySpeed(position, speed, extent), {
      friction: friction.value,
    })
  }

  return createBounce(position, clamp(speed, -MAX_SPEED, MAX_SPEED), {
    min: WALL,
    max: extent - WALL,
    restitution: restitution.value,
    restSpeed: 0.08,
  })
}

function launch(velocity: Point) {
  const x = axis(ball.value.x, velocity.x, ARTWORK.width)
  const y = axis(ball.value.y, velocity.y, ARTWORK.height)

  if (decay.value) {
    predict(velocity)
  }

  play(elapsed => {
    const a = x(elapsed)
    const b = y(elapsed)

    ball.value = {
      x: a.value,
      y: b.value,
    }

    return a.isDone && b.isDone
  })
}

function reset() {
  pause()
  ball.value = START
  secondary.value = START
  target.value = follow.value ? START : undefined
  trail.value = []
}

function run() {
  reset()

  if (follow.value) {
    target.value = {
      x: 765,
      y: 130,
    }
    track()
  } else {
    launch({
      x: 1.85,
      y: -0.96,
    })
  }
}

watch(mode, reset)
watch(half, () => {
  if (follow.value && isActive.value) {
    track()
  }
})
let before = START
let previous = START
let previousTarget: Point | undefined

function move(point: Point) {
  const next = {
    x: clamp(point.x, WALL, ARTWORK.width - WALL),
    y: clamp(point.y, WALL, ARTWORK.height - WALL),
  }

  if (follow.value) {
    target.value = next
  } else {
    ball.value = next
  }
}

const gesture = createManager({
  plugins: [createPan()],
  mapPoint(point) {
    return canvas.value ? mapArtworkPoint(point, canvas.value) : point
  },
  onInput(frame) {
    active.value = !frame.isLast

    if (frame.isFirst) {
      pause()
      before = ball.value
      previous = secondary.value
      previousTarget = target.value
      target.value = undefined
      trail.value = []
      move(frame.center)

      if (follow.value) {
        track()
      }
    }

    if (frame.type === 'cancel') {
      pause()
      ball.value = before
      secondary.value = previous
      target.value = previousTarget
      trail.value = []
    }
  },
  onPan({ center, releaseVelocity }) {
    move(center)

    if (decay.value) {
      predict(releaseVelocity)
    }
  },
  onPanEnd({ center, releaseVelocity }) {
    move(center)

    if (!follow.value) {
      launch(releaseVelocity)
    }
  },
})

function stop() {
  pause()

  if (follow.value) {
    target.value = ball.value
  }
}

function coords(p: Point) {
  return `${Math.round(p.x)}, ${Math.round(p.y)}`
}

useEventListener('keydown', event => {
  if (event.key === 'Escape') {
    gesture.cancel()
  }
})
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <PlaygroundButton
        v-for="key in MODES"
        :key="key"
        class="action"
        :aria-pressed="mode === key"
        :disabled="active"
        @click="mode = key"
      >
        {{ t(key) }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      keyboard
      action="none"
      class="artboard select-none"
      tabindex="0"
      role="group"
      :aria-label="t('sandbox')"
      aria-describedby="scene-keys-help"
    >
      <svg
        ref="canvas"
        viewBox="0 0 960 500"
        class="w-full block"
        aria-hidden="true"
      >
        <rect
          x="10"
          y="10"
          width="940"
          height="480"
          rx="18"
          fill="none"
          stroke="var(--grid)"
          stroke-width="6"
        />
        <g
          stroke="var(--grid)"
          stroke-width="3"
          fill="none"
        >
          <circle
            cx="480"
            cy="250"
            r="104"
          />
          <path
            d="M480 10V490M10 250H950"
            stroke-dasharray="9 10"
          />
        </g>
        <g
          v-if="target"
          stroke="var(--reference)"
          fill="none"
          stroke-width="4"
        >
          <line
            :x1="ball.x"
            :y1="ball.y"
            :x2="target.x"
            :y2="target.y"
            stroke-dasharray="9 9"
          />
          <circle
            :cx="target.x"
            :cy="target.y"
            r="31"
          />
          <path
            v-if="follow"
            :transform="'translate(' + target.x + ' ' + target.y + ')'"
            d="M-36 0H36M0 -36V36"
          />
        </g>
        <circle
          v-for="(p, i) in trail"
          :key="i"
          :cx="p.x"
          :cy="p.y"
          :r="2 + i / 6"
          fill="var(--accent)"
          :opacity="i / 110"
        />
        <circle
          v-if="follow"
          :cx="secondary.x"
          :cy="secondary.y"
          r="26"
          fill="var(--copper)"
        />
        <circle
          :cx="ball.x"
          :cy="ball.y"
          r="22"
          fill="var(--accent)"
          stroke="var(--vp-c-bg)"
          stroke-width="4"
        />
        <circle
          :cx="ball.x - 6"
          :cy="ball.y - 6"
          r="6"
          fill="white"
          opacity=".7"
        />
      </svg>
    </GestureSurface>
    <div class="metrics">
      <span>{{ t('simBall') }} · {{ coords(ball) }}</span>
      <span v-if="target">{{ t('simTarget') }} · {{ coords(target) }}</span>
    </div>
    <div class="controls">
      <SceneSettings>
        <SettingSlider
          v-if="follow"
          :label="t('simHalf')"
          v-model="half"
          :min="30"
          :max="400"
          :step="5"
        >
          {{ half }} ms
        </SettingSlider>
        <SettingSlider
          v-else-if="decay"
          :label="t('simRate')"
          v-model="friction"
          :min="0.002"
          :max="0.012"
          :step="0.001"
          :disabled="isActive || active"
        >
          {{ friction.toFixed(3) }}
        </SettingSlider>
        <SettingSlider
          v-else
          :label="t('simReturn')"
          v-model="restitution"
          :min="0"
          :max="1"
          :step="0.01"
          :disabled="isActive || active"
        >
          {{ restitution.toFixed(2) }}
        </SettingSlider>
      </SceneSettings>
      <PlaygroundButton
        class="action"
        :icon="isActive ? LucideSquare : LucidePlay"
        :disabled="active"
        @click="isActive ? stop() : run()"
      >
        {{ t(isActive ? 'simStop' : 'simLaunch') }}
      </PlaygroundButton>
    </div>
  </div>
</template>
<style scoped>
.scene-controls {
  padding-inline: 12px;
}
svg {
  background: var(--canvas);
  cursor: crosshair;
}
.metrics,
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  padding: 9px 14px;
  gap: 8px 16px;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
.metrics span + span {
  color: var(--reference);
}
</style>
