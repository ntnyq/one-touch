<script setup lang="ts">
import { LucideArrowDown, LucideArrowUp, LucideGripVertical } from '@lucide/vue'
import { useEventListener, defaultDocument } from '@vueuse/core'
import {
  createAnnouncer,
  createKeyboardNavigation,
  createKeyboardSort,
} from 'one-touch/accessibility'
import type { Point } from 'one-touch/core'
import { bindGesture, createAutoScroll } from 'one-touch/dom'
import { clamp } from 'one-touch/physics'
import { createDragSortPreset } from 'one-touch/presets'
import { createTap } from 'one-touch/recognizers'
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { isPlainKey } from '../utils/keyboard'

/**
 * Fixed row pitch shared by the list and the insertion calculation, in pixels.
 */
const ROW_PX = 64
/**
 * Allow a short tap to select before picking up a track.
 */
const HOLD_MS = 300
/**
 * Start scrolling within one row of the nearest edge.
 */
const EDGE_PX = 56
/**
 * Maximum scroll speed in CSS pixels per second.
 */
const MAX_SPEED = 460
/**
 * Fictional track titles and covers for the local queue.
 */
const TITLES = [
  'Night Ferry',
  'Slow Current',
  'After Rain',
  'First Light',
  'Low Tide',
  'Blue Hour',
  'Glass Bay',
  'North Pier',
  'High Water',
  'Sea Foam',
  'Cloud Atlas',
  'Moonrise',
]
const COVERS = ['lake', 'coast', 'night']
const QUEUE = Array.from(
  {
    length: 36,
  },
  (_, id) => ({
    id,
    title: `${TITLES[id % TITLES.length]} · ${String(
      Math.floor(id / TITLES.length) + 1,
    ).padStart(2, '0')}`,
    cover: COVERS[id % COVERS.length],
  }),
)
const { t } = usePlaygroundI18n()
const list = useTemplateRef<HTMLElement>('list')
const rows = shallowRef(QUEUE)
const selected = shallowRef(0)
const status = shallowRef('')
const announce = createAnnouncer(text => {
  status.value = text
})
const edit = createKeyboardSort(QUEUE.length, 1)
const navigate = createKeyboardNavigation(QUEUE.length, 1)
const move = shallowRef<{ from: number; to: number; offset: number } | null>(
  null,
)
let scroll: ReturnType<typeof createAutoScroll> | undefined
let detach: (() => void) | undefined

function describe(
  action: 'sortMove' | 'sortSelect' | 'sortPlaced' | 'cancelled',
) {
  announce(
    [
      t(action),
      rows.value[selected.value]?.title,
      `${1 + (move.value?.to ?? selected.value)} / ${QUEUE.length}`,
    ].join(' · '),
  )
}

function reveal(index: number) {
  const node = list.value

  if (!node) {
    return
  }

  const top = index * ROW_PX

  if (top < node.scrollTop) {
    node.scrollTop = top
  } else if (top + ROW_PX > node.scrollTop + node.clientHeight) {
    node.scrollTop = top + ROW_PX - node.clientHeight
  }
}

function commit(from: number, to: number) {
  const next = rows.value.slice()
  const [track] = next.splice(from, 1)

  if (!track || to < 0 || to >= QUEUE.length) {
    return
  }

  next.splice(to, 0, track)
  rows.value = next
  selected.value = to
  move.value = null
  describe('sortPlaced')
  reveal(to)
}

function preview(next: typeof move.value) {
  move.value = next

  if (next) {
    selected.value = next.from
    describe('sortMove')
  } else {
    scroll?.stop()
    describe('sortSelect')
  }
}

const plugins = [createTap()] as const
const gesture = createDragSortPreset<typeof plugins>(
  {
    count: QUEUE.length,
    rowHeight: ROW_PX,
    hold: {
      delay: HOLD_MS,
    },
    getScrollTop: () => list.value?.scrollTop ?? 0,
    preview,
    commit,
  },
  {
    plugins,
    mapPoint(point) {
      const bounds = list.value?.getBoundingClientRect()

      return bounds
        ? {
            x: point.x - bounds.left,
            y: point.y - bounds.top,
          }
        : point
    },
  },
)

function trackScroll({ center }: { center: Point }) {
  const bounds = list.value?.getBoundingClientRect()

  if (bounds && move.value) {
    scroll?.update({
      x: bounds.left + center.x,
      y: bounds.top + center.y,
    })
  }
}

gesture.subscribe('longPressPanStart', trackScroll)
gesture.subscribe('longPressPan', trackScroll)
gesture.subscribe('tap', ({ center }) => {
  const index = Math.floor((center.y + (list.value?.scrollTop ?? 0)) / ROW_PX)

  if (rows.value[index]) {
    selected.value = index
    describe('sortSelect')
  }
})

