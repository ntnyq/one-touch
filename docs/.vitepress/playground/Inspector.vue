<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { compareRun, generateTest } from '../../../examples/vanilla/inspect.ts'
import {
  defaults,
  modes,
  pluginNames,
} from '../../../examples/vanilla/inspectPreset.ts'
import { version } from '../../../packages/one-touch/package.json'

const { zh } = defineProps<{
  /**
   * Use Chinese control labels.
   */
  zh: boolean
}>()
/**
 * Small drag that crosses the default threshold on the second move.
 */
const sample = JSON.stringify({
  version: 1,
  frames: [0, 5, 12, 35, 65, 65].map((x, i) => {
    const points = [
      {
        id: 1,
        x,
        y: Math.sin(i) * 4,
      },
    ]

    return {
      type: ['start', 'move', 'move', 'move', 'move', 'end'][i],
      timeStamp: i * 40,
      points: i === 5 ? [] : points,
      changedPoints: points,
    }
  }),
})
/**
 * Input accepts either recording JSON or an exported reference run.
 */
const source = ref('')
/**
 * Reference results remain fixed while thresholds change.
 */
const baseline = shallowRef(compareRun(sample, 8, 500))
/**
 * Display label for the reference implementation.
 */
const label = ref(version)
/**
 * Validation error for the last import.
 */
const error = ref('')
/**
 * Frame shown in the trace and event comparison.
 */
const index = ref(2)
/**
 * Pan threshold in pixels.
 */
const threshold = ref(20)
const policy = ref(defaults())
/**
 * Hold delay in milliseconds.
 */
const delay = ref(500)
/**
 * Pinch ratio, rotation degrees and swipe speed in pixels per millisecond.
 */
const extra = ref({
  pinch: 0.02,
  rotate: 3,
  swipe: 0.3,
})
/**
 * Adjustable ranges for the additional recognizers.
 */
const controls = [
  {
    key: 'pinch',
    max: 1,
    step: 0.01,
    unit: '×',
  },
  {
    key: 'rotate',
    max: 90,
    step: 1,
    unit: '°',
  },
  {
    key: 'swipe',
    max: 3,
    step: 0.01,
    unit: 'px/ms',
  },
] as const
/**
 * Older references include event names and times only.
 */
const hasDetails = ref(true)

/**
 * Compare each parameter separately, ignoring object property order at the top level.
 * @param i - Recording frame index.
 * @param j - Event index in dispatch order.
 * @returns Changed parameter names.
 */
function changes(i: number, j: number) {
  const a = baseline.value.details[i]?.[j] ?? {}
  const b = run.value.details[i]?.[j] ?? {}

  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
    k => JSON.stringify(a[k]) !== JSON.stringify(b[k]),
  )
}

/**
 * Replay only when input or settings change.
 */
const run = computed(() =>
  compareRun(
    baseline.value.recording,
    Number(threshold.value),
    Number(delay.value),
    {
      ...extra.value,
      policy: policy.value,
    },
  ),
)
/**
 * Validated recording shared by both sides.
 */
const frames = computed(() => baseline.value.recording.frames)
/**
 * First changed event sequence, including timer deadlines.
 */
const first = computed(() =>
  run.value.events.findIndex(
    (row, i) =>
      JSON.stringify(row) !== JSON.stringify(baseline.value.events[i])
      || (hasDetails.value && row.some((_, j) => changes(i, j).length > 0)),
  ),
)
/**
 * Scale all contacts uniformly into the plot.
 */
const plot = computed(() => {
  const all = frames.value.flatMap(f => [...f.points, ...f.changedPoints])
  const xs = all.map(p => p.x)
  const ys = all.map(p => p.y)
  const left = Math.min(...xs)
  const top = Math.min(...ys)
  const width = Math.max(...xs) - left
  const height = Math.max(...ys) - top
  const ratio = Math.min(420 / Math.max(1, width), 140 / Math.max(1, height))
  const tracks = new Map<number, string>()
  const paths: string[] = []
  let dots: { id: number; x: number; y: number }[] = []

  for (const frame of frames.value.slice(0, index.value + 1)) {
    dots = frame.points.map(p => ({
      id: p.id,
      x: 240 + (p.x - left - width / 2) * ratio,
      y: 100 + (p.y - top - height / 2) * ratio,
    }))

    for (const p of dots) {
      const point = `${p.x},${p.y}`
      const prev = tracks.get(p.id)

      if (prev) {
        paths.push(`${prev} ${point}`)
      }

      tracks.set(p.id, point)
    }

    for (const id of tracks.keys()) {
      if (!dots.some(p => p.id === id)) {
        tracks.delete(id)
      }
    }
  }

  return {
    paths,
    dots,
  }
})

