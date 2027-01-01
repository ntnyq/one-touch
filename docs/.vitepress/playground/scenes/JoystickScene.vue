<script setup lang="ts">
import {
  useRafFn,
  usePreferredReducedMotion,
  useEventListener,
} from '@vueuse/core'
import { restrictCircle } from 'one-touch/constraints'
import { createSession } from 'one-touch/core'
import type { Point, TouchPoint } from 'one-touch/core'
import { createJoystick } from 'one-touch/interactions'
import { getDistance } from 'one-touch/math'
import { createSpring2D } from 'one-touch/physics'
import { computed, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { mapArtworkPoint, ARTWORK } from '../utils/artwork'
import { getArrowDelta, isPlainKey } from '../utils/keyboard'

/**
 * Control centers and movement radius in artwork coordinates.
 */
const ORIGIN = {
  x: 172,
  y: 335,
}
const BOOST = {
  x: 804,
  y: 345,
}
const RADIUS = 112
const BUTTON_RADIUS = 96
/**
 * Movement in artwork units per second at full deflection.
 */
const BASE_SPEED = 220
/**
 * Avoid a jump when resuming from a suspended tab.
 */
const MAX_FRAME_MS = 40
const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const reduced = usePreferredReducedMotion()
const zone = shallowRef(16)
const knob = shallowRef(ORIGIN)
const stick = computed(() =>
  createJoystick({
    radius: RADIUS,
    deadZone: zone.value,
  }),
)
const control = computed(() => stick.value(ORIGIN, knob.value))
const bound = restrictCircle(ORIGIN, RADIUS)
const boost = shallowRef(false)
const multiplier = computed(() => (boost.value ? 2 : 1))
const speed = computed(
  () => BASE_SPEED * multiplier.value * control.value.strength,
)
const position = shallowRef({
  x: 480,
  y: 168,
})
const heading = shallowRef(-90)
const keys = new Set<string>()
let driver: number | undefined
let thrust: number | undefined
let spring: ReturnType<typeof createSpring2D> | undefined
let elapsed = 0
const { pause, resume } = useRafFn(
  ({ delta }) => {
    const ms = Math.min(MAX_FRAME_MS, delta)

    if (spring) {
      elapsed += ms
      const state = spring(elapsed)

      knob.value = state.value

      if (state.isDone) {
        spring = undefined
        pause()
      }
    }

    const { vector, angle, strength } = control.value

    if (!strength) {
      return
    }

    heading.value = angle
    const step = (BASE_SPEED * multiplier.value * ms) / 1000

    position.value = {
      x: (position.value.x + step * vector.x + ARTWORK.width) % ARTWORK.width,
      y: (position.value.y + step * vector.y + ARTWORK.height) % ARTWORK.height,
    }
  },
  {
    immediate: false,
  },
)

function steer(point: Point) {
  spring = undefined
  knob.value = bound(point)
  resume()
}

function release() {
  if (reduced.value === 'reduce') {
    knob.value = ORIGIN
    pause()

    return
  }

  elapsed = 0
  spring = createSpring2D(knob.value, ORIGIN)
  resume()
}

function reset() {
  driver = undefined
  thrust = undefined
  boost.value = false
  keys.clear()
  spring = undefined
  pause()
  knob.value = ORIGIN
}

function update(points: readonly TouchPoint[]) {
  const point = points.find(p => p.id === driver)

  if (point) {
    steer(point)
  } else if (driver !== undefined) {
    driver = undefined
    release()
  }

  if (!points.some(p => p.id === thrust)) {
    thrust = undefined
  }

  boost.value = thrust !== undefined || keys.has(' ')
}

const gesture = createSession({
  mapPoint(point) {
    return canvas.value ? mapArtworkPoint(point, canvas.value) : point
  },
  onInput(frame) {
    if (frame.type === 'cancel') {
      reset()

      return
    }

    if (frame.type === 'start') {
      for (const point of frame.changedPoints) {
        if (getDistance(point, ORIGIN) <= RADIUS + 42 && driver === undefined) {
          driver = point.id
        }

        if (
          getDistance(point, BOOST) <= BUTTON_RADIUS
          && thrust === undefined
        ) {
          thrust = point.id
        }
      }
    }

    update(frame.points)
  },
})

function cancel() {
  gesture.cancel()
  reset()
}

useEventListener('blur', cancel)

function key(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    cancel()

    return
  }

  if (
    (event.type === 'keydown' && !isPlainKey(event))
    || (!getArrowDelta(event.key) && event.key !== ' ')
  ) {
    return
  }

  event.preventDefault()

  if (event.type === 'keydown') {
    keys.add(event.key)
  } else {
    keys.delete(event.key)
  }

  boost.value = keys.has(' ') || thrust !== undefined

  if (driver !== undefined) {
    return
  }

  steerWithKeys()
}

