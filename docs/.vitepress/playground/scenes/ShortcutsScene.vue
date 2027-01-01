<script setup lang="ts">
import { INPUT_TYPE } from 'one-touch/core'
import type { GestureFrame, Point, TouchPoint } from 'one-touch/core'
import { createManager } from 'one-touch/manager'
import {
  createTwoFingerTap,
  createMultiFingerTap,
  createMultiFingerMultiTap,
  createMultiFingerLongPress,
  createMultiFingerPan,
  createMultiFingerSwipe,
} from 'one-touch/recognizers'
import { onBeforeUnmount, ref, shallowRef, useTemplateRef, watch } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'

/**
 * Delay undo until the two-finger double tap window has closed.
 */
const INTERVAL_MS = 300
/**
 * Simulated commands and the number of contacts sent to the recognizers.
 */
const COMMANDS = [
  ['undoStroke', 2],
  ['redoStroke', 2],
  ['panSheet', 2],
  ['nextLayer', 3],
  ['brushMenu', 3],
  ['focusSheet', 4],
] as const
/**
 * Ink colors for the two editable layers.
 */
const COLORS = ['#126657', '#ad4325', '#51409b'] as const
const { t } = usePlaygroundI18n()
const paper = useTemplateRef<SVGSVGElement>('paper')

type Stroke = { path: string; color: string }
const layers = ref<
  [{ lines: Stroke[]; redo: Stroke[] }, { lines: Stroke[]; redo: Stroke[] }]
>([
  {
    lines: [
      {
        path: 'M40 168 Q75 145 108 106 L130 126 L176 74 L252 153 L266 139 L315 169 M90 177 H264 M144 193 H212 M152 103 L166 109 L179 98 L194 108 L199 99',
        color: COLORS[0],
      },
    ],
    redo: [],
  },
  {
    lines: [
      {
        path: 'M209 77 a23 23 0 1 1 46 0 a23 23 0 1 1 -46 0 M251 42 l7 -10 M268 61 l13 -4 M269 87 l13 3 M232 39 v-12',
        color: COLORS[1],
      },
    ],
    redo: [],
  },
])
const layer = ref<0 | 1>(0)
const ink = ref<string>(COLORS[0])
const menu = ref(false)
const focus = ref(false)
const drawing = ref('')
const shift = ref({
  x: 0,
  y: 0,
})
let start = shift.value
let single = false
const action = ref('—')
const timings = ref<{ id: number; down: number; up?: number }[]>([])
const active = shallowRef<readonly TouchPoint[]>([])
const gap = ref(140)
const release = ref(140)
const hold = ref(500)
const taps = ref(2)
const fingers = ref(4)
let undoTimer: ReturnType<typeof setTimeout> | undefined
let sampleTimer: ReturnType<typeof setTimeout> | undefined

function settings() {
  const timing = {
    maxPressInterval: gap.value,
    maxReleaseInterval: release.value,
  }

  return {
    twoFingerTap: timing,
    multiFingerMultiTap: {
      ...timing,
      count: taps.value,
    },
    multiFingerTap: {
      ...timing,
      pointers: fingers.value,
    },
    multiFingerLongPress: {
      maxPressInterval: gap.value,
      delay: hold.value,
    },
    multiFingerPan: {
      maxPressInterval: gap.value,
    },
    multiFingerSwipe: timing,
  }
}

function mapPoint(p: Point) {
  const { x, y } = new DOMPoint(p.x, p.y).matrixTransform(
    paper.value?.getScreenCTM()?.inverse(),
  )

  return {
    x,
    y,
  }
}

function recordTimes(frame: GestureFrame) {
  for (const p of frame.changedPoints) {
    if (frame.type === INPUT_TYPE.start) {
      timings.value.push({
        id: p.id,
        down: Math.round(frame.duration),
      })
    }

    if (frame.type === INPUT_TYPE.end || frame.type === INPUT_TYPE.cancel) {
      const entry = timings.value.find(
        item => item.id === p.id && item.up === undefined,
      )

      if (entry) {
        entry.up = Math.round(frame.duration)
      }
    }
  }
}

