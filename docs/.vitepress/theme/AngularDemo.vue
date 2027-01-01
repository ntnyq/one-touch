<script setup lang="ts">
import { useData } from 'vitepress'
import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import type { createAngularPreview } from '../../../examples/angular/src/preview.ts'

/**
 * Pair each runnable component with its source slot and localized instructions.
 */
const scenes = [
  {
    id: 'tap',
    api: 'OneTouchDirective',
    en: ['Tap', 'Tap the button to add one to the count.'],
    zh: ['点击', '点击圆形按钮，每次点击计数加一。'],
  },
  {
    id: 'pan',
    api: 'injectGesture',
    en: ['Drag', 'Drag horizontally or use the arrow keys to adjust progress.'],
    zh: ['拖动', '左右拖动滑块，或用左右方向键调节进度。'],
  },
  {
    id: 'hold',
    api: 'injectPluginGesture',
    en: [
      'Long press',
      'Hold for 600 ms to count once. Releasing early cancels the gesture.',
    ],
    zh: ['长按', '按住按钮 600 毫秒计数一次。提前松开可取消。'],
  },
] as const

/**
 * Use the current page language for Angular labels and surrounding controls.
 */
const { lang } = useData()
/**
 * Select the matching instruction pair for each scene.
 */
const locale = computed(() => (lang.value.startsWith('zh') ? 'zh' : 'en'))
/**
 * Keep the active component and its source slot in sync.
 */
const scene = ref<(typeof scenes)[number]>(scenes[0])
/**
 * Reserve this element for Angular to manage its own DOM.
 */
const host = useTemplateRef<HTMLElement>('host')
/**
 * Keep the Angular injector and component instances outside Vue proxies.
 */
const preview = shallowRef<Awaited<ReturnType<typeof createAngularPreview>>>()
/**
 * Allow source inspection even when the lazy import fails.
 */
const failed = ref(false)

/**
 * Release the previous Angular host before switching scenes or resetting.
 */
function reset() {
  preview.value?.show(scene.value.id)
}

watch(scene, reset)

/**
 * Load the runtime only in the browser on the Angular documentation page.
 */
async function mountPreview() {
  try {
    const { createAngularPreview } =
      await import('../../../examples/angular/src/preview.ts')

    if (!host.value) {
      return
    }

    const app = await createAngularPreview(host.value, lang.value)

    // Navigation can finish while Angular initializes its application injector.
    if (!host.value) {
      app.destroy()

      return
    }

    preview.value = app
    reset()
  } catch (error) {
    console.error(error)
    preview.value?.destroy()
    preview.value = undefined
    failed.value = true
  }
}

onMounted(mountPreview)
onUnmounted(() => preview.value?.destroy())
</script>

<template>
  <section
    class="angular-demo"
    :aria-label="
      locale === 'zh' ? 'Angular 手势示例' : 'Angular gesture examples'
    "
  >
    <div class="controls">
      <button
        v-for="item in scenes"
        :key="item.id"
        :aria-pressed="scene.id === item.id"
        @click="scene = item"
      >
        {{ item[locale][0] }}
      </button>
      <button
        class="reset"
        :disabled="!preview"
        @click="reset"
      >
        ↺ {{ locale === 'zh' ? '重置' : 'Reset' }}
      </button>
    </div>
    <div class="stage">
      <div
        ref="host"
        class="gesture-surface"
      />
      <span
        v-if="!preview"
        role="status"
      >
        {{
          failed
            ? locale === 'zh'
              ? '示例加载失败，请刷新页面。'
              : 'Reload the page to retry loading the example.'
            : locale === 'zh'
              ? '正在加载示例…'
              : 'Loading example…'
        }}
      </span>
    </div>
    <div
      class="description"
      aria-live="polite"
    >
      <strong>{{ scene.api }}</strong>
      {{ scene[locale][1] }}
    </div>
    <details>
      <summary>
        {{ locale === 'zh' ? '查看源码' : 'View source' }} · {{ scene.id }}.ts
      </summary>
      <div
        :key="scene.id"
        class="source"
      >
        <slot :name="scene.id" />
      </div>
    </details>
  </section>
</template>

<style scoped>
.angular-demo {
  --accent: #4654db;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  overflow: hidden;
  margin: 20px 0;
}
.controls {
  display: flex;
  gap: 4px;
  padding: 10px;
  font-size: 14px;
  flex-wrap: wrap;
}
.controls button {
  padding: 6px 14px;
  border-radius: 8px;
  font-weight: 600;
}
.controls button:hover {
  background: var(--vp-c-default-soft);
}
.controls button[aria-pressed='true'] {
  color: white;
  background: var(--accent);
}
.reset {
  margin-left: auto;
  color: var(--vp-c-brand-1);
}
.stage {
  display: grid;
  place-items: center;
  min-height: 298px;
  background: radial-gradient(#ced5f6 1px, transparent 1px) center / 20px 20px
    #e8ecff;
  user-select: none;
  -webkit-user-select: none;
}
.gesture-surface {
  width: min(100%, 440px);
  display: grid;
  place-items: center;
}
.stage :deep(.dial) {
  width: min(194px, 56vw);
}
:is(html.dark) .stage {
  --accent: #a3b2ff;
  background: radial-gradient(#374369 1px, transparent 1px) center / 20px 20px
    #202743;
}
:is(html.dark) .stage :deep(.dial) {
  box-shadow:
    inset 0 3px 4px #ffffff69,
    0 7px #303abb,
    0 3px 0 17px #303961,
    0 3px 0 18px #49547e,
    0 3px 0 34px #272f52,
    0 3px 0 35px #3b466f;
}
:is(html.dark) .stage :deep(.track) {
  background: #45517c;
}
.gesture-surface:empty {
  display: none;
}
.description {
  display: grid;
  padding: 16px 20px;
  font-size: 14px;
  color: var(--vp-c-text-2);
}
.description strong {
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
}
details {
  border-top: 1px solid var(--vp-c-divider);
}
summary {
  cursor: pointer;
  padding: 12px 20px;
  font-size: 14px;
  font-weight: 600;
}
.source :deep(pre) {
  max-height: 420px;
  overflow: auto;
}
.source :deep(div[class*='language-']) {
  margin: 0;
  border-radius: 0;
}
.angular-demo :deep(:focus-visible) {
  outline: 3px solid var(--vp-c-brand-1);
  outline-offset: -3px;
}
@media (max-width: 500px) {
  .controls button {
    padding: 6px 8px;
  }
}
</style>

<style src="../../../examples/angular/src/surface.css"></style>
