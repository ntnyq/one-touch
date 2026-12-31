<script setup lang="ts">
import { useCycleList } from '@vueuse/core'
import { ref } from 'vue'
import PlaygroundButton from './components/PlaygroundButton.vue'
import PlaygroundScene from './components/PlaygroundScene.vue'
import TraceInspector from './components/TraceInspector.vue'
import { usePlaygroundI18n } from './composables/usePlaygroundI18n'
import { PLAYGROUND_SCENES } from './constants/playgroundScenes'

const { t, packagesBasePath } = usePlaygroundI18n()

const {
  state: currentScene,
  index: currentSceneIndex,
  go: selectScene,
} = useCycleList([...PLAYGROUND_SCENES])

/**
 * Remount the current example on reset to release pending recognizers.
 */
const resetCount = ref(0)
</script>

<template>
  <main
    class="touch-lab mx-auto max-w-852px px-4.5 pt-[clamp(24px,5vw,52px)] pb-16 leading-[1.6]"
  >
    <header class="flex items-center justify-between gap-2.5">
      <h1
        class="text-[clamp(30px,4vw,40px)] leading-tight font-bold tracking-tight"
      >
        {{ t('playground') }}
      </h1>
      <PlaygroundButton
        icon="i-lucide-rotate-ccw"
        class="px-3"
        @click="resetCount++"
      >
        {{ t('reset') }}
      </PlaygroundButton>
    </header>
    <div
      class="grid grid-cols-4 p-1 rounded-3.5 mt-5.5 bg-[var(--vp-c-bg-soft)]"
      role="group"
      :aria-label="t('examples')"
    >
      <PlaygroundButton
        :icon="scene.icon"
        v-for="(scene, sceneIndex) in PLAYGROUND_SCENES"
        :key="scene.key"
        class="p-1 leading-tight max-[540px]:flex-col max-[540px]:text-13px"
        :class="
          currentSceneIndex === sceneIndex
            ? 'bg-[var(--vp-c-bg)] shadow-sm'
            : '!text-[var(--vp-c-text-2)]'
        "
        :aria-pressed="currentSceneIndex === sceneIndex"
        @click="selectScene(sceneIndex)"
      >
        {{ t(scene.key) }}
      </PlaygroundButton>
    </div>
    <p class="mt-4.5 mb-3.5 max-[540px]:text-sm">
      {{ t(`${currentScene.key}Hint`) }}
    </p>
    <PlaygroundScene
      :key="currentSceneIndex + '-' + resetCount"
      :mode="currentScene.key"
    />
    <section
      class="border-t border-t-solid border-[var(--vp-c-divider)] mt-7.5 pt-5 text-15px text-[var(--vp-c-text-2)]"
    >
      <h2
        class="flex items-center gap-2 text-lg font-semibold text-[var(--vp-c-text-1)]"
      >
        <span
          aria-hidden="true"
          class="i-lucide-code-xml shrink-0"
        />
        {{ t('howItWorks') }}
      </h2>
      <p class="my-2">{{ t(`${currentScene.key}Details`) }}</p>
      <p
        class="my-2"
        v-if="currentScene.key !== 'preview'"
      >
        {{ t('snap') }}
      </p>
      <a
        class="inline-flex items-center gap-1.5 mr-5 py-2 text-[var(--vp-c-brand-1)] hover:underline"
        :href="packagesBasePath + 'recognizers'"
      >
        <span
          aria-hidden="true"
          class="i-lucide-hand shrink-0"
        />
        {{ t('recognizers') }}
      </a>
      <a
        class="inline-flex items-center gap-1.5 mr-5 py-2 text-[var(--vp-c-brand-1)] hover:underline"
        :href="packagesBasePath + 'dom'"
      >
        <span
          aria-hidden="true"
          class="i-lucide-monitor shrink-0"
        />
        {{ t('dom') }}
      </a>
    </section>
    <TraceInspector />
  </main>
</template>
