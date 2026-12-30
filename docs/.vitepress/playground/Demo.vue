<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import {
  createPreview,
  createTrack,
  initialView,
} from '../../../examples/vanilla/playground.ts'
import Surface from './Surface.vue'
import SwipeRow from './SwipeRow.vue'

const { mode, zh } = defineProps<{
  /**
   * Scene index selected by the parent. Changing scenes remounts this component.
   */
  mode: number
  /**
   * Use the Chinese captions and controls.
   */
  zh: boolean
}>()
/**
 * Translated captions in slide order.
 */
const titles = zh
  ? ['雪山湖畔', '落日灯塔', '极光小屋']
  : ['Alpine lake', 'Sunset beacon', 'Northern lights']
/**
 * Keep the original index as the row identity after deletion.
 */
const images = ['lake', 'coast', 'night'].map((name, id) => ({
  id,
  title: titles[id] ?? name,
  src: `/playground/${name}.svg`,
}))
/**
 * Measure the untransformed viewport in CSS pixels.
 */
const stage = useTemplateRef<HTMLDivElement>('stage')
/**
 * Preview offset and zoom relative to the fitted image.
 */
const view = ref(initialView)
/**
 * Fractional slide or drawer position during a drag.
 */
const position = ref(0)
/**
 * Suppress CSS transitions while following the pointer.
 */
const dragging = ref(false)
/**
 * Last settled page or drawer position.
 */
const index = ref(0)
/**
 * Drawer travel in CSS pixels, excluding the visible handle.
 */
const drawerHeight = 152
/**
 * Only the preview scene owns a zoom manager.
 */
const preview =
  mode === 0
    ? createPreview(
        () => stage.value?.getBoundingClientRect() ?? new DOMRect(),
        value => {
          view.value = value
        },
      )
    : undefined
/**
 * Horizontal paging and vertical drawer snapping share the same drag policy.
 */
const track =
  mode === 1 || mode === 2
    ? createTrack({
        axis: mode === 1 ? 'x' : 'y',
        extent() {
          return mode === 1 ? (stage.value?.clientWidth ?? 1) : drawerHeight
        },
        last: mode === 1 ? images.length - 1 : 1,
        render(value, moving) {
          position.value = value
          dragging.value = moving

          if (!moving) {
            index.value = value
          }
        },
      })
    : undefined
/**
 * Revealed row ID, or -1 when all actions are hidden.
 */
const opened = ref(-1)
/**
 * Deletion order for undo without mutating the gallery.
 */
const removed = ref<number[]>([])

/**
 * Hide a saved image and close the action tray.
 * @param id - Original image index.
 */
function remove(id: number) {
  opened.value = -1
  removed.value.push(id)
}
</script>

<template>
  <div
    ref="stage"
    class="stage"
    :class="{ dragging, album: mode === 3 }"
  >
    <Surface
      v-if="preview"
      class="preview"
      :gesture="preview.gesture"
      action="none"
    >
      <img
        :src="images[0]?.src"
        :alt="titles[0]"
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
      />
    </Surface>
    <Surface
      v-else-if="mode === 1 && track"
      class="carousel"
      :gesture="track.gesture"
      action="pan-y"
    >
      <div
        class="strip"
        :style="{ transform: 'translateX(' + -position * 100 + '%)' }"
      >
        <img
          v-for="image in images"
          :key="image.id"
          :src="image.src"
          :alt="image.title"
          :aria-hidden="index !== image.id"
        />
      </div>
    </Surface>
    <template v-else-if="mode === 2 && track">
      <img
        :src="images[2]?.src"
        :alt="titles[2]"
      />
      <div
        class="sheet"
        :style="{
          transform: 'translateY(' + (1 - position) * drawerHeight + 'px)',
        }"
      >
        <Surface
          class="handle"
          :gesture="track.gesture"
          action="none"
        >
          <strong>{{ titles[2] }}</strong>
        </Surface>
        <button
          :aria-expanded="!!index"
          @click="track.select(1 - index)"
        >
          {{ index ? (zh ? '收起' : 'Close') : zh ? '展开' : 'Open' }}
        </button>
        <div
          :style="{ height: drawerHeight + 'px' }"
          :aria-hidden="!index"
        >
          <p>
            {{
              zh
                ? '雪夜里，极光照亮山谷，小屋的窗户透出暖光。'
                : 'Aurora over a snowy valley with warm light in the cabin windows.'
            }}
          </p>
          <div class="swatches">
            <i
              v-for="color in [
                '#131946',
                '#566ecc',
                '#7dfae1',
                '#c3e3f7',
                '#ffcf80',
              ]"
              :key="color"
              :style="{ background: color }"
            />
          </div>
        </div>
      </div>
    </template>
    <template v-else>
      <header>
        <strong aria-live="polite">
          {{ zh ? '收藏' : 'Saved' }} · {{ images.length - removed.length }}
        </strong>
        <button
          :disabled="!removed.length"
          @click="removed.pop()"
        >
          {{ zh ? '撤销删除' : 'Undo delete' }}
        </button>
      </header>
      <SwipeRow
        v-for="image in images.filter(item => !removed.includes(item.id))"
        :key="image.id"
        :image="image"
        :zh="zh"
        :open="opened === image.id"
        @toggle="opened = $event ? image.id : -1"
        @remove="remove(image.id)"
      />
      <p v-if="removed.length === images.length">
        {{
          zh
            ? '收藏已清空，可撤销删除或重置。'
            : 'No saved images. Undo a deletion or reset.'
        }}
      </p>
    </template>
  </div>
  <div
    v-if="preview"
    class="tools"
  >
    <button
      :disabled="view.scale <= 1"
      :aria-label="zh ? '缩小' : 'Zoom out'"
      @click="preview.resize(view.scale - 0.5)"
    >
      −
    </button>
    <output>{{ Math.round(view.scale * 100) }}%</output>
    <button
      :disabled="view.scale >= 4"
      :aria-label="zh ? '放大' : 'Zoom in'"
      @click="preview.resize(view.scale + 0.5)"
    >
      +
    </button>
  </div>
  <div
    v-if="mode === 1 && track"
    class="tools"
  >
    <button
      :disabled="!index"
      :aria-label="zh ? '上一张' : 'Previous'"
      @click="track.select(index - 1)"
    >
      ←
    </button>
    <output>{{ titles[index] }} · {{ index + 1 }} / {{ images.length }}</output>
    <button
      :disabled="index === images.length - 1"
      :aria-label="zh ? '下一张' : 'Next'"
      @click="track.select(index + 1)"
    >
      →
    </button>
  </div>
</template>
