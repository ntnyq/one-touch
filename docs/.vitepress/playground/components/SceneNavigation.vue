<script setup lang="ts">
import { LayoutGrid, X } from '@lucide/vue'
import { useMediaQuery } from '@vueuse/core'
import { PopoverRoot as Popover, PopoverTrigger, PopoverClose } from 'reka-ui'
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import { PLAYGROUND_TABS, SCENE_GROUPS } from '../constants/playgroundScenes'
import Button from '../ui/Button.vue'
import PopoverContent from '../ui/PopoverContent.vue'
import Select from '../ui/Select.vue'
import { getNavigationIndex, isPlainKey } from '../utils/keyboard'

/**
 * Minimum width in CSS pixels for the category buttons and directory shortcut.
 */
const TOOLBAR_WIDTH_PX = 1140

type Scene = (typeof PLAYGROUND_TABS)[number]
const props = defineProps<{ scene: Scene; index: number }>()
const emit = defineEmits<{ select: [index: number] }>()
const { t } = usePlaygroundI18n()
const compact = useMediaQuery(`(max-width: ${TOOLBAR_WIDTH_PX - 1}px)`, {
  ssrWidth: TOOLBAR_WIDTH_PX,
})
const toolbar = useTemplateRef<HTMLElement>('toolbar')
const total = PLAYGROUND_TABS.length
const categories = useTemplateRef<HTMLElement>('categories')
const groupIndex = computed(() =>
  SCENE_GROUPS.findIndex(group => group.key === props.scene.group),
)
const activeScenes = computed(
  () => SCENE_GROUPS[groupIndex.value]?.scenes ?? [],
)
const lastVisited = new Map<Scene['group'], Scene['key']>()

watch(
  () => props.scene,
  scene => {
    lastVisited.set(scene.group, scene.key)
  },
  {
    immediate: true,
  },
)

function selectGroup(index: number) {
  const group = SCENE_GROUPS[index]

  if (!group) {
    return
  }

  const previous = group.scenes.find(
    item => item.key === lastVisited.get(group.key),
  )

  const target = previous ?? group.scenes[0]

  if (target) {
    choose(target)
  }
}

function choose(scene: Scene) {
  emit('select', PLAYGROUND_TABS.indexOf(scene))
}

async function navigate(event: KeyboardEvent, byGroup = false) {
  if (!isPlainKey(event)) {
    return
  }

  const count = byGroup ? SCENE_GROUPS.length : total
  const next = getNavigationIndex(
    event.key,
    byGroup ? groupIndex.value : props.index,
    count - 1,
  )

  if (next === undefined) {
    return
  }

  event.preventDefault()

  if (byGroup) {
    selectGroup((next + count) % count)
  } else {
    emit('select', next)
  }

  await nextTick()
  const container = byGroup ? categories.value : toolbar.value

  container?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus()
}

function focusCurrent(event: Event) {
  event.preventDefault()
  document
    .querySelector<HTMLButtonElement>('.scene-directory [aria-current=true]')
    ?.focus()
}
</script>