/**
 * Check the build label and one event list per frame before importing a replay.
 * @param build - Version stored in the exported file.
 * @param events - Lists of timestamp and event name pairs.
 * @param count - Number of frames in the validated recording.
 */
function validateReference(build: unknown, events: unknown, count: number) {
  if (
    typeof build !== 'string'
    || !Array.isArray(events)
    || events.length !== count
    || !events.every(
      (row: unknown) =>
        Array.isArray(row)
        && row.every(
          item =>
            Array.isArray(item)
            && typeof item[0] === 'number'
            && typeof item[1] === 'string',
        ),
    )
  ) {
    throw new RangeError('Invalid recording')
  }
}

/**
 * Restore only snapshots aligned with their recorded dispatches.
 * @param next - Replay with historical event names.
 * @param details - Optional per-frame payloads.
 */
function restoreDetails(next: ReturnType<typeof compareRun>, details: unknown) {
  if (details !== undefined) {
    if (
      !Array.isArray(details)
      || details.length !== next.events.length
      || !details.every(
        (row: unknown, i: number) =>
          Array.isArray(row)
          && row.length === next.events[i]?.length
          && row.every(v => v && typeof v === 'object' && !Array.isArray(v)),
      )
    ) {
      throw new RangeError('Invalid payloads')
    }

    return details
  }

  return next.details
}

/**
 * Apply historical settings or the defaults for raw input.
 * @param data - Parsed recording or reference.
 * @param imported - Whether the recording includes a reference run.
 */
function replayInput(data: ReturnType<typeof compareRun>, imported: boolean) {
  return imported
    ? compareRun(
        data.recording,
        data.settings.pan.threshold,
        data.settings.longPress.delay,
        {
          pinch: data.settings.pinch?.threshold ?? 0.02,
          rotate: data.settings.rotate?.threshold ?? 3,
          swipe: data.settings.swipe?.velocity ?? 0.3,
          policy: data.policy,
        },
      )
    : compareRun(JSON.stringify(data), 8, 500)
}

/**
 * Limit imported frames and coordinate samples before replay or SVG layout.
 * @param inputFrames - Unvalidated frames from the imported JSON.
 */
function validateSize(inputFrames: unknown) {
  if (
    !Array.isArray(inputFrames)
    || !inputFrames.length
    || inputFrames.length > 50000
    || inputFrames.reduce(
      (count: number, frame: { points: unknown[]; changedPoints: unknown[] }) =>
        count + frame.points.length + frame.changedPoints.length,
      0,
    ) > 50000
  ) {
    throw new RangeError('Invalid recording')
  }
}

/**
 * Recompute a recording or preserve historical results from another build.
 */
function load() {
  try {
    const data = JSON.parse(source.value || sample)
    const imported = !!data.recording
    // Bound both replay work and the number of coordinates passed to the plot.
    const input = imported ? data.recording : data

    validateSize(input.frames)

    const next = replayInput(data, imported)

    if (imported) {
      validateReference(data.build, data.events, next.events.length)
      next.events = data.events

      next.details = restoreDetails(next, data.details)
    }

    hasDetails.value = !imported || data.details !== undefined
    extra.value = {
      pinch: next.settings.pinch.threshold,
      rotate: next.settings.rotate.threshold,
      swipe: next.settings.swipe.velocity,
    }
    policy.value = {
      ...next.policy,
      disabled: [...next.policy.disabled],
    }
    baseline.value = next
    label.value = imported ? data.build : version
    threshold.value = next.settings.pan.threshold
    delay.value = next.settings.longPress.delay
    index.value = 0
    error.value = ''
  } catch {
    error.value = zh
      ? '录制或对比文件无效，请检查格式和轨迹长度。'
      : 'Check the recording format and trace length.'
  }
}

/**
 * Save local analysis without uploading contact coordinates.
 */
