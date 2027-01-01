<script setup lang="ts">
import { FileText, Film, Folder, Image as ImageIcon } from '@lucide/vue'
import { useElementSize, useEventListener } from '@vueuse/core'
import { createSession } from 'one-touch/core'
import { createDropzone } from 'one-touch/interactions'
import { getIntersectionArea, containsPoint } from 'one-touch/math'
import type { Point, Rect } from 'one-touch/math'
import { clamp } from 'one-touch/physics'
import {
  computed,
  onUnmounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import Switch from '../ui/Switch.vue'
import { getArrowDelta, isPlainKey } from '../utils/keyboard'

const FILES = ['zoneImage', 'zoneMovie', 'zoneText'] as const
const ICONS = {
  zoneImage: ImageIcon,
  zoneMovie: Film,
  zoneText: FileText,
}
const MODES = ['zonePointer', 'zoneCenter', 'zoneArea'] as const
const FOLDERS = ['zoneMedia', 'zoneArchive'] as const

type FileKey = (typeof FILES)[number]
type FolderKey = (typeof FOLDERS)[number]
interface Drag {
  file: FileKey
  offset: Point
  point: Point
  keyboard: boolean
}
const { t } = usePlaygroundI18n()
const board = useTemplateRef<HTMLElement>('board')
const { width, height } = useElementSize(board)
const mode = shallowRef<(typeof MODES)[number]>('zonePointer')
const percent = shallowRef(50)
const priority = shallowRef<FolderKey>('zoneMedia')
const archive = shallowRef(true)
const selected = shallowRef<FolderKey>()
const drag = shallowRef<Drag>()
const counts = ref({
  zoneMedia: 0,
  zoneArchive: 0,
})
const message = shallowRef(t('zoneReady'))
const history = shallowRef<string[]>([])
const zones = createDropzone<FileKey>()
const folders = computed(() =>
  FOLDERS.filter(key => key === 'zoneMedia' || archive.value),
)
const cardWidth = computed(() => Math.min(145, width.value * 0.29))
const fileHeight = 72

function source(file: FileKey): Rect {
  return {
    x: (width.value * (FILES.indexOf(file) + 0.5)) / 3 - cardWidth.value / 2,
    y: 16,
    width: cardWidth.value,
    height: fileHeight,
  }
}

function folder(key: FolderKey): Rect {
  const media = key === 'zoneMedia'

  return {
    x: width.value * (media ? 0.035 : 0.39),
    y: media ? 130 : 185,
    width: width.value * 0.575,
    height: height.value - 205,
  }
}

function position(rect: Rect) {
  return {
    left: `${rect.x}px`,
    top: `${rect.y}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  }
}

function bounds(item: Drag) {
  const { point, offset } = item

  return {
    x: point.x - offset.x,
    y: point.y - offset.y,
    width: cardWidth.value,
    height: fileHeight,
  }
}

function overlap(key: FolderKey) {
  if (!drag.value) {
    return 0
  }

  const rect = bounds(drag.value)

  return Math.round(
    (getIntersectionArea(rect, folder(key)) * 100) / (rect.width * rect.height),
  )
}

function note(text: string) {
  history.value = [...history.value.slice(-2), text]
}

function register(key: FolderKey) {
  return zones.register({
    getRect: () => folder(key),
    accept: file => key === 'zoneArchive' || file !== 'zoneText',
    overlap: (
      {
        zonePointer: 'pointer',
        zoneCenter: 'center',
        zoneArea: percent.value / 100,
      } as const
    )[mode.value],
    priority: key === priority.value ? 2 : 1,
    onEnter() {
      selected.value = key
      note(`${t('zoneEnter')} · ${t(key)}`)
    },
    onLeave() {
      selected.value = undefined
      note(`${t('zoneLeave')} · ${t(key)}`)
    },
    onDrop({ item }) {
      counts.value[key]++
      message.value = `${t('zoneDropped')} · ${t(item)} → ${t(key)}`
      note(message.value)
    },
  })
}

watch(
  [mode, percent, priority, archive],
  (_, __, cleanup) => {
    const remove = folders.value.map(register)

    zones.refresh()
    cleanup(() => {
      for (const unregister of remove) {
        unregister()
      }
    })
  },
  {
    immediate: true,
    flush: 'sync',
  },
)
watch([width, height], () => zones.refresh())
onUnmounted(() => zones.destroy())

function update(item: Drag) {
  drag.value = item
  zones.update(item.file, item.point, bounds(item))
}

function start(file: FileKey, point: Point, keyboard: boolean) {
  const rect = source(file)

  history.value = []
  update({
    file,
    point,
    keyboard,
    offset: {
      x: point.x - rect.x,
      y: point.y - rect.y,
    },
  })
}

function move(point: Point) {
  if (!drag.value) {
    return
  }

  update({
    ...drag.value,
    point: {
      x: clamp(point.x, 0, width.value),
      y: clamp(point.y, 0, height.value),
    },
  })
}

function hint() {
  if (selected.value) {
    return t(selected.value)
  }

  if (drag.value?.file === 'zoneText' && overlap('zoneMedia') > 0) {
    return t('zoneBlocked')
  }

  return t('zoneMiss')
}

function finish(cancelled: boolean) {
  if (!drag.value) {
    return
  }

  if (cancelled) {
    zones.cancel()
    message.value = t('zoneCancel')
  } else if (!zones.drop()) {
    message.value = hint()
  }

  drag.value = undefined
  selected.value = undefined
}

const gesture = createSession({
  mapPoint(point) {
    const box = board.value?.getBoundingClientRect()

    return box
      ? {
          x: point.x - box.left,
          y: point.y - box.top,
        }
      : point
  },
  onInput(frame) {
    if (drag.value?.keyboard) {
      return
    }

    if (frame.type === 'cancel' || frame.points.length > 1) {
      finish(true)

      return
    }

    if (frame.isFirst) {
      const file = FILES.find(name => containsPoint(source(name), frame.center))

      if (file) {
        start(file, frame.center, false)
      }

      return
    }

    move(frame.center)

    if (frame.isLast) {
      finish(false)
    }
  },
})

function toggle() {
  priority.value = priority.value === 'zoneMedia' ? 'zoneArchive' : 'zoneMedia'
}

function handleKey(event: KeyboardEvent, file: FileKey) {
  if (!isPlainKey(event)) {
    return
  }

  const delta = getArrowDelta(event.key)
  const item = drag.value

  if (!item && event.key === ' ') {
    const rect = source(file)

    start(
      file,
      {
        x: rect.x + rect.width / 2,
        y: rect.y + rect.height / 2,
      },
      true,
    )
  } else if (!item?.keyboard) {
    return
  } else if (delta) {
    move({
      x: item.point.x + delta.x,
      y: item.point.y + delta.y,
    })
  } else if (event.key === 'Enter') {
    finish(false)
  } else if (event.key === 'p') {
    toggle()
  } else if (event.key === 'a') {
    archive.value = !archive.value
  } else {
    return
  }

  event.preventDefault()
}

function cancel() {
  gesture.cancel()
  finish(true)
}

useEventListener('keydown', event => {
  if (event.key === 'Escape') {
    cancel()
  }
})
useEventListener('blur', cancel)
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <label class="flex items-center justify-between gap-4 py-2">
        {{ t('zoneToggle') }}
        <Switch
          v-model="archive"
          :aria-label="t('zoneToggle')"
        />
      </label>
      <SettingSlider
        v-if="mode === 'zoneArea'"
        v-model="percent"
        :label="t('zoneRatio')"
        :min="10"
        :max="100"
        :step="5"
      >
        {{ percent }}%
      </SettingSlider>
    </SceneSettings>
    <div class="scene-controls px-3">
      <PlaygroundButton
        v-for="key in MODES"
        :key="key"
        class="action"
        :aria-pressed="mode === key"
        @click="mode = key"
      >
        {{ t(key) }}{{ key === 'zoneArea' ? ' ' + percent + '%' : '' }}
      </PlaygroundButton>
      <PlaygroundButton
        v-if="archive"
        class="action"
        @click="toggle"
      >
        {{ t('zonePriority') }} · {{ t(priority) }}
      </PlaygroundButton>
    </div>
    <GestureSurface
      :gesture="gesture"
      action="none"
      class="select-none"
    >
      <div
        ref="board"
        class="board"
      >
        <div
          v-for="key in folders"
          :key="key"
          class="folder"
          :class="{
            winner: key === selected,
            archive: key === 'zoneArchive',
            blocked: drag?.file === 'zoneText' && key === 'zoneMedia',
          }"
          :style="position(folder(key))"
        >
          <Folder :size="25" />
          <strong>{{ t(key) }} · {{ counts[key] }}</strong>
          <small>
            {{ key === 'zoneMedia' ? 'JPG · MP4' : 'JPG · MP4 · TXT' }}
          </small>
          <b v-if="drag">{{ overlap(key) }}%</b>
        </div>
        <button
          v-for="file in FILES"
          :key="file"
          type="button"
          class="file"
          :class="{ picked: drag?.file === file }"
          :style="position(source(file))"
          aria-describedby="scene-keys-help"
          :aria-pressed="drag?.file === file"
          @keydown="handleKey($event, file)"
          @blur="drag?.keyboard && finish(true)"
        >
          <component
            :is="ICONS[file]"
            :size="22"
          />
          {{ t(file) }}
        </button>
        <template v-if="drag">
          <div
            class="file ghost"
            :style="position(bounds(drag))"
            aria-hidden="true"
          >
            <component
              :is="ICONS[drag.file]"
              :size="22"
            />
            {{ t(drag.file) }}
          </div>
          <i
            class="pointer"
            :style="{ left: drag.point.x + 'px', top: drag.point.y + 'px' }"
          />
        </template>
      </div>
    </GestureSurface>
    <div class="feedback">
      <b role="status">{{ drag ? hint() : message }}</b>
      <small>
        {{
          history.join(' / ')
          || t('zoneCount') + ' · ' + (counts.zoneMedia + counts.zoneArchive)
        }}
      </small>
    </div>
  </div>
</template>
<style scoped>
.board {
  position: relative;
  background: var(--canvas);
  overflow: hidden;
  height: clamp(365px, 50vh, 530px);
}
.file,
.folder,
.pointer {
  position: absolute;
}
.file {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: grab;
  border-radius: 9px;
  border: 1px solid var(--grid);
  background: var(--vp-c-bg);
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 3px 7px #10162f0d;
}
.file svg {
  color: var(--accent);
}
.picked {
  opacity: 0.45;
}
.ghost {
  pointer-events: none;
  opacity: 0.9;
  border-color: var(--accent);
  box-shadow: 0 8px 18px #10162f25;
}
.pointer {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--copper);
  border: 2px solid white;
  translate: -50% -50%;
  pointer-events: none;
}
.folder {
  border: 2px dashed currentColor;
  border-radius: 15px;
  color: var(--reference);
  background: color-mix(in srgb, currentColor 7%, transparent);
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 14px;
  align-items: start;
  font-size: 14px;
}
.archive {
  align-items: end;
  justify-content: end;
  color: var(--accent);
}
.winner {
  border-style: solid;
  background: color-mix(in srgb, currentColor 18%, transparent);
  box-shadow: inset 0 0 0 2px currentColor;
}
.blocked {
  color: var(--copper);
}
.feedback {
  padding: 12px;
  display: grid;
  gap: 4px;
  font-size: 14px;
  overflow-wrap: anywhere;
}
.feedback small {
  color: var(--muted);
  font-size: 12px;
}
</style>
