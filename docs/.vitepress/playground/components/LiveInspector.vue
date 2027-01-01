<script setup lang="ts">
import { createLiveDebugger } from 'one-touch/devtools'
import { computed, ref, shallowRef, watch } from 'vue'
import {
  createInspectorGesture,
  pluginNames,
} from '../../../../examples/vanilla/inspectPreset.ts'
import { mountSurface } from '../../../../examples/vanilla/mountSurface.ts'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import type { ReplayResult } from '../types/inspector'
import { bindLiveKeyboard } from '../utils/liveKeyboard'
import { formatPolicySummary } from '../utils/policy'

/**
 * Keep live gestures aligned with the inspector's replay configuration.
 */
const props = defineProps<{
  /**
   * Thresholds and timing options for the active recognizers.
   */
  settings: ReplayResult['settings']
  /**
   * Recognizer selection and composition rules.
   */
  policy: ReplayResult['policy']
}>()
const { t } = usePlaygroundI18n()
const surface = ref<HTMLElement>()
const live = createLiveDebugger(() => {
  state.value = live.getState()
})
const state = shallowRef(live.getState())
const sample = computed(() => state.value.sample)
const bounds = shallowRef<DOMRect>()
const winner = computed(() => {
  const { mode, first, second } = props.policy

  if (mode !== 'race' && mode !== 'exclusive') {
    return undefined
  }

  return state.value.decisions.find(
    entry =>
      entry.kind === 'event'
      && (entry.plugin === first || entry.plugin === second),
  )?.plugin
})
const cancelled = ref(false)
const result = computed(() => {
  if (cancelled.value) {
    return t('cancelled')
  }

  if (sample.value?.type !== 'end') {
    return ''
  }

  const events = state.value.decisions.flatMap(entry =>
    entry.kind === 'event' ? [entry.event] : [],
  )

  const outcome = winner.value ? `${t('winner')} ${winner.value}` : ''

  return [t('completed'), outcome, ...events].filter(Boolean).join(' · ')
})
const rows = computed(() =>
  pluginNames.map(plugin => ({
    plugin,
    decision: state.value.decisions.find(entry => entry.plugin === plugin),
  })),
)

watch(
  [surface, () => props.settings, () => props.policy],
  ([node, settings, policy], _, cleanup) => {
    if (!node) {
      return
    }

    const gesture = createInspectorGesture(
      {
        trace: live.trace,
        onInput(frame) {
          bounds.value = node.getBoundingClientRect()
          cancelled.value = frame.type === 'cancel'
          live.onInput(frame)
        },
      },
      settings,
      policy,
    )

    const dispose = mountSurface(node, gesture)
    let detach: (() => void) | undefined

    cleanup(() => {
      try {
        detach?.()
      } finally {
        dispose()
      }
    })
    detach = bindLiveKeyboard(node, gesture)
  },
  {
    deep: true,
  },
)
</script>

<template>
  <section
    :aria-label="t('live')"
    class="live"
  >
    <header class="lab-heading">
      <div>
        <h1>{{ t('live') }}</h1>
        <p>
          {{ formatPolicySummary(policy) }}
          <span
            v-if="winner"
            class="text-[var(--vp-c-brand-1)]"
          >
            · {{ t('winner') }} {{ winner }}
          </span>
        </p>
      </div>
    </header>
    <div
      ref="surface"
      tabindex="0"
      role="group"
      :aria-label="t('contactSurface')"
      aria-describedby="live-keys"
      class="live-surface dotted relative grid place-items-center overflow-hidden rounded-xl mb-3 select-none bg-[var(--vp-c-bg-soft)] text-[var(--vp-c-text-2)]"
    >
      <div class="px-4 text-center">
        {{ t('liveHint') }}
        <p
          id="live-keys"
          class="text-sm"
        >
          {{ t('liveKeys') }}
        </p>
      </div>
      <span
        v-for="point in sample?.points"
        :key="point.id"
        aria-hidden="true"
        class="absolute rounded-full bg-[var(--vp-c-brand-1)] text-white text-xs grid place-items-center w-8 h-8 pointer-events-none"
        :style="{
          left: `${point.x - (bounds?.left ?? 0) - 16}px`,
          top: `${point.y - (bounds?.top ?? 0) - 16}px`,
        }"
      >
        {{ point.id }}
      </span>
    </div>
    <span
      role="status"
      aria-atomic="true"
      :aria-label="t('liveResult')"
      class="sr-only"
    >
      {{ result }}
    </span>
    <div class="text-sm tabular-nums">
      {{ t('contacts') }} {{ sample?.points.length ?? 0 }}
      <template v-if="sample">
        · #{{ state.frameIndex + 1 }} {{ sample.type }} ·
        {{ sample.duration.toFixed(0) }} ms ·
        {{ sample.speed.toFixed(3) }} px/ms · {{ sample.direction }}
      </template>
      <span
        v-for="point in sample?.points"
        :key="point.id"
      >
        · {{ point.id }} ({{ point.x.toFixed(1) }}, {{ point.y.toFixed(1) }})
      </span>
    </div>
    <div class="grid gap-x-4 sm:grid-cols-2 text-[13px] my-3">
      <div
        v-for="{ plugin, decision } in rows"
        :key="plugin"
        class="py-1 border-b border-solid border-[var(--vp-c-divider)]"
      >
        <strong>{{ plugin }}</strong>
        ·
        <template v-if="decision">
          #{{ decision.frameIndex + 1 }}
          <span
            v-if="decision.kind === 'event'"
            class="text-[var(--vp-c-brand-1)]"
          >
            {{ decision.event }}
          </span>
          <span v-else>
            {{ t('rejected') }} · {{ t('failureReason')(decision.reason) }}
          </span>
        </template>
        <template v-else>
          {{ policy.disabled.includes(plugin) ? t('disabled') : t('waiting') }}
        </template>
      </div>
    </div>
  </section>
</template>