const initial = settings()
const gesture = createManager({
  plugins: [
    createTwoFingerTap(initial.twoFingerTap),
    createMultiFingerMultiTap({
      ...initial.multiFingerMultiTap,
      pointers: 2,

      interval: INTERVAL_MS,
    }),
    createMultiFingerLongPress({
      ...initial.multiFingerLongPress,
      pointers: 3,
    }),
    createMultiFingerPan({
      ...initial.multiFingerPan,
      pointers: 2,
    }),
    createMultiFingerSwipe({
      ...initial.multiFingerSwipe,
      pointers: 3,
    }),
    createMultiFingerTap({
      ...initial.multiFingerTap,
    }),
  ],
  mapPoint,
  onInput(frame) {
    if (frame.isFirst) {
      clearTimeout(sampleTimer)
    }

    active.value = frame.points

    if (frame.isFirst) {
      timings.value = []
      single = frame.points.length === 1
      start = shift.value
    }

    recordTimes(frame)

    if (frame.points.length > 1 || frame.type === INPUT_TYPE.cancel) {
      single = false
      drawing.value = ''
    }

    if (!single) {
      return
    }

    const { x, y } = frame.center
    const point = `${(x - start.x).toFixed(1)} ${(y - start.y).toFixed(1)}`

    if (frame.isFirst) {
      drawing.value = `M${point} l0.1 0`
    } else if (frame.isLast) {
      const current = layers.value[layer.value]

      current.lines.push({
        path: drawing.value,
        color: ink.value,
      })
      current.redo = []
      drawing.value = ''
      action.value = 'draw'
    } else {
      drawing.value += ` L${point}`
    }
  },
  onTwoFingerTap() {
    const current = layers.value[layer.value]

    clearTimeout(undoTimer)
    undoTimer = setTimeout(() => {
      const line = current.lines.pop()

      if (line) {
        current.redo.push(line)
      }

      action.value = 'twoFingerTap'
    }, INTERVAL_MS)
  },
  onMultiFingerMultiTap() {
    clearTimeout(undoTimer)
    const current = layers.value[layer.value]
    const line = current.redo.pop()

    if (line) {
      current.lines.push(line)
    }

    action.value = 'multiFingerMultiTap'
  },
  onMultiFingerPan({ movement }) {
    shift.value = {
      x: start.x + movement.x,
      y: start.y + movement.y,
    }
    action.value = 'multiFingerPan'
  },
  onMultiFingerPanCancel() {
    shift.value = start
  },
  onMultiFingerSwipe() {
    layer.value = layer.value === 0 ? 1 : 0
    action.value = 'multiFingerSwipe'
  },
  onMultiFingerLongPress() {
    menu.value = !menu.value
    action.value = 'multiFingerLongPress'
  },
  onMultiFingerTap() {
    focus.value = !focus.value
    action.value = 'multiFingerTap'
  },
})

function clearTimers() {
  clearTimeout(undoTimer)
  clearTimeout(sampleTimer)
}

watch([gap, release, hold, taps, fingers], () => {
  clearTimers()
  gesture.cancel()
  gesture.updateOptions(settings())
})
onBeforeUnmount(clearTimers)

function projectContacts(matrix: DOMMatrix, count: number, dx: number) {
  return Array.from(
    {
      length: count,
    },
    (_, id) => {
      const { x, y } = new DOMPoint(100 + id * 44 + dx, 110).matrixTransform(
        matrix,
      )

      return {
        id,
        x,
        y,
      }
    },
  )
}

