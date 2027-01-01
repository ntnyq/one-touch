<script setup lang="ts">
import { LucideCircle, LucideSquare } from '@lucide/vue'
import { useObjectUrl } from '@vueuse/core'
import { createSession } from 'one-touch/core'
import { createDebugger, createGestureProfiler } from 'one-touch/devtools'
import { createManager } from 'one-touch/manager'
import { createDefaultPlugins, createPan } from 'one-touch/recognizers'
import { computed, onBeforeUnmount, shallowRef } from 'vue'
import ContactPaths from '../components/ContactPaths.vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { useContactPlot } from '../composables/useContactPlot'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Select from '../ui/Select.vue'
import { feedSample } from '../utils/feedSample'

const { t } = usePlaygroundI18n()
const { canvas, paths, plot, mapPoint, clear } = useContactPlot()
const panOnly = shallowRef(false)
const recording = shallowRef(false)
const inspector = createDebugger()
const now = () => performance.now()
const frameLimit = 4096
const frames = shallowRef(0)
let profile = createGestureProfiler({
  now,
})
const report = shallowRef<ReturnType<typeof profile.stop>>()
const stats = shallowRef<ReturnType<typeof inspector.getPluginStats>>([])
const metrics = computed(() => report.value?.metrics)
const curve = computed(() => {
  const totals = Array.from(
    {
      length: report.value?.frames.length ?? 0,
    },
    () => 0,
  )

  for (const [i, ms] of frameTimes.entries()) {
    if (i < totals.length) {
      totals[i] = ms
    }
  }

  const max = Math.max(0, ...totals)

  return {
    max,
    points: totals
      .map((ms, i) =>
        [
          (i * 800) / Math.max(1, totals.length - 1),
          94 - (ms * 88) / (max || 1),
        ].join(','),
      )
      .join(' '),
  }
})
let frameTimes: number[] = []
const download = useObjectUrl(
  computed(() =>
    report.value
      ? new Blob([JSON.stringify(report.value)], {
          type: 'application/json',
        })
      : undefined,
  ),
)

function buildManager() {
  const options = {
    lifecycleNow: now,
    trace(entry: Parameters<typeof inspector.trace>[0]) {
      profile.trace(entry)

      if (entry.kind === 'lifecycle' && frames.value < frameLimit) {
        inspector.trace(entry)

        if (entry.phase === 'onFrame') {
          const i = frames.value

          frameTimes[i] = (frameTimes[i] ?? 0) + entry.durationMs
        }
      }
    },
    onInput: profile.onInput,
  }

  return panOnly.value
    ? createManager({
        ...options,
        plugins: [createPan()],
      })
    : createManager({
        ...options,
        plugins: createDefaultPlugins(),
      })
}

let manager: ReturnType<typeof buildManager> | undefined
const gesture = createSession({
  onInput(frame) {
    if (!manager) {
      return
    }

    manager.feed(frame)
    frames.value++
    plot({
      ...frame,
      points: frame.points.map(p => ({
        ...p,
        ...mapPoint(p),
      })),
    })
  },
})

function start(simulated = false) {
  gesture.cancel()
  clear()
  report.value = undefined
  stats.value = []
  frames.value = 0
  frameTimes = []
  profile = createGestureProfiler({
    now,
    sharedTimeOrigin: !simulated,
    maxFrames: frameLimit,
  })
  manager = buildManager()
  inspector.clear()
  profile.start()
  recording.value = true
}

function stop() {
  gesture.cancel()
  report.value = profile.stop()
  stats.value = inspector.getPluginStats(manager?.getPlugins())
  manager?.destroy()
  manager = undefined
  inspector.clear()
  recording.value = false
}

onBeforeUnmount(() => manager?.destroy())

function sample() {
  if (!canvas.value) {
    return
  }

  start(true)
  feedSample(
    gesture,
    Array.from(
      {
        length: 121,
      },
      (_, i) => [
        {
          x: 80 + (i * 800) / 120,
          y: 250 + 135 * Math.sin((i * Math.PI) / 60),
        },
      ],
    ),
    720,
    canvas.value,
  )
  stop()
}

