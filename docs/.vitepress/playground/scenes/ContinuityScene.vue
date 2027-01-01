<script setup lang="ts">
import { createSession, INPUT_TYPE } from 'one-touch/core'
import type { TouchPoint } from 'one-touch/core'
import { createManager } from 'one-touch/manager'
import { createTransform } from 'one-touch/recognizers'
import type { TransformEvent } from 'one-touch/recognizers'
import { onBeforeUnmount, ref, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'

/**
 * One contact moves, a second joins, the first lifts, then a third joins.
 * Coordinates use the shared 360 by 160 input pad.
 */
const SAMPLE = [
  [[1, 120, 80]],
  [[1, 150, 60]],
  [
    [1, 150, 60],
    [2, 215, 60],
  ],
  [
    [1, 130, 45],
    [2, 234, 90],
  ],
  [[2, 234, 90]],
  [[2, 208, 114]],
  [
    [2, 208, 114],
    [3, 130, 70],
  ],
  [
    [2, 230, 92],
    [3, 126, 76],
  ],
  [],
] as const
const { t } = usePlaygroundI18n()
const pad = useTemplateRef<SVGSVGElement>('pad')
const contacts = shallowRef<readonly TouchPoint[]>([])
const step = ref(0)
const panels = [true, false].map(preserve => {
  const state = shallowRef<TransformEvent>()
  const starts = ref(0)
  const manager = createManager({
    plugins: [
      createTransform({
        minPointers: 1,
        maxPointers: 2,
        shouldPreserveMotion: preserve,
      }),
    ],
    onTransformStart(event) {
      starts.value++
      state.value = event
    },
    onTransform(event) {
      state.value = event
    },
  })

  return {
    preserve,
    state,
    starts,
    manager,
  }
})
const gesture = createSession({
  mapPoint(point) {
    const matrix = pad.value?.getScreenCTM()?.inverse()

    if (!matrix) {
      return point
    }

    return new DOMPoint(point.x, point.y).matrixTransform(matrix)
  },
  onInput(frame) {
    if (frame.isFirst) {
      step.value = 0
    }

    dispatch(frame.type, frame.points, frame.changedPoints, frame.timeStamp)
  },
})

function dispatch(
  type: (typeof INPUT_TYPE)[keyof typeof INPUT_TYPE],
  points: readonly TouchPoint[],
  changedPoints: readonly TouchPoint[],
  timeStamp: number,
) {
  contacts.value = points

  for (const panel of panels) {
    if (!panel.manager.getState() || type === INPUT_TYPE.cancel) {
      panel.starts.value = 0
      panel.state.value = undefined
    }

    panel.manager.feed({
      type,
      points,
      changedPoints,
      timeStamp,
    })
  }
}

function next() {
  if (gesture.getState()) {
    return
  }

  if (step.value === SAMPLE.length) {
    step.value = 0
  }

  const points = (SAMPLE[step.value] ?? []).map(([id, x, y]) => ({
    id,
    x,
    y,
  }))
  const old = contacts.value
  const added = points.filter(p => !old.some(o => o.id === p.id))
  const removed = old.filter(o => !points.some(p => p.id === o.id))

  const changed = added.length ? added : removed
  const phase = added.length ? INPUT_TYPE.start : INPUT_TYPE.end

  dispatch(
    changed.length ? phase : INPUT_TYPE.move,
    points,
    changed.length ? changed : points,
    performance.now(),
  )
  step.value++
}

function resetSample() {
  gesture.cancel()

  for (const panel of panels) {
    panel.manager.reset()
    panel.state.value = undefined
    panel.starts.value = 0
  }

  step.value = 0
  contacts.value = []
}

onBeforeUnmount(() => panels.forEach(p => p.manager.destroy()))
</script>
<template>
  <div class="stage">
    <div class="transform-pair">
      <section
        v-for="{ preserve, state, starts } in panels"
        :key="String(preserve)"
      >
        <b>{{ t(preserve ? 'keepMotion' : 'restartMotion') }}</b>
        <svg
          viewBox="0 0 320 222"
          aria-hidden="true"
        >
          <path
            d="M160 0V222M0 111H320"
            stroke="currentColor"
            opacity=".25"
            stroke-dasharray="4 5"
          />
          <g
            :transform="
              'translate('
              + (160 + (state.value?.movement.x ?? 0))
              + ' '
              + (111 + (state.value?.movement.y ?? 0))
              + ') rotate('
              + (state.value?.rotation ?? 0)
              + ') scale('
              + (state.value?.scale ?? 1)
              + ')'
            "
          >
            <rect
              x="-64"
              y="-45"
              width="128"
              height="90"
              fill="white"
              rx="4"
            />
            <image
              href="/playground/coast.svg"
              x="-60"
              y="-41"
              width="120"
              height="82"
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
        </svg>
        <div class="metric">
          <span>
            {{ (state.value?.scale ?? 1).toFixed(2) }}× ·
            {{ Math.round(state.value?.rotation ?? 0) }}°
          </span>
          <span>
            Δ {{ Math.round(state.value?.movement.x ?? 0) }},
            {{ Math.round(state.value?.movement.y ?? 0) }}
          </span>
          <span>
            ◎ {{ state.value ? Math.round(state.value.center.x) : '—' }},
            {{ state.value ? Math.round(state.value.center.y) : '—' }}
          </span>
          <span>{{ t('motionStarts') }} {{ starts.value }}</span>
        </div>
      </section>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      class="pad"
      @pointerdown.capture="step && resetSample()"
      @touchstart.capture="step && resetSample()"
    >
      <svg
        ref="pad"
        viewBox="0 0 360 160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <line
          v-if="contacts[0] && contacts[1]"
          :x1="contacts[0].x"
          :y1="contacts[0].y"
          :x2="contacts[1].x"
          :y2="contacts[1].y"
          stroke="#148470"
          stroke-dasharray="4 4"
        />
        <circle
          v-if="contacts.length === 2 && panels[0]?.state.value"
          :cx="panels[0].state.value.center.x"
          :cy="panels[0].state.value.center.y"
          r="5"
          fill="#db522d"
        />
        <g
          v-for="p in contacts"
          :key="p.id"
        >
          <circle
            :cx="p.x"
            :cy="p.y"
            r="16"
            fill="#146557"
          />
          <text
            :x="p.x"
            :y="p.y + 5"
            text-anchor="middle"
            fill="white"
          >
            {{ p.id }}
          </text>
        </g>
      </svg>
      <span v-if="!contacts.length">{{ t('motionPad') }}</span>
    </GestureSurface>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        @click="next"
      >
        {{ t('motionNext') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        @click="resetSample"
      >
        {{ t('motionClear') }}
      </PlaygroundButton>
      <output class="ml-auto text-xs">
        {{ step }} / {{ SAMPLE.length }} · ID
        {{ contacts.map(p => p.id).join(', ') || '—' }}
      </output>
    </div>
  </div>
</template>
<style scoped>
.transform-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  text-align: center;
  font-size: 13px;
}
.transform-pair section {
  padding-block: 12px;
  background: var(--vp-c-bg-soft);
}
section + section {
  border-left: 1px solid var(--line);
}
section svg {
  width: 100%;
  max-height: 27dvh;
  display: block;
  margin: 8px auto;
}
.metric {
  display: flex;
  gap: 4px 12px;
  flex-wrap: wrap;
  justify-content: center;
  font: 12px/1.6 monospace;
}
.pad {
  position: relative;
  user-select: none;
  border-block: 1px solid var(--line);
  background: radial-gradient(var(--line) 1px, transparent 1px) center/14px 14px;
  cursor: crosshair;
}
.pad svg {
  width: 100%;
  height: clamp(148px, 23dvh, 228px);
  display: block;
}
.pad span {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  text-align: center;
  font-size: 14px;
  pointer-events: none;
}
@media (max-width: 640px) {
  .metric {
    flex-direction: column;
  }
}
</style>
