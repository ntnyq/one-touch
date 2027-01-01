<script setup lang="ts">
import { useElementBounding } from '@vueuse/core'
import { createSession } from 'one-touch/core'
import type { Point } from 'one-touch/core'
import {
  createCanvasMapper,
  invertMatrix,
  multiplyMatrix,
  transformPoint,
} from 'one-touch/math'
import type { Matrix } from 'one-touch/math'
import { clamp } from 'one-touch/physics'
import { computed, ref, useTemplateRef, watchEffect } from 'vue'
import GestureSurface from '../components/GestureSurface.vue'
import SceneSettings from '../components/SceneSettings.vue'
import SettingSlider from '../components/SettingSlider.vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { getArrowDelta, isPlainKey } from '../utils/keyboard'

/**
 * Object coordinates rotate independently of the world axes.
 */
const OBJECT: Matrix = [0.96, -0.28, 0.28, 0.96, 88, 18]
const { t } = usePlaygroundI18n()
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const { left, top, width, height } = useElementBounding(canvas)
const ratio = ref(2)
const scale = ref(1)
const angle = ref(-12)
const origin = ref(31)
const size = ref(100)
const pointer = ref({
  x: 0.5,
  y: 0.5,
})
const local = computed(() => ({
  x: width.value * pointer.value.x,
  y: height.value * pointer.value.y,
}))
const client = computed(() => ({
  x: local.value.x + left.value,
  y: local.value.y + top.value,
}))
const matrix = computed<Matrix>(() => {
  const radians = (angle.value * Math.PI) / 180
  const c = Math.cos(radians) * scale.value
  const s = Math.sin(radians) * scale.value

  return multiplyMatrix(
    [ratio.value, 0, 0, ratio.value, 0, 0],
    [c, s, -s, c, (width.value * origin.value) / 100, height.value / 2],
  )
})
const backing = computed(() => ({
  x: local.value.x * ratio.value,
  y: local.value.y * ratio.value,
}))
const world = computed(() =>
  createCanvasMapper({
    left: left.value,
    top: top.value,
    pixelRatio: ratio.value,
    matrix: matrix.value,
  })(client.value),
)
const object = computed(() => transformPoint(invertMatrix(OBJECT), world.value))
const error = computed(() => {
  const p = transformPoint(multiplyMatrix(matrix.value, OBJECT), object.value)

  return Math.hypot(p.x - backing.value.x, p.y - backing.value.y) / ratio.value
})
const rows = computed(
  () =>
    [
      ['clientSpace', client.value],
      ['localSpace', local.value],
      ['pixelSpace', backing.value],
      ['worldSpace', world.value],
      ['objectSpace', object.value],
    ] as const,
)

function place(x: number, y: number) {
  if (!width.value || !height.value) {
    return
  }

  pointer.value = {
    x: clamp(x / width.value, 0, 1),
    y: clamp(y / height.value, 0, 1),
  }
}

const gesture = createSession({
  mapPoint(p) {
    return {
      x: p.x - left.value,
      y: p.y - top.value,
    }
  },
  onInput(frame) {
    place(frame.center.x, frame.center.y)
  },
})

function key(e: KeyboardEvent) {
  if (!isPlainKey(e)) {
    return
  }

  const delta = getArrowDelta(e.key)

  if (!delta) {
    return
  }

  e.preventDefault()
  place(local.value.x + delta.x, local.value.y + delta.y)
}

function format(p: Point) {
  return `${p.x.toFixed(1)}, ${p.y.toFixed(1)}`
}