function format(ms: number | null) {
  return ms === null ? '—' : ms.toFixed(3)
}
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <Select
        v-model="panOnly"
        :label="t('plugins')"
        :disabled="recording"
        :options="[
          { label: t('profPreset'), value: false },
          { label: t('profPan'), value: true },
        ]"
      />
      <PlaygroundButton
        class="action"
        :icon="recording ? LucideSquare : LucideCircle"
        @click="recording ? stop() : start()"
      >
        {{ t(recording ? 'profStop' : 'profStart') }}
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :disabled="recording"
        @click="sample"
      >
        {{ t('labSample') }}
      </PlaygroundButton>
      <a
        v-if="report?.frames.length"
        :href="download"
        download="profile.json"
      >
        {{ t('exportJson') }}
      </a>
    </div>
    <GestureSurface
      class="artboard profile-pad select-none relative"
      :gesture="gesture"
      action="none"
      keyboard
      tabindex="0"
      role="group"
      :aria-label="t('profPad')"
      aria-describedby="scene-keys-help"
    >
      <svg
        ref="canvas"
        viewBox="0 0 960 500"
        class="block w-full pointer-events-none"
        aria-hidden="true"
      >
        <ContactPaths :paths="paths" />
      </svg>
      <strong
        v-if="!paths.size"
        class="absolute inset-0 grid place-items-center pointer-events-none"
      >
        {{ t(recording ? 'profRunning' : 'profIdle') }}
      </strong>
    </GestureSurface>
    <div class="scene-controls px-4 justify-between">
      <strong role="status">
        {{
          t(
            recording
              ? 'profRunning'
              : metrics?.truncated
                ? 'profLimit'
                : metrics
                  ? 'profDone'
                  : 'profPad',
          )
        }}
      </strong>
      <span>
        {{ t('profFrames') }} {{ report?.frames.length ?? frames }} ·
        {{ t('labEvents') }} {{ metrics?.dispatches ?? 0 }}
      </span>
    </div>
    <div
      v-if="metrics"
      class="profile-stats"
    >
      <div
        v-if="report?.frames.length"
        class="px-4 py-3"
      >
        <div class="flex justify-between flex-wrap">
          <strong>{{ t('profCurve') }}</strong>
          <span>{{ t('profMax') }} {{ format(curve.max) }} ms</span>
        </div>
        <svg
          aria-hidden="true"
          class="block w-full h-22"
          viewBox="0 0 800 100"
          preserveAspectRatio="none"
        >
          <path
            d="M0 6H800M0 50H800M0 94H800"
            stroke="var(--grid)"
            stroke-dasharray="6 4"
          />
          <polyline
            :points="curve.points"
            fill="none"
            stroke="var(--reference)"
            stroke-width="2"
            vector-effect="non-scaling-stroke"
          />
        </svg>
      </div>
      <table>
        <thead>
          <tr>
            <th>ms</th>
            <th>{{ t('profMean') }}</th>
            <th>P95</th>
            <th>{{ t('profMax') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, i) in [metrics.recognitionMs, metrics.inputLatencyMs]"
            :key="i"
          >
            <th>{{ t(i ? 'profLatency' : 'profTime') }}</th>
            <td>{{ format(row.mean) }}</td>
            <td>{{ format(row.p95) }}</td>
            <td>{{ format(row.max) }}</td>
          </tr>
        </tbody>
      </table>
      <table v-if="stats.length">
        <thead>
          <tr>
            <th>{{ t('profPhase') }}</th>
            <th>{{ t('profCount') }}</th>
            <th>{{ t('profMean') }} ms</th>
            <th>P95 ms</th>
            <th>{{ t('profMax') }} ms</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in stats"
            :key="row.plugin + row.phase"
          >
            <th>{{ row.plugin }} / {{ row.phase }}</th>
            <td>{{ row.count }}</td>
            <td>{{ format(row.meanMs) }}</td>
            <td>{{ format(row.p95Ms) }}</td>
            <td>{{ format(row.maxMs) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
<style scoped>
.profile-stats {
  overflow-x: auto;
  font-variant-numeric: tabular-nums;
}
table {
  width: 100%;
  border-collapse: collapse;
  text-align: right;
  font-size: 13px;
}
th,
td {
  padding: 8px 10px;
  border-top: 1px solid var(--line);
}
th:first-child {
  text-align: left;
}
thead {
  background: var(--vp-c-bg-soft);
}
</style>
