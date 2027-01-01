<script setup lang="ts">
import { ChevronLeft, ChevronRight, Images } from '@lucide/vue'
import {
  useElementSize,
  useEventListener,
  usePreferredReducedMotion,
} from '@vueuse/core'
import { animate } from 'one-touch/animation'
import { createExclusiveRule, createManager } from 'one-touch/manager'
import { clamp, createSpring } from 'one-touch/physics'
import { createEdgePan, createPan } from 'one-touch/recognizers'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { GALLERY_IMAGE_NAMES as PHOTOS } from '../constants/playgroundScenes'
import { isPlainKey } from '../utils/keyboard'

const { t } = usePlaygroundI18n()
const viewport = useTemplateRef<HTMLElement>('viewport')
const { width } = useElementSize(viewport)
const reduced = usePreferredReducedMotion()
const inset = shallowRef(40)
const threshold = shallowRef(40)
const speed = shallowRef(0.65)
const tolerance = shallowRef(40)
const index = shallowRef(1)
const progress = shallowRef(0)
const shift = shallowRef(0)
const velocity = shallowRef(0)
const album = shallowRef(false)
const active = shallowRef(false)
const browsing = shallowRef(false)
const current = computed(() => PHOTOS[index.value] ?? PHOTOS[0])
let player: ReturnType<typeof animate> | undefined
let ignored = false

function focusPage() {
  nextTick(() =>
    viewport.value
      ?.querySelector<HTMLElement>(
        album.value ? '[aria-current=true]' : '[role=group]',
      )
      ?.focus({
        preventScroll: true,
      }),
  )
}

function settle(back: boolean) {
  player?.cancel()
  shift.value = 0
  const end = back ? 1 : 0

  function complete() {
    progress.value = end
    album.value = back
    player = undefined

    if (back) {
      focusPage()
    }
  }

  if (progress.value === end || reduced.value === 'reduce') {
    complete()

    return
  }

  player = animate(createSpring(progress.value, end), {
    onUpdate(state) {
      progress.value = clamp(state.value, 0, 1)
    },
    onComplete: complete,
  })
}

function open(i: number) {
  index.value = i
  album.value = false
  progress.value = 0
  velocity.value = 0
  focusPage()
}

function browse(direction: number) {
  index.value = clamp(index.value + direction, 0, PHOTOS.length - 1)
  shift.value = 0
}

const gesture = createManager({
  plugins: [
    createEdgePan({
      inset: inset.value,
    }),
    createPan({
      axis: 'x',
      shouldLockAxis: true,
    }),
  ],
  rules: [createExclusiveRule('edgePan', 'pan')],
  mapPoint({ x, y }) {
    return {
      x: x - (viewport.value?.getBoundingClientRect().left ?? 0),
      y,
    }
  },
  onInput(frame) {
    active.value = !frame.isLast

    if (frame.isFirst) {
      ignored = !!player
      velocity.value = 0
      browsing.value = false
    }

    if (frame.type === 'cancel' && !ignored) {
      settle(false)
    }
  },
  onEdgePan({ movement, releaseVelocity }) {
    if (ignored) {
      return
    }

    progress.value = clamp(movement.x / Math.max(1, width.value), 0, 1)
    velocity.value = releaseVelocity.x
  },
  onEdgePanEnd({ movement, releaseVelocity }) {
    if (ignored) {
      return
    }

    velocity.value = releaseVelocity.x
    const angle = (Math.atan2(Math.abs(movement.y), movement.x) * 180) / Math.PI
    const far = movement.x >= (width.value * threshold.value) / 100

    settle(
      angle <= tolerance.value
        && movement.x > 8
        && (far || velocity.value >= speed.value),
    )
  },
  onEdgePanCancel() {
    if (!ignored) {
      settle(false)
    }
  },
  onPan({ movement }) {
    if (ignored) {
      return
    }

    browsing.value = true
    shift.value = clamp(movement.x / Math.max(1, width.value), -1, 1)
  },
  onPanEnd({ movement, releaseVelocity }) {
    if (ignored) {
      return
    }

    const flip =
      Math.abs(shift.value) > 0.2 || Math.abs(releaseVelocity.x) > 0.55

    browse(flip ? -Math.sign(movement.x) : 0)
  },
  onPanCancel() {
    shift.value = 0
  },
})

watch(inset, value =>
  gesture.updateOptions({
    edgePan: {
      inset: value,
    },
  }),
)

function handleKey(event: KeyboardEvent) {
  if (!isPlainKey(event) || active.value || player) {
    return
  }

  if (event.key === 'Backspace') {
    settle(true)
  } else if (event.key === 'ArrowRight') {
    browse(1)
  } else if (event.key === 'ArrowLeft') {
    browse(-1)
  } else {
    return
  }

  event.preventDefault()
}

