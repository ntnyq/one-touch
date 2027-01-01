<script setup lang="ts">
import {
  Camera,
  CalendarDays,
  Compass,
  Cloud,
  Heart,
  LockKeyhole,
  Mail,
  MapPin,
  Music,
  Palette,
  Sun,
  Timer,
} from '@lucide/vue'
import { useEventListener, usePreferredReducedMotion } from '@vueuse/core'
import {
  createFocusManager,
  createReducedMotion,
  createAnnouncer,
} from 'one-touch/accessibility'
import type { Point } from 'one-touch/core'
import { bindGesture } from 'one-touch/dom'
import { createManager } from 'one-touch/manager'
import { createPan } from 'one-touch/recognizers'
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
} from 'vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'

/**
 * Four columns leave one disabled slot in the second row.
 */
const COLUMNS = 4
/**
 * Applications and their icon backgrounds in the initial layout.
 */
const APPS = [
  ['tileCamera', Camera, '#245bb0'],
  ['tileDate', CalendarDays, '#a73843'],
  ['tileCompass', Compass, '#14695e'],
  ['tileCloud', Cloud, '#5455a4'],
  ['tileHeart', Heart, '#9e3758'],
  ['tileLock', LockKeyhole, '#646a76'],
  ['tileMail', Mail, '#206b96'],
  ['tileMap', MapPin, '#316047'],
  ['tileMusic', Music, '#75439c'],
  ['tilePaint', Palette, '#b04b29'],
  ['tileSun', Sun, '#92550f'],
  ['tileTimer', Timer, '#325696'],
] as const
const { t } = usePlaygroundI18n()
const grid = useTemplateRef<HTMLElement>('grid')
const items = shallowRef([...APPS])
const disabled = APPS.findIndex(([name]) => name === 'tileLock')
const reduced = usePreferredReducedMotion()
const minimize = ref(false)
const duration = createReducedMotion(
  () => minimize.value || reduced.value === 'reduce',
)
const active = ref(0)
const source = ref<number>()
const target = ref<number>()
const message = ref('')
const announce = createAnnouncer(value => {
  message.value = value
})
const buttons = () => grid.value?.querySelectorAll('button')
const focus = createFocusManager(
  APPS.length,
  COLUMNS,
  index => {
    sync(index)
    focusButton(index)
  },
  [disabled],
)
const indices = computed(() =>
  items.value.map((_, i) => (i === active.value ? 0 : -1)),
)

function focusButton(index: number) {
  buttons()?.[index]?.focus({
    preventScroll: true,
  })
}

function sync(index: number) {
  if (!focus.sync(index)) {
    return
  }

  active.value = index

  if (source.value !== undefined) {
    target.value = index
    notify('tileMoving', source.value, index)
  }
}

function notify(
  key: 'tilePick' | 'tileMoving' | 'tileDone' | 'tileBack',
  id: number,
  slot: number,
) {
  const app = items.value[id]

  if (app) {
    announce(
      `${t(key)} · ${t(app[0])} · ${t('tilePosition')(
        Math.floor(slot / COLUMNS) + 1,
        (slot % COLUMNS) + 1,
      )}`,
    )
  }
}

function pick(i: number) {
  if (i === disabled) {
    return
  }

  source.value = i
  target.value = i
  notify('tilePick', i, i)
}

function finish(index?: number, restoreFocus = true) {
  const from = source.value

  if (from === undefined) {
    return
  }

  const to = index ?? from
  const before = items.value[from]
  const after = items.value[to]

  source.value = undefined
  target.value = undefined

  if (!before || !after) {
    return
  }

  const order = [...items.value]

  order[from] = after
  order[to] = before
  items.value = order
  sync(to)
  notify(index === undefined ? 'tileBack' : 'tileDone', to, to)

  if (restoreFocus) {
    focusButton(to)
  }
}

function activate(i: number) {
  sync(i)

  if (source.value === undefined) {
    pick(i)
  } else {
    finish(i)
  }
}

// Pointer capture can retarget a button click to the bound grid.
function activateCaptured(event: MouseEvent) {
  const index = locate({
    x: event.clientX,
    y: event.clientY,
  })

  if (index !== undefined) {
    activate(index)
  }
}

function handleKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) {
    return
  }

  if (e.key === 'Escape') {
    gesture.cancel()
    finish()

    return
  }

  const instant =
    e.shiftKey && source.value === undefined && e.key.startsWith('Arrow')

  if (instant) {
    pick(active.value)
  }

  if (focus.handle(e.key)) {
    e.preventDefault()
  }

  if (instant) {
    finish(active.value)
  }
}

