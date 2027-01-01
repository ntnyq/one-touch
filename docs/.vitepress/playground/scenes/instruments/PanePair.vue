<script setup lang="ts">
import { useElementSize, useEventListener } from '@vueuse/core'
import { createSplitPanePreset } from 'one-touch/presets'
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import GestureSurface from '../../components/GestureSurface.vue'
import { isPlainKey } from '../../utils/keyboard'

const DIVIDER = 24
const props = defineProps<{
  axis: 'x' | 'y'
  label: string
  initial: number
  min: number
  max: number
}>()
const box = useTemplateRef<HTMLDivElement>('box')
const { width, height } = useElementSize(box)
const span = computed(() =>
  Math.max(1, (props.axis === 'x' ? width.value : height.value) - DIVIDER),
)
const ratio = shallowRef(props.initial)
const percent = computed(() => Math.round(ratio.value * 100))
const pixels = computed(() => Math.round(span.value * ratio.value))
const revision = shallowRef(0)

function build() {
  return createSplitPanePreset({
    axis: props.axis,
    size: () => span.value,
    ratio: ratio.value,
    min: props.min,
    max: props.max,
    snapPoints: [1 / 3, 0.5, 2 / 3].filter(
      n => n >= props.min && n <= props.max,
    ),
    render(value) {
      ratio.value = value
    },
  })
}

const gesture = shallowRef(build())

async function setRatio(value: number, focus = false) {
  gesture.value.cancel()
  ratio.value = Math.min(props.max, Math.max(props.min, value))
  gesture.value = build()
  revision.value++

  if (focus) {
    await nextTick(() =>
      box.value
        ?.querySelector<HTMLElement>(':scope > [role=separator]')
        ?.focus({
          preventScroll: true,
        }),
    )
  }
}

watch(
  () => props.axis,
  () => setRatio(props.initial),
)
useEventListener('keydown', event => {
  if (event.key === 'Escape') {
    gesture.value.cancel()
  }
})

function handleKey(event: KeyboardEvent) {
  if (!isPlainKey(event)) {
    return
  }

  const step = 0.05
  const values: Record<string, number> = {
    ArrowLeft: ratio.value - step,
    ArrowUp: ratio.value - step,
    ArrowRight: ratio.value + step,
    ArrowDown: ratio.value + step,
    Home: props.min,
    End: props.max,
    Enter: props.initial,
  }
  const value = values[event.key]

  if (value !== undefined) {
    event.preventDefault()
    setRatio(value, true)
  }
}
</script>
<template>
  <div
    ref="box"
    class="pair"
    :class="{ stack: axis === 'y' }"
    :style="{ '--divider': DIVIDER + 'px' }"
  >
    <div
      class="first"
      :style="{ flexBasis: pixels + 'px' }"
    >
      <slot
        :percent="percent"
        :pixels="pixels"
      />
    </div>
    <GestureSurface
      :key="revision"
      :gesture="gesture"
      action="none"
      tabindex="0"
      role="separator"
      :aria-label="label"
      :aria-valuemin="Math.round(min * 100)"
      :aria-valuemax="Math.round(max * 100)"
      :aria-valuenow="percent"
      :aria-valuetext="percent + '% · ' + pixels + ' px'"
      :aria-orientation="axis === 'x' ? 'vertical' : 'horizontal'"
      class="divider"
      @keydown="handleKey"
      @dblclick="setRatio(initial, true)"
    >
      <i />
    </GestureSurface>
    <div class="second"><slot name="second" /></div>
  </div>
</template>
<style scoped>
.pair {
  display: flex;
  width: 100%;
  height: 100%;
}
.stack {
  flex-direction: column;
}
.first,
.second {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.first {
  flex-shrink: 0;
}
.second {
  flex: 1;
}
.divider {
  display: grid;
  place-items: center;
  flex: none;
  background: var(--vp-c-bg-soft);
  cursor: col-resize;
  width: var(--divider);
}
.divider i {
  width: 4px;
  height: 40px;
  border-radius: 6px;
  background: var(--accent);
}
.stack > .divider {
  cursor: row-resize;
  width: auto;
  height: var(--divider);
}
.stack > .divider i {
  width: 40px;
  height: 4px;
}
.divider:hover,
.divider:focus-visible {
  background: var(--vp-c-brand-soft);
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
</style>