useEventListener('keydown', e => {
  if (e.key === 'Escape' && active.value) {
    gesture.cancel()
  }
})
onBeforeUnmount(() => player?.cancel())
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <SettingSlider
        v-model="inset"
        :label="t('edgeBand')"
        :min="16"
        :max="90"
      >
        {{ inset }} px
      </SettingSlider>
      <SettingSlider
        v-model="threshold"
        :label="t('edgeCommit')"
        :min="20"
        :max="80"
      >
        {{ threshold }}%
      </SettingSlider>
      <SettingSlider
        v-model="speed"
        :label="t('edgeSpeed')"
        :min="0.2"
        :max="2"
        :step="0.05"
      >
        {{ speed.toFixed(2) }} px/ms
      </SettingSlider>
      <SettingSlider
        v-model="tolerance"
        :label="t('edgeAngle')"
        :min="10"
        :max="45"
      >
        {{ tolerance }}°
      </SettingSlider>
    </SceneSettings>
    <div
      ref="viewport"
      class="album select-none"
    >
      <div
        class="library"
        :inert="!album"
        :style="{ transform: 'translateX(' + (progress - 1) * 20 + '%)' }"
      >
        <strong>{{ t('edgeAlbum') }}</strong>
        <button
          v-for="(name, i) in PHOTOS"
          :key="name"
          type="button"
          :aria-current="i === index"
          @click="open(i)"
        >
          <img
            :src="'/playground/' + name + '.svg'"
            alt=""
          />
          <b>{{ t(name) }}</b>
          <ChevronRight :size="18" />
        </button>
      </div>
      <GestureSurface
        v-show="!album"
        class="page"
        :style="{ transform: 'translateX(' + progress * 100 + '%)' }"
        action="pan-y"
        :gesture="gesture"
        tabindex="0"
        role="group"
        :aria-label="t('edge')"
        aria-describedby="scene-keys-help"
        @keydown="handleKey"
      >
        <div
          class="strip"
          :style="{
            transform: 'translateX(' + (shift - index) * 100 + '%)',
            transition: active ? 'none' : undefined,
          }"
        >
          <img
            v-for="name in PHOTOS"
            :key="name"
            :src="'/playground/' + name + '.svg'"
            :alt="t(name)"
            draggable="false"
          />
        </div>
        <div
          class="band"
          :style="{ width: inset + 'px' }"
        >
          <ChevronRight />
        </div>
        <div class="caption">
          <b>{{ t(current) }}</b>
          <span>0{{ index + 1 }} / 03</span>
        </div>
      </GestureSurface>
    </div>
    <div class="scene-controls px-3 justify-between">
      <PlaygroundButton
        class="action"
        :icon="Images"
        :disabled="active"
        @click="album ? open(index) : settle(true)"
      >
        {{ t(album ? 'edgeOpen' : 'edgeReturn') }}
      </PlaygroundButton>
      <small role="status">
        {{ t(browsing && !album ? 'edgeBrowse' : 'edgeProgress') }} ·
        {{ Math.round(progress * 100) }}% · {{ velocity.toFixed(2) }} px/ms
      </small>
      <div
        v-if="!album"
        class="flex gap-1"
      >
        <PlaygroundButton
          class="action"
          :icon="ChevronLeft"
          :disabled="active || index === 0"
          :aria-label="t('previous')"
          @click="browse(-1)"
        />
        <PlaygroundButton
          class="action"
          :icon="ChevronRight"
          :disabled="active || index === PHOTOS.length - 1"
          :aria-label="t('next')"
          @click="browse(1)"
        />
      </div>
    </div>
  </div>
</template>
<style scoped>
.album {
  position: relative;
  overflow: hidden;
  background: var(--canvas);
  height: clamp(336px, 47vh, 520px);
}
.library {
  display: grid;
  gap: 9px;
  height: 100%;
  grid-template-rows: auto repeat(3, minmax(0, 1fr));
  padding: 18px;
  max-width: 560px;
  margin: auto;
}
.library button {
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: 12px;
  background: var(--vp-c-bg);
  padding: 7px 12px;
  text-align: left;
}
.library button[aria-current='true'] {
  box-shadow: inset 0 0 0 2px var(--accent);
}
.library img {
  width: 32%;
  max-height: 100%;
  object-fit: cover;
  border-radius: 6px;
}
.library svg {
  margin-left: auto;
}
.page,
.band,
.caption {
  position: absolute;
  inset: 0;
}
.page {
  background: var(--canvas);
  box-shadow: -8px 0 28px #10162f38;
  overflow: hidden;
  cursor: grab;
}
.strip {
  display: flex;
  height: 100%;
  pointer-events: none;
}
.strip img:nth-child(2) {
  object-position: 79% center;
}
.strip img {
  width: 100%;
  flex: none;
  object-fit: cover;
}
.band {
  right: auto;
  display: grid;
  place-items: center;
  color: white;
  background: #10234288;
  border-right: 2px dashed #ffffffb0;
}
.caption {
  top: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 34px 20px 16px;
  color: white;
  background: linear-gradient(transparent, #0f172aea);
  font-variant-numeric: tabular-nums;
}
.caption b {
  font-size: 22px;
}
@media (prefers-reduced-motion: no-preference) {
  .strip {
    transition: transform 0.24s ease-out;
  }
}
</style>