function steerWithKeys() {
  const x = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
  const y = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))

  if (x || y) {
    steer({
      x: ORIGIN.x + x * RADIUS,
      y: ORIGIN.y + y * RADIUS,
    })
  } else {
    release()
  }
}
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-4 justify-between">
      <SceneSettings>
        <SettingSlider
          v-model="zone"
          :label="t('stickZone')"
          :min="0"
          :max="72"
        />
      </SceneSettings>
      <b>{{ t('stickSpeed') }} {{ Math.round(speed) }} / s</b>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      class="artboard joystick-pad select-none"
      role="group"
      :aria-label="t('joystick')"
      aria-describedby="scene-keys-help"
      tabindex="0"
      @keydown="key"
      @keyup="key"
      @blur="cancel"
    >
      <svg
        ref="canvas"
        viewBox="0 0 960 500"
        class="block w-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient
            id="flight-sky"
            cx=".55"
            cy=".18"
            r=".85"
          >
            <stop stop-color="#223f77" />
            <stop
              offset="1"
              stop-color="#090f2b"
            />
          </radialGradient>
          <pattern
            id="flight-dots"
            width="136"
            height="112"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 0H136V112"
              fill="none"
              stroke="#99cfff"
              stroke-opacity=".16"
            />
            <circle
              cx="33"
              cy="21"
              r="2"
              fill="#bbf6ff"
            />
            <circle
              cx="110"
              cy="90"
              r="1.5"
              fill="#91aee5"
            />
          </pattern>
        </defs>
        <rect
          width="960"
          height="500"
          fill="url(#flight-sky)"
        />
        <rect
          width="960"
          height="500"
          fill="url(#flight-dots)"
        />
        <g transform="translate(742 92) rotate(-22)">
          <circle
            r="51"
            fill="#7373ca"
          />
          <path
            d="M-47 -18Q2 -4 47 -20M-43 25Q0 41 43 25"
            stroke="#9899f9"
            stroke-width="12"
            fill="none"
          />
          <ellipse
            rx="92"
            ry="12"
            fill="none"
            stroke="#d4dcff"
            stroke-width="5"
          />
        </g>
        <g
          :transform="
            'translate('
            + position.x
            + ' '
            + position.y
            + ') rotate('
            + heading
            + ')'
          "
        >
          <path
            v-if="control.strength"
            :d="'M-14 -10L-' + (32 + speed * 0.16) + ' 0L-14 10Z'"
            fill="#ffba54"
          />
          <path
            d="M40 0L-30 -29L-16 0L-30 29Z"
            fill="#eafaff"
            stroke="#74d8ff"
            stroke-width="3"
          />
          <path
            d="M26 0L-12 -8L-6 0L-12 8Z"
            fill="#316be8"
          />
        </g>
        <g
          stroke="#93caff"
          fill="#0e2048"
          fill-opacity=".72"
          stroke-width="3"
        >
          <circle
            :cx="ORIGIN.x"
            :cy="ORIGIN.y"
            :r="RADIUS"
          />
          <circle
            :cx="ORIGIN.x"
            :cy="ORIGIN.y"
            :r="zone"
            stroke-dasharray="7 6"
            fill="#8faeff"
            fill-opacity=".23"
          />
          <circle
            :cx="knob.x"
            :cy="knob.y"
            r="39"
            fill="#8cceff"
            fill-opacity=".84"
            stroke="white"
          />
          <circle
            :cx="BOOST.x"
            :cy="BOOST.y"
            :r="BUTTON_RADIUS"
            :fill="boost ? '#097f79' : '#12375b'"
            stroke="#65ebd9"
          />
        </g>
        <path
          d="M772 334L804 308L836 334M772 355L804 329L836 355"
          fill="none"
          stroke="#93fff5"
          stroke-width="8"
        />
        <text
          :x="BOOST.x"
          y="395"
          text-anchor="middle"
          fill="white"
          font-size="28"
          font-weight="600"
        >
          {{ t('stickBoost') }}
        </text>
      </svg>
    </GestureSurface>
    <div
      class="scene-controls px-4 justify-between"
      role="status"
    >
      <b>{{ t('stickPower') }} {{ Math.round(control.strength * 100) }}%</b>
      <span>
        X {{ control.vector.x.toFixed(2) }}　Y {{ control.vector.y.toFixed(2) }}
      </span>
      <span>{{ Math.round(control.angle) }}° · {{ boost ? '2×' : '1×' }}</span>
    </div>
  </div>
</template>

<style scoped></style>
