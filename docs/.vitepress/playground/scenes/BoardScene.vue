<script setup lang="ts">
import {
  LucideGripVertical,
  LucideArrowDown,
  LucideArrowLeft,
  LucideArrowRight,
  LucideArrowUp,
  LucideCheck,
} from '@lucide/vue'
import { useEventListener } from '@vueuse/core'
import { containsPoint } from 'one-touch/math'
import { clamp } from 'one-touch/physics'
import { createBoardPreset } from 'one-touch/presets'
import type { BoardMove, BoardPosition } from 'one-touch/presets'
import { createTap } from 'one-touch/recognizers'
import { computed, nextTick, ref, shallowRef, useTemplateRef } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import type { GALLERY_IMAGE_NAMES } from '../constants/playgroundScenes'
import { isPlainKey } from '../utils/keyboard'

/**
 * Stable column IDs double as translation keys, in left-to-right order.
 */
const COLUMNS = ['inbox', 'picked', 'ready'] as const
/**
 * Non-drag controls use the same destinations as arrow keys.
 */
const DIRECTIONS = {
  ArrowLeft: LucideArrowLeft,
  ArrowUp: LucideArrowUp,
  ArrowDown: LucideArrowDown,
  ArrowRight: LucideArrowRight,
} as const

/**
 * Keep a tap below the pan activation distance in CSS pixels.
 */
const TAP_TOLERANCE_PX = 6

type Photo = (typeof GALLERY_IMAGE_NAMES)[number]
type Column = (typeof COLUMNS)[number]
type PickedPhoto = Pick<BoardMove<Photo>, 'item' | 'from'> & {
  to: BoardPosition
}

const { t } = usePlaygroundI18n()
const board = useTemplateRef<HTMLElement>('board')
const photos = ref<Record<Column, Photo[]>>({
  inbox: ['lake', 'coast'],
  picked: ['night'],
  ready: [],
})
const dragged = shallowRef<BoardMove<Photo> | null>(null)
const picked = shallowRef<PickedPhoto>()
const status = shallowRef('')
const active = computed(() => dragged.value ?? picked.value)
const destination = computed(() => active.value?.to)
const marker = computed(() => {
  const from = active.value?.from
  const to = destination.value

  // Board indices exclude the source. Its placeholder still occupies a DOM slot.
  if (from && to && from.column === to.column && from.index < to.index) {
    return to.index + 1
  }

  return to?.index
})
const message = computed(() => {
  const move = active.value

  if (!move) {
    return status.value
  }

  return move.to
    ? `${t('pickUp')} · ${describePosition(move.item, move.to)}`
    : t('cancelled')
})

function measure(selector: string) {
  const element = board.value?.querySelector(selector)

  return element?.getBoundingClientRect() ?? new DOMRect()
}

function describePosition(item: Photo, position: BoardPosition) {
  return t('boardPosition')(
    t(item),
    t(position.column as Column),
    position.index + 1,
  )
}

function commit(item: Photo, from: BoardPosition, to: BoardPosition) {
  photos.value[from.column as Column].splice(from.index, 1)
  photos.value[to.column as Column].splice(to.index, 0, item)
  status.value = `${t('placed')} · ${describePosition(item, to)}`
  nextTick(() =>
    board.value
      ?.querySelector<HTMLButtonElement>(`[data-photo="${item}"]`)
      ?.focus({
        preventScroll: true,
      }),
  )
}

const columns = COLUMNS.map(id => ({
  id,
  getRect: () => measure(`[data-column="${id}"]`),
  getCards() {
    return photos.value[id].map(item => ({
      item,
      rect: measure(`[data-photo="${item}"]`),
    }))
  },
}))

const plugins = [
  createTap({
    tolerance: TAP_TOLERANCE_PX,
  }),
] as const
const gesture = createBoardPreset<Photo, typeof plugins>(
  {
    columns,
    preview(move) {
      if (move) {
        picked.value = undefined
      } else {
        status.value = t('cancelled')
      }

      dragged.value = move
    },
    commit,
  },
  {
    plugins,
  },
)

// Pointer capture directs native clicks to the surface. Keyboard clicks stay on the button.
gesture.subscribe('tap', ({ center }) => {
  for (const column of columns) {
    const cards = column.getCards()
    const index = cards.findIndex(card => containsPoint(card.rect, center))
    const card = cards[index]

    if (card) {
      togglePhoto(card.item, column.id, index)

      return
    }
  }
})

function togglePhoto(item: Photo, column: Column, index: number) {
  if (picked.value?.item === item) {
    dropPhoto()

    return
  }

  const from = {
    column,
    index,
  }

  picked.value = {
    item,
    from,
    to: from,
  }
}

function dropPhoto() {
  if (picked.value) {
    const { item, from, to } = picked.value

    picked.value = undefined
    commit(item, from, to)
  }
}

function movePhoto(key: string) {
  const current = picked.value

  if (!current) {
    return
  }

  const { from, to } = current
  const lane = COLUMNS.indexOf(to.column as Column)
  const column =
    COLUMNS[lane + Number(key === 'ArrowRight') - Number(key === 'ArrowLeft')]

  if (!column) {
    return
  }

  const max = photos.value[column].length - Number(column === from.column)
  const index = clamp(
    to.index + Number(key === 'ArrowDown') - Number(key === 'ArrowUp'),
    0,
    max,
  )

  picked.value = {
    ...current,
    to: {
      column,
      index,
    },
  }
}

