<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import type { Point } from 'one-touch/core'
import { createManager, createExclusiveRule } from 'one-touch/manager'
import { clamp, createTransformMapper } from 'one-touch/physics'
import {
  createDoubleTapPan,
  createLongPressZoom,
  createMultiTap,
  createPan,
  createTap,
} from 'one-touch/recognizers'
import { computed, ref, useTemplateRef, watch } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import PlaygroundButton from '../components/PlaygroundButton.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { getArrowDelta, isPlainKey } from '../utils/keyboard'

/**
 * Maximum magnification of the illustration.
 */
const MAX_ZOOM = 8
/**
 * Vertical travel in CSS pixels per doubling before sensitivity is applied.
 */
const DOUBLING_PX = 100
const { t } = usePlaygroundI18n()
const host = useTemplateRef<HTMLElement>('host')
const { width, height } = useElementSize(host)
const interval = ref(300)
const radius = ref(32)
const threshold = ref(10)
const sensitivity = ref(1)
const priority = ref(true)
const view = ref({
  x: 0,
  y: 0,
  scale: 1,
})
const marker = ref<Point>()
const mode = ref('—')
let base = view.value
let origin: Point = {
  x: 0,
  y: 0,
}
let zooming = false
const mapScale = computed(() =>
  createTransformMapper({
    scaleSensitivity: sensitivity.value,
  }),
)

function show(x: number, y: number, scale: number) {
  view.value = {
    x: clamp(x, width.value * (1 - scale), 0),
    y: clamp(y, height.value * (1 - scale), 0),
    scale,
  }
}

function magnify(factor: number, point: Point, start = view.value) {
  const scale = clamp(start.scale * factor, 1, MAX_ZOOM)

  show(
    point.x + ((start.x - point.x) * scale) / start.scale,
    point.y + ((start.y - point.y) * scale) / start.scale,
    scale,
  )
}

function adjust(factor: number) {
  magnify(factor, {
    x: width.value / 2,
    y: height.value / 2,
  })
}

function restore() {
  marker.value = undefined
  show(0, 0, 1)
}

function dragZoom(factor: number, name: string) {
  zooming = true
  mode.value = name
  magnify(
    mapScale.value({
      scale: factor,
      rotation: 0,
      center: origin,
    }).scale,
    origin,
    base,
  )
}

const gesture = createManager({
  plugins: [
    createTap({
      doubleTap: {
        distance: radius.value,
      },
    }),
    createMultiTap({
      count: 3,
      distance: radius.value,
    }),
    createLongPressZoom({
      distancePerDoubling: DOUBLING_PX,
    }),
    createDoubleTapPan({
      distance: radius.value,
      threshold: threshold.value,
    }),
    createPan({
      threshold: threshold.value,
    }),
  ],
  rules: [createExclusiveRule('doubleTapPan', 'pan')],
  mapPoint(point) {
    const rect = host.value?.getBoundingClientRect()

    if (!rect) {
      return point
    }

    return {
      x: point.x - rect.left,
      y: point.y - rect.top,
    }
  },
  onInput(frame) {
    if (frame.isFirst) {
      base = view.value
      origin = frame.center
      zooming = false
    }
  },
  onTap({ center }) {
    mode.value = 'tap'
    marker.value = {
      x: (center.x - view.value.x) / view.value.scale,
      y: (center.y - view.value.y) / view.value.scale,
    }
  },
  onDoubleTap({ center }) {
    mode.value = 'doubleTap'
    magnify(2, center)
  },
  onMultiTap() {
    mode.value = 'multiTap'
    restore()
  },
  onPan({ movement }) {
    if (!zooming) {
      mode.value = 'pan'
      show(base.x + movement.x, base.y + movement.y, base.scale)
    }
  },
  onDoubleTapPan({ movement }) {
    dragZoom(2 ** (-movement.y / DOUBLING_PX), 'doubleTapPan')
  },
  onLongPressZoomStart(event) {
    origin = event.origin
    dragZoom(1, 'longPressZoom')
  },
  onLongPressZoom({ scale }) {
    dragZoom(scale, 'longPressZoom')
  },
  onPanCancel() {
    if (!zooming) {
      view.value = base
    }
  },
  onDoubleTapPanCancel() {
    view.value = base
  },
  onLongPressZoomCancel() {
    view.value = base
  },
})