<template>
  <nav
    class="scene-nav"
    :aria-label="t('categories')"
  >
    <template v-if="compact">
      <Select
        :label="t('categories')"
        :model-value="groupIndex"
        :options="
          SCENE_GROUPS.map((group, index) => ({
            label: t(group.key),
            value: index,
          }))
        "
        @update:model-value="selectGroup"
      />
      <Select
        :label="t('examples')"
        :model-value="index"
        :options="
          activeScenes.map(item => ({
            label: t(item.key),
            value: PLAYGROUND_TABS.indexOf(item),
          }))
        "
        @update:model-value="emit('select', $event)"
      />
    </template>
    <div
      v-else
      ref="categories"
      class="categories"
      role="group"
      :aria-label="t('categories')"
      @keydown="navigate($event, true)"
    >
      <Button
        v-for="(group, position) in SCENE_GROUPS"
        :key="group.key"
        :aria-pressed="group.key === scene.group"
        :tabindex="group.key === scene.group ? 0 : -1"
        aria-controls="scene-options"
        @click="selectGroup(position)"
      >
        {{ t(group.key) }}
        <small aria-hidden="true">{{ group.scenes.length }}</small>
      </Button>
    </div>
    <Popover :key="String(compact)">
      <PopoverTrigger as-child>
        <Button
          variant="outline"
          class="directory-trigger"
          :title="t('allScenes')"
          :aria-label="t('allScenes')"
          :aria-describedby="
            scene.key === 'swipe' ? 'scene-keys-help' : undefined
          "
          @keydown="navigate"
        >
          <LayoutGrid :size="17" />
          <span v-if="!compact">{{ t('allScenes') }}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        class="scene-directory"
        align="end"
        :collision-padding="10"
        :aria-label="t('allScenes')"
        @open-auto-focus="focusCurrent"
      >
        <header class="flex items-center justify-between">
          <h2>
            {{ t('allScenes') }}
            <small>{{ total }}</small>
          </h2>
          <PopoverClose as-child>
            <Button
              size="icon"
              :aria-label="t('closeDirectory')"
            >
              <X :size="16" />
            </Button>
          </PopoverClose>
        </header>
        <section
          v-for="group in SCENE_GROUPS"
          :key="group.key"
          :aria-label="t(group.key)"
        >
          <h3>{{ t(group.key) }}</h3>
          <div class="directory-items">
            <PopoverClose
              v-for="item in group.scenes"
              :key="item.key"
              as-child
            >
              <Button
                :aria-current="item.key === scene.key"
                @click="choose(item)"
              >
                <component
                  :is="item.icon"
                  :size="18"
                  aria-hidden="true"
                />
                <span>{{ t(item.key) }}</span>
              </Button>
            </PopoverClose>
          </div>
        </section>
      </PopoverContent>
    </Popover>
    <div
      v-if="!compact"
      id="scene-options"
      ref="toolbar"
      role="toolbar"
      aria-describedby="scene-keys"
      @keydown="navigate($event)"
      :aria-label="t('examples')"
    >
      <Button
        v-for="item in activeScenes"
        :key="item.key"
        :tabindex="item.key === scene.key ? 0 : -1"
        aria-controls="playground-stage"
        :aria-describedby="
          item.key === 'swipe' && scene.key === item.key
            ? 'scene-keys-help'
            : undefined
        "
        :aria-pressed="item.key === scene.key"
        @click="choose(item)"
      >
        <component
          :is="item.icon"
          :size="17"
          aria-hidden="true"
        />
        {{ t(item.key) }}
      </Button>
    </div>
    <span
      id="scene-keys"
      class="sr-only"
    >
      {{ t('sceneKeys') }}
    </span>
  </nav>
</template>
<style scoped>
.scene-nav {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 0 16px;
  border-bottom: 1px solid var(--line);
  padding: 0 var(--gutter);
}
.categories,
[role='toolbar'] {
  display: flex;
  align-items: center;
}
.categories {
  justify-content: space-between;
}
.categories button {
  padding-inline: 8px;
  min-height: 50px;
  color: var(--muted);
  border-radius: 0;
}
.categories small {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.categories button[aria-pressed='true'] {
  color: var(--accent);
  box-shadow: inset 0 -2px currentColor;
}
[role='toolbar'] {
  grid-column: 1 / -1;
  border-top: 1px solid var(--line);
  padding-block: 7px;
  flex-wrap: wrap;
  gap: 4px;
}
[role='toolbar'] button,
.directory-trigger {
  padding-inline: 12px;
  min-height: 36px;
}
[role='toolbar'] button[aria-pressed='true'],
button[aria-current='true'] {
  background: var(--vp-c-brand-soft);
  color: var(--accent);
}
.directory-trigger {
  color: var(--accent);
}
.scene-nav:has([role='combobox']) {
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) auto;
  padding-block: 7px;
  gap: 6px;
}
.scene-nav :deep([role='combobox']) {
  min-width: 0;
  gap: 2px;
  padding-inline: 6px;
  height: 44px;
}
.scene-nav :deep([role='combobox'] > span:first-child) {
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: 13px;
  line-height: 1.3;
  text-align: left;
}
.scene-nav:has([role='combobox']) .directory-trigger {
  min-height: 44px;
}
:global(.touch-lab .scene-directory) {
  width: min(540px, calc(100vw - 20px));
  padding: 0 12px 6px;
  max-height: min(78dvh, var(--reka-popover-content-available-height));
  overflow: auto;
  overscroll-behavior: contain;
}
header {
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--vp-c-bg);
  padding-block: 6px;
}
section {
  border-top: 1px solid var(--line);
  padding-block: 8px;
}
h3 {
  color: var(--muted);
  font-size: 13px;
  padding: 2px 8px;
}
.directory-items {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
section button {
  justify-content: flex-start;
  padding: 6px 8px;
  text-align: left;
  line-height: 1.35;
  scroll-margin-top: 54px;
}
section button :deep(svg) {
  flex-shrink: 0;
}
</style>
