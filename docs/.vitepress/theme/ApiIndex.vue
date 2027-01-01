<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { computed, ref } from 'vue'
import { data as apiGroups } from '../apiIndex.data.ts'
import IndexFilter from './IndexFilter.vue'

/**
 * VitePress keeps the active language across client-side navigation.
 */
const { lang } = useData()
/**
 * Select the translated topic labels and route prefix together.
 */
const zh = computed(() => lang.value === 'zh-CN')
/**
 * Current filter, cleared by Escape or the reset button.
 */
const query = ref('')
/**
 * Match each term against the symbol, topic and import paths.
 */
const groups = computed(() => {
  const filter = query.value.trim().toLowerCase()

  if (!filter) {
    return apiGroups
  }

  const terms = filter.split(/\s+/)
  const matches: typeof apiGroups = []

  for (const group of apiGroups) {
    const pages: typeof group.pages = []

    for (const page of group.pages) {
      const entries = page.entries.filter(entry => {
        const text = [
          page.en,
          page.zh,
          group.en,
          group.zh,
          entry.name,
          entry.keywords,
        ]
          .join(' ')
          .toLowerCase()

        return terms.every(term => text.includes(term))
      })

      if (entries.length) {
        pages.push({
          ...page,
          entries,
        })
      }
    }

    if (pages.length) {
      matches.push({
        ...group,
        pages,
      })
    }
  }

  return matches
})
</script>

<template>
  <main class="reference-index api-index">
    <header>
      <h1>{{ zh ? 'API 参考' : 'API Reference' }}</h1>
      <a :href="withBase(zh ? '/zh/guide/api' : '/guide/api')">
        {{ zh ? '查看全部导出' : 'All exports' }} →
      </a>
    </header>
    <IndexFilter
      v-model="query"
      :label="zh ? '筛选 API' : 'Filter APIs'"
      :placeholder="zh ? '名称、功能或导入路径' : 'Name, topic or import path'"
      :clear-label="zh ? '清除筛选' : 'Clear filter'"
    />
    <section
      v-for="group in groups"
      :key="group.en"
    >
      <h2>{{ zh ? group.zh : group.en }}</h2>
      <div class="topics">
        <div
          v-for="page in group.pages"
          :key="page.path"
        >
          <h3><a :href="`./${page.path}`">{{ zh ? page.zh : page.en }}</a></h3>
          <ul>
            <li
              v-for="entry in page.entries"
              :key="entry.anchor"
            >
              <a :href="`./${page.path}#${entry.anchor}`">{{ entry.name }}</a>
            </li>
          </ul>
        </div>
      </div>
    </section>
    <p
      v-if="!groups.length"
      role="status"
    >
      {{ zh ? '没有匹配的 API。' : 'No matching APIs.' }}
    </p>
  </main>
</template>

<style scoped src="./referenceIndex.css"></style>
