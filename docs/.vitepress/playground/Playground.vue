<script setup lang="ts">
import { ref } from 'vue'
import Demo from './Demo.vue'
import Inspector from './Inspector.vue'

const { zh = false } = defineProps<{
  /**
   * Show the Chinese guide labels.
   * @default false
   */
  zh?: boolean
}>()
/**
 * Scene labels in display order.
 */
const scenes = zh
  ? ['图片预览', '轮播', '抽屉', '滑动删除']
  : ['Image preview', 'Carousel', 'Drawer', 'Swipe to delete']
/**
 * Instructions beside the active surface.
 */
const hints = zh
  ? [
      '双击或双指捏合缩放，放大后拖动图片。',
      '左右拖动切换图片，短距离快速滑动也能翻页。',
      '向上拖动底部把手展开详情，向下拖动收起。',
      '向左滑动一行，点击删除。向右滑动可收回按钮。',
    ]
  : [
      'Double-tap or pinch to zoom. Drag to explore the enlarged image.',
      'Drag left or right to browse. A short, quick flick also changes slides.',
      'Pull the handle up for details. Drag down to collapse.',
      'Swipe a row left to reveal Delete. Swipe right to close it.',
    ]
/**
 * Implementation notes matching the scene order.
 */
const details = zh
  ? [
      'onTransform 按变化量更新缩放和平移，缩放范围为 1 到 4 倍。双击以触点为中心放大，再次双击复原。',
      'pan.axis 设为 x，touch-action 设为 pan-y，保留页面纵向滚动。每次最多翻一页，首尾停止。',
      '只有把手接管纵向拖动。onPanCancel 会恢复拖动前的状态，点击按钮也可展开或收起。',
      '每行独立绑定横向拖动，同时只展开一行。删除只影响当前示例，切换场景会重置列表。',
    ]
  : [
      'onTransform updates scale and translation incrementally from 1× to 4×. Double-tap to zoom around the contact, then double-tap again to reset.',
      'pan.axis is x and touch-action is pan-y to keep vertical page scrolling. Each drag moves at most one slide and stops at either end.',
      'Only the handle captures vertical drags. onPanCancel restores the previous state. The button also opens and closes the drawer.',
      'Each row handles horizontal drags independently. Only one row stays open. Deletions are local and switching scenes restores the list.',
    ]
/**
 * Index of the selected example.
 */
const active = ref(0)
/**
 * Remount the current example on reset to release pending recognizers.
 */
const version = ref(0)
</script>

<template>
  <main class="touch-lab">
    <header>
      <h1>Playground</h1>
      <button
        class="reset"
        @click="version++"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path d="M3 4v7h7M3 11a9 9 0 1 1 2 7" />
        </svg>
        {{ zh ? '重置' : 'Reset' }}
      </button>
    </header>
    <div
      class="modes"
      role="group"
      :aria-label="zh ? '交互示例' : 'Examples'"
    >
      <button
        v-for="(scene, i) in scenes"
        :key="scene"
        :aria-pressed="active === i"
        @click="active = i"
      >
        {{ scene }}
      </button>
    </div>
    <p class="hint">{{ hints[active] }}</p>
    <Demo
      :key="active + '-' + version"
      :mode="active"
      :zh="zh"
    />
    <section class="notes">
      <h2>{{ zh ? '实现说明' : 'How it works' }}</h2>
      <p>{{ details[active] }}</p>
      <p v-if="active">
        {{
          zh
            ? '拖动达到行程的三分之一，或沿拖动方向以至少 0.5 px/ms 的速度松手，即可切换。取消时回到原位置。'
            : 'Move at least a third of the distance or release at 0.5 px/ms or faster in the same direction. Cancellation restores the starting position.'
        }}
      </p>
      <a :href="zh ? '/zh/packages/recognizers' : '/packages/recognizers'">
        {{ zh ? '识别器配置' : 'Recognizer options' }}
      </a>
      <a :href="zh ? '/zh/packages/dom' : '/packages/dom'">
        {{ zh ? '浏览器绑定' : 'Browser binding' }}
      </a>
    </section>
    <Inspector :zh="zh" />
  </main>
</template>

<style src="./playground.css"></style>
