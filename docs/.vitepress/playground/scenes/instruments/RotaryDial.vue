<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { createSession } from 'one-touch/core'
import type { Point } from 'one-touch/core'
import { bindWheel } from 'one-touch/dom'
import { createRotate } from 'one-touch/interactions'
import { clamp } from 'one-touch/physics'
import {
  computed,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
} from 'vue'
import GestureSurface from '../../components/GestureSurface.vue'
import { isPlainKey } from '../../utils/keyboard'
import RepeatButton from './RepeatButton.vue'

const LIMIT = 150
const TICKS = Array.from(
  {
    length: 12,
  },
  (_, i) => i * 30,
)
const props = defineProps<{
  label: string
  initial: number
  min?: number
  max?: number
  step: number
  unit: string
  snap: boolean
}>()
const face = useTemplateRef<SVGSVGElement>('face')
const value = shallowRef(props.initial)
const display = computed(() => value.value + props.unit)
const bounded = computed(
  () => props.min !== undefined && props.max !== undefined,
)
const degrees = computed(() =>
  bounded.value
    ? ((value.value - (props.min ?? 0)) / span.value) * 2 * LIMIT - LIMIT
    : value.value,
)
const span = computed(() => (props.max ?? 0) - (props.min ?? 0))
const active = shallowRef(false)
let before = props.initial
let raw = 0
let previous: Point | undefined
let rotate: ReturnType<typeof createRotate>

function setValue(next: number) {
  const rounded = Math.round(next / props.step) * props.step

  value.value = bounded.value
    ? clamp(rounded, props.min ?? 0, props.max ?? 0)
    : rounded
}

function start(point: Point) {
  const rect = face.value?.getBoundingClientRect()

  if (!rect) {
    return
  }

  before = value.value
  raw = degrees.value
  previous = point
  rotate = createRotate({
    center: {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    },
    snapAngles: props.snap ? TICKS : [],
  })
}

function turn(point: Point) {
  if (!previous) {
    return
  }

  const result = rotate(previous, point, raw)

  previous = point
  raw = bounded.value
    ? clamp(result.rawRotation, -LIMIT, LIMIT)
    : result.rawRotation
  setValue(
    bounded.value
      ? (props.min ?? 0)
          + ((result.rotation + LIMIT) / (2 * LIMIT)) * span.value
      : result.rotation,
  )
}

const gesture = createSession({
  onInput(frame) {
    active.value = !frame.isLast

    if (frame.type === 'cancel') {
      value.value = before
      previous = undefined

      return
    }

    const point = frame.points[0]

    if (!point) {
      return
    }

    if (frame.isFirst) {
      start(point)
    } else if (frame.type === 'move' && frame.points.length === 1) {
      turn(point)
    } else {
      previous = point
    }
  },
})

function adjust(direction: number) {
  if (!active.value) {
    setValue(value.value + direction * props.step)
  }
}

function handleKey(event: KeyboardEvent) {
  if (!isPlainKey(event) || active.value) {
    return
  }

  if (event.key === 'Home') {
    setValue(props.initial)
  } else if (['ArrowRight', 'ArrowUp'].includes(event.key)) {
    adjust(1)
  } else if (['ArrowLeft', 'ArrowDown'].includes(event.key)) {
    adjust(-1)
  } else {
    return
  }

  event.preventDefault()
}

useEventListener('keydown', event => {
  if (event.key === 'Escape') {
    gesture.cancel()
  }
})
let detach: (() => void) | undefined

onMounted(() => {
  if (face.value) {
    detach = bindWheel(
      face.value,
      event => {
        if (!event.deltaY || event.ctrlKey || active.value) {
          return
        }

        event.preventDefault?.()
        adjust(-Math.sign(event.deltaY))
      },
      {
        passive: false,
      },
    )
  }
})
onBeforeUnmount(() => detach?.())
</script>
<template>
  <div class="instrument">
    <GestureSurface
      :gesture="gesture"
      action="none"
      role="spinbutton"
      :aria-label="label"
      :aria-valuenow="value"
      :aria-valuetext="display"
      :aria-valuemin="min"
      :aria-valuemax="max"
      tabindex="0"
      @keydown="handleKey"
      class="knob select-none"
    >
      <svg
        ref="face"
        viewBox="-100 -100 200 200"
        aria-hidden="true"
      >
        <circle
          r="77"
          fill="var(--vp-c-bg)"
          stroke="var(--grid)"
          stroke-width="2"
        />
        <g
          v-for="i in 60"
          :key="i"
          :transform="'rotate(' + (i * 6 - 180) + ')'"
        >
          <path
            v-if="!bounded || Math.abs(i * 6 - 180) <= 150"
            :d="i % 5 ? 'M0 -88V-93' : 'M0 -82V-96'"
            :stroke="i % 5 ? 'var(--grid)' : 'var(--tone)'"
            stroke-width="3"
          />
        </g>
        <g :transform="'rotate(' + degrees + ')'">
          <path
            d="M0 -39V-70"
            stroke="var(--tone)"
            stroke-width="7"
            stroke-linecap="round"
          />
        </g>
        <circle
          r="34"
          fill="var(--canvas)"
          stroke="var(--grid)"
        />
        <circle
          r="6"
          fill="var(--tone)"
        />
      </svg>
    </GestureSurface>
    <div class="readout">
      <strong>{{ label }}</strong>
      <b>{{ display }}</b>
      <div class="buttons">
        <RepeatButton
          v-for="n in [-1, 1]"
          :key="n"
          :label="label + (n > 0 ? ' +' : ' −')"
          :increase="n > 0"
          @step="adjust(n)"
        />
      </div>
    </div>
  </div>
</template>
<style scoped>
.instrument,
.readout {
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.instrument {
  padding: 12px;
}
.knob {
  width: min(100%, 215px);
  cursor: grab;
  border-radius: 50%;
}
.knob:focus-visible {
  outline: 2px solid var(--accent);
}
.knob svg {
  display: block;
  width: 100%;
}
.readout b {
  font-variant-numeric: tabular-nums;
  color: var(--tone);
  font-size: 22px;
  overflow-wrap: anywhere;
}
.buttons {
  display: flex;
  gap: 10px;
}
@media (max-width: 600px) {
  .instrument {
    flex-direction: row;
    justify-content: space-evenly;
    border-bottom: 1px solid var(--grid);
  }
  .knob {
    width: min(49%, 155px);
  }
  .readout {
    width: 44%;
  }
}
</style>