function simulate([command, count]: (typeof COMMANDS)[number]) {
  const matrix = paper.value?.getScreenCTM()

  if (gesture.getState() || !matrix) {
    return
  }

  gesture.reset()
  const time = performance.now()

  const size = command === 'focusSheet' ? fingers.value : count
  const points = (dx: number) => projectContacts(matrix, size, dx)

  function play(at: number) {
    const down = points(0)

    gesture.feed({
      type: INPUT_TYPE.start,
      timeStamp: at,
      points: down,
      changedPoints: down,
    })
    let dx = 0

    if (command === 'nextLayer') {
      dx = 80
    }

    if (command === 'panSheet') {
      dx = shift.value.x > 0 ? -40 : 40
    }

    const last = points(dx)

    if (dx) {
      gesture.feed({
        type: INPUT_TYPE.move,
        timeStamp: at + 80,
        points: last,
        changedPoints: last,
      })
    }

    function finish() {
      gesture.feed({
        type: INPUT_TYPE.end,
        timeStamp: at + (command === 'brushMenu' ? hold.value + 50 : 100),
        points: [],
        changedPoints: last,
      })
    }

    if (command === 'brushMenu') {
      sampleTimer = setTimeout(() => {
        if (gesture.getState()) {
          finish()
        }
      }, hold.value + 50)
    } else {
      finish()
    }
  }

  play(time)

  if (command === 'redoStroke') {
    for (let i = 1; i < taps.value; i++) {
      play(time + i * 160)
    }
  }
}
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <SettingSlider
        v-model="gap"
        :label="t('pressGap')"
        :min="0"
        :max="400"
        :step="10"
      >
        {{ gap }} ms
      </SettingSlider>
      <SettingSlider
        v-model="release"
        :label="t('releaseGap')"
        :min="0"
        :max="400"
        :step="10"
      >
        {{ release }} ms
      </SettingSlider>
      <SettingSlider
        v-model="hold"
        :label="t('benchDelay')"
        :min="300"
        :max="900"
        :step="50"
      >
        {{ hold }} ms
      </SettingSlider>
      <SettingSlider
        v-model="taps"
        :label="t('redoTaps')"
        :min="2"
        :max="4"
      />
      <SettingSlider
        v-model="fingers"
        :label="t('focusFingers')"
        :min="4"
        :max="5"
      />
    </SceneSettings>
    <div class="sheet">
      <GestureSurface
        :gesture="gesture"
        action="none"
      >
        <svg
          ref="paper"
          viewBox="0 0 360 230"
          aria-hidden="true"
        >
          <g
            :transform="'translate(' + shift.x + ',' + shift.y + ')'"
            fill="none"
            stroke-linecap="round"
            stroke-width="7"
            stroke-linejoin="round"
          >
            <g
              v-for="(item, i) in layers"
              :key="i"
              :opacity="layer === i ? 1 : 0.36"
            >
              <path
                v-for="(line, j) in item.lines"
                :key="j"
                :d="line.path"
                :stroke="line.color"
              />
            </g>
            <path
              v-if="drawing"
              :d="drawing"
              :stroke="ink"
            />
          </g>
          <circle
            v-for="p in active"
            :key="p.id"
            :cx="p.x"
            :cy="p.y"
            r="9"
            fill="#2469bb"
            opacity=".55"
          />
        </svg>
      </GestureSurface>
      <div
        v-if="!focus"
        class="layers"
      >
        {{ t('sheetLayer') }} {{ layer + 1 }} · {{ layers[layer].lines.length }}
        {{ t('sheetLines') }}
      </div>
      <div
        v-if="menu"
        class="palette"
      >
        <button
          v-for="color in COLORS"
          :key="color"
          :aria-label="t('sheetPen') + ' ' + color"
          :aria-pressed="ink === color"
          :style="{ background: color }"
          @click="
            ink = color;
            menu = false
          "
        ></button>
      </div>
    </div>
    <div class="scene-controls px-3">
      <PlaygroundButton
        v-for="cmd in COMMANDS"
        :key="cmd[0]"
        class="action"
        :disabled="!!active.length"
        @click="simulate(cmd)"
      >
        {{ cmd[0] === 'focusSheet' ? fingers : cmd[1] }} · {{ t(cmd[0]) }}
        <span v-if="cmd[0] === 'redoStroke'">×{{ taps }}</span>
      </PlaygroundButton>
    </div>
    <div class="log">
      <output>{{ action }}</output>
      <span v-if="!timings.length">{{ t('touchTimes') }}</span>
      <span
        v-for="(item, i) in timings"
        :key="i"
      >
        #{{ item.id }} {{ item.down }}–{{ item.up ?? '…' }} ms
      </span>
    </div>
  </div>
</template>
<style scoped>
.sheet {
  position: relative;
  background:
    radial-gradient(#cccaba 1px, transparent 1px) center/17px 17px,
    #fffcef;
  user-select: none;
}
.sheet svg {
  display: block;
  width: 100%;
  height: clamp(230px, 39dvh, 430px);
  cursor: crosshair;
}
.layers,
.palette {
  position: absolute;
  top: 14px;
  left: 14px;
  color: #164638;
  font: 600 13px/1.5 monospace;
  pointer-events: none;
}
.palette {
  left: auto;
  right: 14px;
  pointer-events: auto;
  display: flex;
  gap: 10px;
}
.palette button {
  width: 32px;
  height: 32px;
  border-radius: 100%;
  border: 3px solid white;
}
.palette button[aria-pressed='true'] {
  outline: 2px solid #193742;
}
.log {
  display: flex;
  gap: 6px 12px;
  flex-wrap: wrap;
  padding: 12px 16px;
  font: 12px/1.6 monospace;
  background: var(--vp-c-bg-soft);
}
output {
  color: var(--vp-c-brand-1);
}
</style>