watch([interval, radius, threshold, priority], () => {
  gesture.cancel()
  const match = {
    interval: interval.value,
    distance: radius.value,
  }

  gesture.updateOptions({
    tap: {
      doubleTap: match,
    },
    multiTap: match,
    doubleTapPan: {
      ...match,
      threshold: threshold.value,
    },
    pan: {
      threshold: threshold.value,
    },
  })

  if (priority.value) {
    gesture.enable('doubleTapPan')
  } else {
    gesture.disable('doubleTapPan')
  }
})
watch([width, height], restore)

function key(event: KeyboardEvent) {
  if (!isPlainKey(event)) {
    return
  }

  const delta = getArrowDelta(event.key)
  const { x, y, scale } = view.value

  if (delta) {
    show(x + delta.x, y + delta.y, scale)
  } else if (event.key === '+' || event.key === '=') {
    adjust(2)
  } else if (event.key === '-') {
    adjust(0.5)
  } else if (event.key === '0') {
    restore()
  } else if (event.key === 'Escape') {
    gesture.cancel()
  } else {
    return
  }

  event.preventDefault()
}
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <SettingSlider
        v-model="interval"
        :label="t('zoomInterval')"
        :min="100"
        :max="600"
        :step="10"
      >
        {{ interval }} ms
      </SettingSlider>
      <SettingSlider
        v-model="radius"
        :label="t('zoomRadius')"
        :min="8"
        :max="80"
      >
        {{ radius }} px
      </SettingSlider>
      <SettingSlider
        v-model="threshold"
        :label="t('benchThreshold')"
        :min="5"
        :max="32"
      >
        {{ threshold }} px
      </SettingSlider>
      <SettingSlider
        v-model="sensitivity"
        :label="t('zoomSensitivity')"
        :min="0.25"
        :max="2"
        :step="0.25"
      />
      <label>
        <input
          v-model="priority"
          type="checkbox"
        />
        {{ t('zoomPriority') }}
      </label>
    </SceneSettings>
    <div
      ref="host"
      class="photo"
    >
      <GestureSurface
        class="window"
        action="none"
        :gesture="gesture"
        role="group"
        tabindex="0"
        :aria-label="t('zoom')"
        aria-describedby="scene-keys-help"
        @keydown="key"
      >
        <div
          class="picture"
          :style="{
            transform:
              'translate('
              + view.x
              + 'px,'
              + view.y
              + 'px) scale('
              + view.scale
              + ')',
          }"
        ></div>
        <span
          v-if="marker"
          class="pin"
          :style="{
            left: view.x + marker.x * view.scale + 'px',
            top: view.y + marker.y * view.scale + 'px',
          }"
        ></span>
      </GestureSurface>
    </div>
    <div class="scene-controls px-3">
      <PlaygroundButton
        class="action"
        :aria-label="t('zoomLess')"
        :disabled="view.scale <= 1"
        @click="adjust(0.5)"
      >
        −
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        @click="restore"
      >
        1×
      </PlaygroundButton>
      <PlaygroundButton
        class="action"
        :aria-label="t('zoomMore')"
        :disabled="view.scale >= MAX_ZOOM"
        @click="adjust(2)"
      >
        +
      </PlaygroundButton>
      <output class="ml-auto font-mono text-xs">
        {{ mode }} · {{ view.scale.toFixed(2) }}×
      </output>
    </div>
  </div>
</template>
<style scoped>
.photo {
  height: clamp(260px, 49dvh, 540px);
  overflow: hidden;
}
.window,
.picture {
  position: relative;
  height: 100%;
  user-select: none;
  cursor: grab;
}
.window:active {
  cursor: grabbing;
}
.picture {
  background: url('/playground/lake.svg') center/cover;
  transform-origin: 0 0;
  pointer-events: none;
}
.pin {
  position: absolute;
  width: 19px;
  height: 19px;
  border-radius: 50% 50% 0;
  background: #df4531;
  border: 3px solid white;
  box-shadow: 0 1px 5px #0006;
  transform: translate(-50%, -100%) rotate(45deg);
  pointer-events: none;
}
</style>