function save(test: boolean) {
  const a = document.createElement('a')

  a.download = test ? 'gesture.test.ts' : 'gesture.json'
  a.href = URL.createObjectURL(
    new Blob([
      test
        ? generateTest(run.value)
        : JSON.stringify({
            ...run.value,
            build: version,
          }),
    ]),
  )
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
</script>
<template>
  <section class="inspect">
    <h2>{{ zh ? '轨迹调试' : 'Trace inspector' }}</h2>
    <p>
      {{
        zh
          ? '粘贴录制 JSON 或其他版本导出的结果，留空可载入示例。'
          : 'Paste recording JSON or results from another build. Leave blank for the sample.'
      }}
    </p>
    <div class="bar">
      <input
        v-model="source"
        type="text"
        placeholder="Recording JSON"
        aria-label="Recording JSON"
      />
      <button @click="load">{{ zh ? '载入' : 'Load' }}</button>
      <button @click="save(false)">
        {{ zh ? '导出结果' : 'Export JSON' }}
      </button>
      <button @click="save(true)">{{ zh ? '生成测试' : 'Save Vitest' }}</button>
    </div>
    <p
      v-if="error"
      role="alert"
    >
      {{ error }}
    </p>
    <svg
      viewBox="0 0 480 200"
      role="img"
      :aria-label="zh ? '触点轨迹' : 'Contact paths'"
    >
      <polyline
        v-for="(path, i) in plot.paths"
        :key="i"
        :points="path"
        stroke="currentColor"
        stroke-width="3"
      />
      <g
        v-for="dot in plot.dots"
        :key="dot.id"
        fill="currentColor"
      >
        <circle
          :cx="dot.x"
          :cy="dot.y"
          r="6"
        />
        <text
          :x="dot.x + 9"
          :y="dot.y - 8"
        >
          #{{ dot.id }}
        </text>
      </g>
    </svg>
    <div class="bar">
      <button
        :disabled="!index"
        @click="index--"
      >
        {{ zh ? '上一帧' : 'Back' }}
      </button>
      <input
        v-model.number="index"
        type="range"
        min="0"
        :max="frames.length - 1"
        :aria-label="zh ? '帧' : 'Frame'"
      />
      <button
        :disabled="index === frames.length - 1"
        @click="index++"
      >
        {{ zh ? '下一帧' : 'Next' }}
      </button>
      <code>
        {{ index + 1 }} / {{ frames.length }} ·
        {{ frames[index]?.timeStamp }} ms · {{ frames[index]?.type }}
      </code>
    </div>
    <div class="bar">
      <label>
        pan.threshold
        <input
          v-model.number="threshold"
          type="range"
          min="0"
          :max="Math.max(100, baseline.settings.pan.threshold)"
        />
        {{ threshold }} px
      </label>
      <label>
        longPress.delay
        <input
          v-model.number="delay"
          type="range"
          min="0"
          :max="Math.max(1500, baseline.settings.longPress.delay)"
        />
        {{ delay }} ms
      </label>
      <label
        v-for="c in controls"
        :key="c.key"
      >
        {{ c.key }}.{{ c.key === 'swipe' ? 'velocity' : 'threshold' }}
        <input
          type="range"
          v-model.number="extra[c.key]"
          min="0"
          :max="Math.max(c.max, extra[c.key])"
          :step="c.step"
        />
        {{ extra[c.key] }} {{ c.unit }}
      </label>
    </div>
    <details>
      <summary>
        {{
          zh
            ? '识别器、组合规则与自定义插件'
            : 'Recognizers, composition and custom plugin'
        }}
      </summary>
      <div class="bar">
        <label
          v-for="name in pluginNames"
          :key="name"
        >
          <input
            type="checkbox"
            :checked="!policy.disabled.includes(name)"
            @change="
              policy.disabled = policy.disabled.includes(name)
                ? policy.disabled.filter(n => n !== name)
                : [...policy.disabled, name]
            "
          />
          {{ name }}
        </label>
      </div>
      <div class="bar">
        <label>
          {{ zh ? '组合规则' : 'Rule' }}
          <select
            v-model="policy.mode"
            :aria-label="zh ? '组合规则' : 'Rule'"
          >
            <option
              v-for="m in modes"
              :key="m"
            >
              {{ m }}
            </option>
          </select>
        </label>
        <label>
          {{ zh ? '第一项' : 'First' }}
          <select
            v-model="policy.first"
            :aria-label="zh ? '第一项' : 'First'"
          >
            <option
              v-for="name in pluginNames"
              :key="name"
              :disabled="name === policy.second"
            >
              {{ name }}
            </option>
          </select>
        </label>
        <label>
          {{ zh ? '第二项' : 'Second' }}
          <select
            v-model="policy.second"
            :aria-label="zh ? '第二项' : 'Second'"
          >
            <option
              v-for="name in pluginNames"
              :key="name"
              :disabled="name === policy.first"
            >
              {{ name }}
            </option>
          </select>
        </label>
      </div>
      <div class="bar">
        <label>
          travel.axis
          <select v-model="policy.axis">
            <option>x</option>
            <option>y</option>
          </select>
        </label>
        <label>
          travel.distance
          <input
            v-model.number="policy.distance"
            type="range"
            min="0"
            :max="Math.max(300, policy.distance)"
          />
          {{ policy.distance }} px
        </label>
      </div>
      <p>
        {{
          zh
            ? '启用 travel 后，单指沿指定轴首次达到阈值时触发一次。'
            : 'Enable travel to emit once when one finger reaches the selected distance along the chosen axis.'
        }}
      </p>
    </details>
    <button
      :disabled="first < 0"
      @click="index = first"
    >
      {{
        first < 0
          ? zh
            ? '事件一致'
            : 'Identical events'
          : zh
            ? '首个差异在第 ' + (first + 1) + ' 帧'
            : 'First difference at frame ' + (first + 1)
      }}
    </button>
    <p v-if="!hasDetails">
      {{
        zh
          ? '旧版记录仅比较事件名与时间。'
          : 'Legacy reference compares names and times only.'
      }}
    </p>
    <div class="results">
      <article
        v-for="(result, i) in [baseline, run]"
        :key="i"
      >
        <strong>
          {{ i ? (zh ? '当前' : 'Current') : zh ? '基准' : 'Reference' }} ·
          {{ i ? version : label }}
        </strong>
        <p>
          {{ result.settings.pan.threshold }} px ·
          {{ result.settings.longPress.delay }} ms
        </p>
        <p>
          {{ result.policy.mode }} ({{ result.policy.first }},
          {{ result.policy.second }}) · {{ zh ? '已停用' : 'Disabled' }}
          {{ result.policy.disabled.join(', ') || '—' }} · travel
          {{ result.policy.axis }} {{ result.policy.distance }} px
        </p>
        <code
          v-for="(event, j) in result.events[index]"
          :key="j"
        >
          {{ event[0] }} ms · {{ event[1] }}
          <template v-if="i || hasDetails">
            <span
              v-for="(value, key) in result.details[index]?.[j]"
              :key="key"
              :class="{
                changed: hasDetails && changes(index, j).includes(String(key)),
              }"
            >
              {{ key }} {{ JSON.stringify(value) }}
            </span>
          </template>
        </code>
        <span v-if="!result.events[index]?.length">—</span>
      </article>
    </div>
  </section>
</template>
<style scoped>
.inspect {
  border-top: 1px solid var(--line);
  margin-top: 36px;
  padding-top: 28px;
}
h2 {
  font-size: 24px;
  font-weight: 650;
}
.bar,
.results {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  align-items: center;
  margin-top: 12px;
}
input {
  accent-color: var(--blue);
  vertical-align: middle;
  max-width: 100%;
}
.bar > input {
  flex: 1;
  min-width: 140px;
}
input[type='text'] {
  border: 1px solid var(--line);
  padding: 8px;
  border-radius: 8px;
}
svg {
  width: 100%;
  max-height: 260px;
  margin-top: 16px;
  background: var(--vp-c-bg-soft);
  color: var(--blue);
  border-radius: 12px;
}
.results {
  align-items: stretch;
}
article {
  flex: 1 1 210px;
  background: var(--vp-c-bg-soft);
  border-radius: 12px;
  padding: 16px;
  overflow-wrap: anywhere;
}
code span {
  display: block;
  white-space: normal;
  overflow-wrap: anywhere;
}
.changed {
  background: var(--vp-c-warning-soft);
  font-weight: 700;
}
code {
  display: block;
  font-size: 13px;
}
p {
  color: var(--sub);
  font-size: 14px;
}
</style>