function locate(p: Point) {
  const entries = buttons()

  if (!entries) {
    return
  }

  for (const [i, button] of entries.entries()) {
    const r = button.getBoundingClientRect()

    if (
      i !== disabled
      && p.x >= r.left
      && p.x <= r.right
      && p.y >= r.top
      && p.y <= r.bottom
    ) {
      return i
    }
  }

  return undefined
}

let pressed: number | undefined
const gesture = createManager({
  plugins: [createPan()],
  onInput(frame) {
    if (frame.isFirst) {
      pressed = locate(frame.center)
    }

    if (frame.points.length > 1) {
      pressed = undefined
    }
  },
  onPanStart() {
    if (pressed !== undefined) {
      pick(pressed)
    }
  },
  onPan({ center }) {
    if (source.value === undefined) {
      return
    }

    const i = locate(center)

    if (i !== target.value && i !== undefined) {
      notify('tileMoving', source.value, i)
    }

    target.value = i
  },
  onPanEnd({ center }) {
    finish(locate(center))
  },
  onPanCancel() {
    finish()
  },
})
let detach: (() => void) | undefined

function abandon() {
  finish(undefined, false)
  gesture.cancel()
}

function leave(event: FocusEvent) {
  if (
    event.relatedTarget instanceof Node
    && !grid.value?.contains(event.relatedTarget)
  ) {
    abandon()
  }
}

useEventListener('blur', abandon)
onMounted(() => {
  if (grid.value) {
    detach = bindGesture(grid.value, gesture, {
      touchAction: 'none',
      preventClick: true,
      ignore: 'button:disabled',
    })
  }
})
onBeforeUnmount(() => {
  detach?.()
  gesture.destroy()
})
</script>
<template>
  <div class="stage">
    <div class="scene-controls px-3">
      <label class="text-sm">
        <input
          v-model="minimize"
          type="checkbox"
        />
        {{ t('tileReduce') }}
      </label>
      <code class="ml-auto">{{ duration(180) }} ms</code>
    </div>
    <div
      ref="grid"
      class="apps"
      role="group"
      :aria-label="t('grid')"
      aria-describedby="scene-keys-help"
      :style="{ '--duration': duration(180) + 'ms' }"
      @click.self="activateCaptured"
      @keydown="handleKey"
      @focusout="leave"
    >
      <button
        v-for="([name, icon, color], i) in items"
        :key="i"
        type="button"
        :disabled="i === disabled"
        :tabindex="indices[i]"
        :aria-pressed="source === i"
        :class="{ destination: target === i, origin: source === i }"
        @focus="sync(i)"
        @click="activate(i)"
      >
        <span :style="{ background: color }">
          <component
            :is="icon"
            aria-hidden="true"
          />
        </span>
        {{ t(name) }}
      </button>
    </div>
    <output
      aria-live="polite"
      aria-atomic="true"
    >
      {{ message || t('tileReady') }}
    </output>
  </div>
</template>
<style scoped>
.apps {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(4px, 1.1vw, 14px);
  padding: clamp(10px, 2vw, 24px);
  background: var(--vp-c-bg-soft);
  user-select: none;
}
.apps button {
  display: grid;
  justify-items: center;
  gap: 7px;
  align-content: center;
  padding-block: clamp(8px, 2dvh, 22px);
  border: 2px solid transparent;
  border-radius: 13px;
  font-size: clamp(11px, 2.7vw, 14px);
  cursor: grab;
  line-height: 1.4;
  transition: background var(--duration);
}
.apps span {
  display: grid;
  place-items: center;
  color: white;
  width: clamp(39px, 11vw, 60px);
  aspect-ratio: 1;
  border-radius: 27%;
  box-shadow: 0 3px 6px #12193720;
  transition: transform var(--duration);
}
.apps button:disabled {
  cursor: not-allowed;
}
.apps button:focus-visible {
  outline: 3px solid var(--vp-c-brand-1);
  outline-offset: 0;
}
.apps .origin span {
  transform: scale(1.1) rotate(-7deg);
}
.apps .origin {
  border: 2px dashed var(--vp-c-brand-1);
}
.apps .destination {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
}
output {
  display: block;
  padding: 14px;
  font-size: 14px;
}
</style>