function cancelEdit() {
  if (edit.cancel()) {
    preview(null)
    describe('cancelled')
    reveal(selected.value)
  }
}

function cancel() {
  gesture.cancel()
  cancelEdit()
}

useEventListener('blur', cancel)
useEventListener(defaultDocument, 'visibilitychange', cancel)
onMounted(() => {
  if (!list.value) {
    return
  }

  scroll = createAutoScroll({
    container: list.value,
    axis: 'y',
    threshold: EDGE_PX,
    maxSpeed: MAX_SPEED,
    onScroll: gesture.refresh,
  })
  detach = bindGesture(list.value, gesture, {
    touchAction: 'auto',
  })
})
onBeforeUnmount(() => {
  scroll?.destroy()
  detach?.()
  gesture.destroy()
})

function key(event: KeyboardEvent) {
  if (!isPlainKey(event)) {
    return
  }

  if (event.key === 'Escape') {
    cancel()

    return
  }

  if (gesture.getState()) {
    return
  }

  const index = selected.value
  const change = edit.handle(event.key, index, event.repeat)
  const next = navigate(index, event.key)

  if (change) {
    event.preventDefault()

    if (change.phase === 'commit') {
      commit(index, change.value)
    } else {
      preview({
        from: index,
        to: change.value,
        offset: (change.value - index) * ROW_PX,
      })
      reveal(change.value)
    }
  } else if (next !== undefined && !move.value) {
    event.preventDefault()
    selected.value = next
    describe('sortSelect')
    reveal(next)
  }
}

function offset(index: number) {
  const drag = move.value

  if (!drag) {
    return 0
  }

  const { from, to } = drag

  if (index === from) {
    return clamp(
      drag.offset,
      -from * ROW_PX,
      (QUEUE.length - 1 - from) * ROW_PX,
    )
  }

  if (index > from && index <= to) {
    return -ROW_PX
  }

  if (index < from && index >= to) {
    return ROW_PX
  }

  return 0
}
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <b class="mr-auto">{{ t('sortQueue') }} · {{ rows.length }}</b>
      <PlaygroundButton
        class="action"
        :icon="LucideArrowUp"
        :aria-label="t('sortUp')"
        :disabled="!!move || selected === 0"
        @click="commit(selected, selected - 1)"
      />
      <PlaygroundButton
        class="action"
        :icon="LucideArrowDown"
        :aria-label="t('sortDown')"
        :disabled="!!move || selected === rows.length - 1"
        @click="commit(selected, selected + 1)"
      />
    </div>
    <div
      ref="list"
      class="queue select-none"
      role="listbox"
      :aria-label="t('sortQueue')"
      :aria-activedescendant="'track-' + rows[selected]?.id"
      aria-describedby="scene-keys-help"
      tabindex="0"
      @keydown="key"
      @blur="cancelEdit"
      @pointerdown.capture="cancelEdit"
      @scroll="gesture.refresh"
    >
      <div
        v-for="(row, i) in rows"
        :key="row.id"
        :id="'track-' + row.id"
        role="option"
        :aria-selected="selected === i"
        class="queue-row"
        :class="{ lifted: move?.from === i }"
        :style="{
          height: ROW_PX + 'px',
          transform: 'translateY(' + offset(i) + 'px)',
        }"
      >
        <span
          class="grip"
          aria-hidden="true"
        >
          <LucideGripVertical :size="17" />
        </span>
        <img
          :src="'/playground/' + row.cover + '.svg'"
          alt=""
          draggable="false"
          width="44"
          height="44"
        />
        <span class="truncate">{{ row.title }}</span>
        <small class="ml-auto tabular-nums">
          {{ String((move?.from === i ? move.to : i) + 1).padStart(2, '0') }}
        </small>
      </div>
    </div>
    <div
      role="status"
      class="scene-controls px-4"
    >
      {{ status || rows[0]?.title }}
    </div>
  </div>
</template>
<style scoped>
.queue {
  height: clamp(256px, 45vh, 448px);
  overflow-y: auto;
  overscroll-behavior: contain;
  border-block: 1px solid var(--line);
  overflow-anchor: none;
}
.queue-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding-right: 18px;
  background: var(--vp-c-bg);
  border-bottom: 1px solid var(--line);
  font-weight: 600;
  cursor: grab;
}
.queue-row img {
  border-radius: 8px;
  height: 44px;
  object-fit: cover;
}
.queue-row[aria-selected='true'] {
  color: var(--accent);
  background: var(--canvas);
  box-shadow: inset 3px 0 var(--accent);
}
.queue-row.lifted {
  z-index: 2;
  box-shadow:
    inset 0 0 0 2px var(--accent),
    0 5px 15px #12285630;
  cursor: grabbing;
}
.grip {
  display: grid;
  place-content: center;
  align-self: stretch;
  width: 48px;
  touch-action: none;
  color: var(--muted);
  font-size: 21px;
}
</style>
