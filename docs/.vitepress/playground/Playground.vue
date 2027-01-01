<script setup lang="ts">
import {
  LucideArrowUpRight,
  LucideMove,
  LucidePointer,
  LucideScanEye,
  LucideZoomIn,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CodeXml,
  Keyboard,
  Maximize,
  Minimize,
  Mouse,
  RotateCcw,
} from '@lucide/vue'
import {
  useElementSize,
  useFullscreen,
  useCycleList,
  useUrlSearchParams,
} from '@vueuse/core'
import { TooltipProvider } from 'reka-ui'
import { onMounted, ref, watch, useTemplateRef } from 'vue'
import PlaygroundScene from './components/PlaygroundScene.vue'
import SceneNavigation from './components/SceneNavigation.vue'
import ScenePopover from './components/ScenePopover.vue'
import TraceInspector from './components/TraceInspector.vue'
import { usePlaygroundI18n } from './composables/usePlaygroundI18n'
import { PLAYGROUND_TABS } from './constants/playgroundScenes'
import AdaptersScene from './scenes/AdaptersScene.vue'
import AdvancedScene from './scenes/AdvancedScene.vue'
import BenchScene from './scenes/BenchScene.vue'
import BoardScene from './scenes/BoardScene.vue'
import BrowserScene from './scenes/BrowserScene.vue'
import ComparisonScene from './scenes/ComparisonScene.vue'
import ConstraintsScene from './scenes/ConstraintsScene.vue'
import ContinuityScene from './scenes/ContinuityScene.vue'
import CoordinatesScene from './scenes/CoordinatesScene.vue'
import CropScene from './scenes/CropScene.vue'
import DialScene from './scenes/DialScene.vue'
import DropzoneScene from './scenes/DropzoneScene.vue'
import EdgeScene from './scenes/EdgeScene.vue'
import GridScene from './scenes/GridScene.vue'
import InfiniteScene from './scenes/InfiniteScene.vue'
import InkScene from './scenes/InkScene.vue'
import IntentScene from './scenes/IntentScene.vue'
import JoystickScene from './scenes/JoystickScene.vue'
import LifecycleScene from './scenes/LifecycleScene.vue'
import MapScene from './scenes/MapScene.vue'
import MotionScene from './scenes/MotionScene.vue'
import NestedScene from './scenes/NestedScene.vue'
import PathScene from './scenes/PathScene.vue'
import PluginScene from './scenes/PluginScene.vue'
import PosterScene from './scenes/PosterScene.vue'
import ProcessingScene from './scenes/ProcessingScene.vue'
import ProfilerScene from './scenes/ProfilerScene.vue'
import RangeScene from './scenes/RangeScene.vue'
import RenderersScene from './scenes/RenderersScene.vue'
import RulesScene from './scenes/RulesScene.vue'
import SandboxScene from './scenes/SandboxScene.vue'
import ShortcutsScene from './scenes/ShortcutsScene.vue'
import SortScene from './scenes/SortScene.vue'
import SpatialScene from './scenes/SpatialScene.vue'
import SplitScene from './scenes/SplitScene.vue'
import StarsScene from './scenes/StarsScene.vue'
import StylusScene from './scenes/StylusScene.vue'
import TimelineScene from './scenes/TimelineScene.vue'
import TransformScene from './scenes/TransformScene.vue'
import WheelScene from './scenes/WheelScene.vue'
import ZoomScene from './scenes/ZoomScene.vue'
import Button from './ui/Button.vue'

/**
 * Mount only the selected example so its surface owns one input session.
 */
const SCENE_COMPONENTS = {
  motion: MotionScene,
  ink: InkScene,
  board: BoardScene,
  crop: CropScene,
  rules: RulesScene,
  path: PathScene,
  stars: StarsScene,
  map: MapScene,
  nested: NestedScene,
  poster: PosterScene,
  plugin: PluginScene,
  joystick: JoystickScene,
  sort: SortScene,
  split: SplitScene,
  dial: DialScene,
  processing: ProcessingScene,
  sandbox: SandboxScene,
  intent: IntentScene,
  coordinates: CoordinatesScene,
  comparison: ComparisonScene,
  lifecycle: LifecycleScene,
  stylus: StylusScene,
  infinite: InfiniteScene,
  spatial: SpatialScene,
  grid: GridScene,
  zoom: ZoomScene,
  shortcuts: ShortcutsScene,
  continuity: ContinuityScene,
  browser: BrowserScene,
  edge: EdgeScene,
  bench: BenchScene,
  transform: TransformScene,
  dropzone: DropzoneScene,
  wheel: WheelScene,
  range: RangeScene,
  adapters: AdaptersScene,
  renderers: RenderersScene,
  profiler: ProfilerScene,
  constraints: ConstraintsScene,
  timeline: TimelineScene,
  advanced: AdvancedScene,
}