function render() {
  const node = canvas.value
  const ctx = node?.getContext('2d')

  if (!node || !ctx || !width.value || !height.value) {
    return
  }

  const w = Math.round(width.value * ratio.value)
  const h = Math.round(height.value * ratio.value)

  if (node.width !== w) {
    node.width = w
  }

  if (node.height !== h) {
    node.height = h
  }

  ctx.resetTransform()
  ctx.clearRect(0, 0, w, h)
  ctx.setTransform(...matrix.value)
  drawWorld(ctx)
  drawChip(ctx)
  ctx.setTransform(ratio.value, 0, 0, ratio.value, 0, 0)
  ctx.strokeStyle = '#ffcc66'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(local.value.x, local.value.y, 11, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.fillStyle = '#ffcc66'
  ctx.fillRect(local.value.x - 2, local.value.y - 2, 4, 4)
}

function drawWorld(context: CanvasRenderingContext2D) {
  const ctx = context
  const extent = Math.ceil(Math.hypot(width.value, height.value) / scale.value)

  ctx.lineWidth = 1 / scale.value
  ctx.strokeStyle = '#29475a'
  ctx.beginPath()

  for (let i = 0; i < extent; i += 32) {
    for (const offset of [-i, i]) {
      ctx.moveTo(offset, -extent)
      ctx.lineTo(offset, extent)
      ctx.moveTo(-extent, offset)
      ctx.lineTo(extent, offset)
    }
  }

  ctx.stroke()
  ctx.strokeStyle = '#7ecec4'
  ctx.beginPath()
  ctx.moveTo(-extent, 0)
  ctx.lineTo(extent, 0)
  ctx.moveTo(0, -extent)
  ctx.lineTo(0, extent)
  ctx.stroke()
  ctx.fillStyle = '#c2f5e6'
  ctx.font = '13px monospace'
  ctx.fillText('0,0', -30, -8)
}

function drawChip(context: CanvasRenderingContext2D) {
  const ctx = context

  ctx.transform(...OBJECT)
  ctx.fillStyle = '#116c67'
  ctx.fillRect(-67, -43, 134, 86)
  ctx.strokeStyle = '#88ebd1'
  ctx.strokeRect(-67, -43, 134, 86)
  ctx.fillStyle = '#aff4dd'

  for (let i = -48; i <= 48; i += 16) {
    ctx.fillRect(i, -51, 6, 8)
    ctx.fillRect(i, 43, 6, 8)
  }

  ctx.fillText('0,0', 6, -7)
  ctx.beginPath()
  ctx.arc(0, 0, 3, 0, 2 * Math.PI)
  ctx.fill()
}

watchEffect(render)
</script>
<template>
  <div class="stage">
    <SceneSettings>
      <SettingSlider
        v-model="size"
        :label="t('canvasSize')"
        :min="60"
        :max="100"
      >
        {{ size }}%
      </SettingSlider>
      <SettingSlider
        v-model="ratio"
        :label="t('pixelRatioLabel')"
        :min="1"
        :max="3"
      >
        {{ ratio }}×
      </SettingSlider>
      <SettingSlider
        v-model="origin"
        :label="t('canvasOrigin')"
        :min="10"
        :max="90"
      >
        {{ origin }}%
      </SettingSlider>
      <SettingSlider
        v-model="angle"
        :label="t('canvasAngle')"
        :min="-180"
        :max="180"
      >
        {{ angle }}°
      </SettingSlider>
      <SettingSlider
        v-model="scale"
        :label="t('canvasScale')"
        :min="0.5"
        :max="2"
        :step="0.1"
      >
        {{ scale }}×
      </SettingSlider>
    </SceneSettings>
    <div class="canvas-bed">
      <GestureSurface
        :gesture="gesture"
        action="none"
        tabindex="0"
        role="group"
        aria-describedby="scene-keys-help"
        :aria-label="t('coordinates')"
        :style="{ width: size + '%' }"
        @keydown="key"
      >
        <canvas
          ref="canvas"
          aria-hidden="true"
        />
      </GestureSurface>
    </div>
    <div class="size-line">
      <span>{{ Math.round(width) }} × {{ Math.round(height) }} CSS px</span>
      <b>{{ ratio }}×</b>
      <span>
        {{ Math.round(width * ratio) }} × {{ Math.round(height * ratio) }} px
      </span>
    </div>
    <dl>
      <div
        v-for="[name, point] in rows"
        :key="name"
      >
        <dt>{{ t(name) }}</dt>
        <dd>{{ format(point) }}</dd>
      </div>
      <div>
        <dt>{{ t('roundTrip') }}</dt>
        <dd>{{ error.toFixed(5) }} px</dd>
      </div>
    </dl>
  </div>
</template>
<style scoped>
.canvas-bed {
  display: grid;
  justify-items: center;
  background: var(--vp-c-bg-soft);
}
canvas {
  display: block;
  width: 100%;
  height: clamp(236px, 36dvh, 420px);
  background: #112a3c;
  cursor: crosshair;
}
.size-line {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
  background: var(--vp-c-bg-soft);
  padding: 10px 14px;
  font: 12px monospace;
}
dl {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin: 0;
  padding: 14px;
}
dt {
  font-size: 13px;
  color: var(--vp-c-text-2);
}
dd {
  margin: 0;
  font: 600 14px/1.8 monospace;
  overflow-wrap: anywhere;
}
dl div:last-child {
  color: var(--vp-c-brand-1);
}
@media (max-width: 650px) {
  dl {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