function cancelMove() {
  if (picked.value) {
    picked.value = undefined
    status.value = t('cancelled')
  }

  gesture.cancel()
}

function handleFocusOut(event: FocusEvent) {
  // WebKit blurs a focused button after pointerdown, before the matching tap.
  if (
    gesture.getState()
    || board.value?.contains(event.relatedTarget as Node | null)
  ) {
    return
  }

  cancelMove()
}

function handleKey(event: KeyboardEvent) {
  if (!isPlainKey(event)) {
    return
  }

  if (event.key === 'Escape') {
    cancelMove()
  } else if (picked.value && Object.hasOwn(DIRECTIONS, event.key)) {
    event.preventDefault()
    movePhoto(event.key)
  }
}

useEventListener('scroll', gesture.refresh)
useEventListener('resize', gesture.refresh)
useEventListener('blur', cancelMove)
useEventListener('keydown', handleKey)
</script>

<template>
  <div
    ref="board"
    @focusout="handleFocusOut"
  >
    <GestureSurface
      :gesture="gesture"
      action="none"
      class="stage photo-board select-none"
    >
      <section
        v-for="id in COLUMNS"
        :key="id"
        :data-column="id"
        :aria-label="t(id)"
        :class="{ target: destination?.column === id }"
      >
        <h2>
          {{ t(id) }}
          <span>{{ photos[id].length }}</span>
        </h2>
        <button
          v-for="(photo, index) in photos[id]"
          :key="photo"
          type="button"
          :data-photo="photo"
          class="photo-card"
          :aria-pressed="picked?.item === photo"
          aria-describedby="scene-keys-help"
          @click="!$event.detail && togglePhoto(photo, id, index)"
          :class="{
            origin: active?.item === photo,
            insertion: destination?.column === id && marker === index,
          }"
        >
          <img
            :src="`/playground/${photo}.svg`"
            alt=""
          />
          <span>
            <LucideGripVertical
              :size="17"
              aria-hidden="true"
            />
            {{ t(photo) }}
          </span>
        </button>
        <div
          class="drop-end"
          :class="{
            insertion:
              destination?.column === id && marker === photos[id].length,
          }"
        >
          <p v-if="!photos[id].length">{{ t('dropHere') }}</p>
        </div>
      </section>
      <div
        v-if="dragged"
        class="photo-card floating"
        aria-hidden="true"
        :style="{
          top: dragged.rect.y + 'px',
          left: dragged.rect.x + 'px',
          width: dragged.rect.width + 'px',
        }"
      >
        <img
          :src="`/playground/${dragged.item}.svg`"
          alt=""
        />
        <span>{{ t(dragged.item) }}</span>
      </div>
    </GestureSurface>
    <div
      class="scene-controls"
      @mousedown.prevent
    >
      <span
        role="status"
        class="mr-auto"
      >
        {{ message }}
      </span>
      <template v-if="picked">
        <PlaygroundButton
          v-for="(icon, key) in DIRECTIONS"
          :key="key"
          :icon="icon"
          class="action"
          :aria-label="t(key)"
          @click="movePhoto(key)"
        />
        <PlaygroundButton
          :icon="LucideCheck"
          class="action primary"
          @click="dropPhoto()"
        >
          {{ t('dropPhoto') }}
        </PlaygroundButton>
      </template>
    </div>
  </div>
</template>

<style scoped>
.photo-board {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(6px, 1.4vw, 22px);
  padding: clamp(6px, 1.4vw, 22px);
  min-height: clamp(350px, calc(var(--available) - 245px), 700px);
}
.photo-board section {
  background: var(--canvas);
  border-radius: 10px;
  padding: clamp(5px, 1vw, 16px);
}
.photo-board section.target {
  box-shadow: inset 0 0 0 2px var(--accent);
}
.photo-board h2,
.photo-card span {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 9px 4px;
}
.photo-board h2 {
  font-size: clamp(13px, 1.2vw, 16px);
  margin-bottom: 10px;
}
.photo-board h2 span {
  margin-left: auto;
  color: var(--muted);
  font-size: 13px;
}
.photo-card {
  position: relative;
  width: 100%;
  text-align: left;
  background: var(--vp-c-bg);
  display: block;
  border-radius: 9px;
  cursor: grab;
  margin-bottom: 16px;
  box-shadow:
    0 2px 5px #172d5214,
    0 0 0 1px var(--line);
}
.photo-card img {
  width: 100%;
  aspect-ratio: 1.8;
  object-fit: cover;
  border-radius: 9px 9px 0 0;
  pointer-events: none;
}
.photo-card.origin {
  outline: 2px dashed var(--accent);
}
.photo-card.origin img {
  opacity: 0.45;
}
.floating {
  position: fixed;
  pointer-events: none;
  z-index: 5;
  box-shadow: 0 8px 25px #172d5238;
}
.drop-end {
  position: relative;
  text-align: center;
}
.drop-end p {
  border: 1px dashed var(--muted);
  border-radius: 9px;
  padding: 24px 0;
}
.insertion::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: -10px;
  height: 4px;
  background: var(--accent);
  border-radius: 4px;
}
@media (max-width: 600px) {
  .photo-board {
    min-height: 370px;
  }
  .photo-card span,
  .drop-end {
    font-size: 12px;
    line-height: 1.35;
    text-align: center;
    justify-content: center;
  }
  .photo-card span i {
    display: none;
  }
  .photo-card img {
    aspect-ratio: 1.1;
  }
}
</style>