const { t, packagesBasePath, apiBasePath } = usePlaygroundI18n()

const {
  state: currentScene,
  index: currentSceneIndex,
  go: selectScene,
  prev: previousScene,
  next: nextScene,
} = useCycleList([...PLAYGROUND_TABS])

/**
 * Remount the current example on reset to release pending recognizers.
 */
const resetCount = ref(0)
const lab = useTemplateRef<HTMLElement>('lab')
const navigation = useTemplateRef<HTMLElement>('navigation')
const { height: navigationHeight } = useElementSize(navigation, undefined, {
  box: 'border-box',
})
const { toggle, isFullscreen, isSupported } = useFullscreen(lab)

const query = useUrlSearchParams<{
  scene?: string | string[]
}>()

// Read deep links after hydration so the server and client start on the same scene.
onMounted(() => {
  watch(
    () => query.scene,
    key => {
      const index = PLAYGROUND_TABS.findIndex(scene => scene.key === key)

      selectScene(Math.max(0, index))
    },
    {
      immediate: true,
    },
  )
})

watch(currentScene, scene => {
  query.scene = scene.key
  resetCount.value = 0
})
</script>

<template>
  <TooltipProvider :delay-duration="250">
    <main
      ref="lab"
      class="touch-lab"
      :style="{ '--navigation-height': navigationHeight + 'px' }"
      :aria-label="t('playground')"
    >
      <div ref="navigation">
        <SceneNavigation
          :index="currentSceneIndex"
          :scene="currentScene"
          @select="selectScene"
        />
      </div>
      <div id="playground-stage">
        <div
          class="scene-workspace"
          v-if="currentScene.key !== 'live' && currentScene.key !== 'replay'"
        >
          <div class="work-area scene-area">
            <header class="lab-heading">
              <div>
                <div class="flex flex-wrap items-center gap-x-3">
                  <h1>{{ t(currentScene.key) }}</h1>
                  <small class="flex items-center gap-2 tabular-nums">
                    {{ t(currentScene.group) }}
                    <ChevronRight :size="13" />
                    {{ currentSceneIndex + 1 }} / {{ PLAYGROUND_TABS.length }}
                  </small>
                </div>
                <p>{{ t(`${currentScene.key}Hint`) }}</p>
              </div>
            </header>
            <span
              role="status"
              :aria-label="t('reset')"
              aria-atomic="true"
              class="sr-only"
            >
              <span
                v-if="resetCount"
                :key="resetCount"
              >
                {{ t('resetDone')(t(currentScene.key)) }}
              </span>
            </span>
            <span
              hidden
              id="scene-keys-help"
            >
              {{ t(`${currentScene.key}Keys`) }}
            </span>
            <div class="scene-body">
              <component
                v-if="'apis' in currentScene"
                :is="SCENE_COMPONENTS[currentScene.key]"
                :key="currentScene.key + resetCount"
              />
              <PlaygroundScene
                v-else
                :key="`${currentSceneIndex}-${resetCount}`"
                :mode="currentScene.key"
              />
            </div>
            <div
              class="scene-actions"
              :key="currentScene.key"
            >
              <Button
                size="icon"
                :aria-label="t('reset')"
                :title="t('reset')"
                @click="resetCount++"
              >
                <RotateCcw :size="17" />
              </Button>
              <ScenePopover
                :label="t('keyboard')"
                :icon="Keyboard"
              >
                <p>{{ t(`${currentScene.key}Keys`) }}</p>
              </ScenePopover>
              <ScenePopover
                :label="t('methods')"
                :icon="BookOpen"
              >
                <template v-if="'apis' in currentScene">
                  <div class="tip">
                    <b>
                      <component
                        :is="currentScene.icon"
                        :size="17"
                      />
                      {{ t(`${currentScene.key}Action`) }}
                    </b>
                    <p>{{ t(`${currentScene.key}Tip`) }}</p>
                  </div>
                  <div class="tip">
                    <b>
                      <LucideScanEye :size="17" />
                      {{ t(`${currentScene.key}Observe`) }}
                    </b>
                    <p>{{ t(`${currentScene.key}Details`) }}</p>
                  </div>
                </template>
                <template v-else>
                  <template v-if="currentScene.key === 'preview'">
                    <div
                      class="tip"
                      v-for="tip in [
                        'doubleTap',
                        'pinchZoom',
                        'panImage',
                      ] as const"
                      :key="tip"
                    >
                      <b>
                        <component
                          :size="17"
                          :is="
                            {
                              doubleTap: LucidePointer,
                              pinchZoom: LucideZoomIn,
                              panImage: LucideMove,
                            }[tip]
                          "
                        />
                        {{ t(tip) }}
                      </b>
                      <p>{{ t(`${tip}Tip`) }}</p>
                    </div>
                  </template>
                  <template v-else>
                    <div class="tip">
                      <b>{{ t(currentScene.key) }}</b>
                      <p>{{ t(`${currentScene.key}Details`) }}</p>
                    </div>
                    <div class="tip">
                      <b>{{ t('snapTitle') }}</b>
                      <p>{{ t('snap') }}</p>
                    </div>
                  </template>
                </template>
              </ScenePopover>
              <div id="scene-settings"></div>
              <Button
                v-if="isSupported"
                size="icon"
                :aria-label="t('fullscreen')"
                :title="t('fullscreen')"
                :aria-pressed="isFullscreen"
                @click="toggle()"
              >
                <component
                  :is="isFullscreen ? Minimize : Maximize"
                  :size="17"
                />
              </Button>
            </div>
          </div>
        </div>
        <TraceInspector :mode="currentScene.key" />
        <footer
          class="scene-footer"
          :key="currentScene.key"
        >
          <p
            v-if="'apis' in currentScene"
            class="flex items-center gap-2"
          >
            <Mouse
              :size="15"
              class="shrink-0"
            />
            {{ t(`${currentScene.key}Tip`) }}
          </p>
          <ScenePopover
            v-if="currentScene.key !== 'live' && currentScene.key !== 'replay'"
            show-label
            :icon="CodeXml"
            :label="'apis' in currentScene ? t('relatedApis') : t('howItWorks')"
          >
            <template v-if="'apis' in currentScene">
              <a
                v-for="[name, path] in currentScene.apis"
                :key="name"
                class="api-link"
                :href="apiBasePath + path"
              >
                <code>{{ name }}()</code>
                <LucideArrowUpRight :size="15" />
              </a>
            </template>
            <template v-else>
              <details
                v-for="key in ['recognizers', 'dom'] as const"
                :key="key"
              >
                <summary>{{ t(key) }}</summary>
                <p v-if="key === 'recognizers'">
                  {{
                    currentScene.key === 'preview'
                      ? t('previewDetails')
                      : t('snap')
                  }}
                </p>
                <p v-else>
                  touch-action:
                  {{
                    {
                      preview: 'none',
                      carousel: 'pan-y',
                      drawer: 'pan-x pinch-zoom',
                      swipe: 'pan-y pinch-zoom',
                    }[currentScene.key]
                  }}
                </p>
                <a :href="`${packagesBasePath}${key}`">{{ t(key) }} ↗</a>
              </details>
            </template>
          </ScenePopover>
          <div class="scene-paging flex items-center">
            <Button
              :aria-label="t('previousScene')"
              @click="previousScene()"
            >
              <ChevronLeft :size="16" />
              <span>{{ t('previousScene') }}</span>
            </Button>
            <Button
              :aria-label="t('nextScene')"
              @click="nextScene()"
            >
              <span>{{ t('nextScene') }}</span>
              <ChevronRight :size="16" />
            </Button>
          </div>
        </footer>
      </div>
    </main>
  </TooltipProvider>
</template>
<style src="./playground.css"></style>
<style scoped>
.touch-lab :deep(:focus-visible) {
  outline: 3px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
.touch-lab :deep(.stage :focus-visible) {
  outline-offset: -4px;
}
.touch-lab :deep(.delete:focus-visible) {
  outline-color: white;
}
.touch-lab :deep(.preview:focus-visible::after),
.touch-lab :deep(.carousel:focus-visible::after) {
  content: '';
  position: absolute;
  inset: 3px;
  z-index: 1;
  pointer-events: none;
  border: 3px solid white;
  border-radius: 15px;
  box-shadow:
    0 0 0 2px #142034,
    inset 0 0 0 2px #142034;
}
</style>
