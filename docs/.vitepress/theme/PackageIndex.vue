<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { computed, ref } from 'vue'
import { data as packageGroups } from '../packageIndex.data.ts'
import IndexFilter from './IndexFilter.vue'

/**
 * Follow the language selected in the documentation.
 */
const { lang } = useData()
/**
 * Localize labels, descriptions and the API link together.
 */
const zh = computed(() => lang.value === 'zh-CN')
/**
 * Filter terms shared with the search field.
 */
const query = ref('')
/**
 * Match every term against package names, descriptions and category labels.
 */
const groups = computed(() => {
  const terms = query.value.trim().toLowerCase().split(/\s+/)

  const matches: typeof packageGroups = []

  for (const group of packageGroups) {
    const packages = group.packages.filter(pkg => {
      const text = [pkg.published, pkg.en, pkg.zh, group.en, group.zh]
        .join(' ')
        .toLowerCase()

      return terms.every(term => text.includes(term))
    })

    if (packages.length) {
      matches.push({
        ...group,
        packages,
      })
    }
  }

  return matches
})
</script>

<template>
  <main class="reference-index package-index">
    <header>
      <h1>{{ zh ? '包文档' : 'Packages' }}</h1>
      <a :href="withBase(zh ? '/zh/api/' : '/api/')">
        {{ zh ? 'API 参考' : 'API Reference' }} →
      </a>
    </header>
    <IndexFilter
      v-model="query"
      :label="zh ? '筛选包' : 'Filter packages'"
      :placeholder="
        zh ? '包名、分类或功能' : 'Package name, category or feature'
      "
      :clear-label="zh ? '清除筛选' : 'Clear filter'"
    />
    <div
      v-for="group in groups"
      :key="group.en"
    >
      <h2 v-if="group.en">{{ zh ? group.zh : group.en }}</h2>
      <div :class="group.en ? 'topics' : 'aggregate'">
        <div
          v-for="pkg in group.packages"
          :key="pkg.name"
        >
          <component :is="group.en ? 'h3' : 'h2'">
            <a :href="`./${pkg.name}`">{{ pkg.published }}</a>
          </component>
          <p>{{ zh ? pkg.zh : pkg.en }}</p>
        </div>
      </div>
    </div>
    <p
      v-if="!groups.length"
      role="status"
    >
      {{ zh ? '没有匹配的包。' : 'No matching packages.' }}
    </p>
  </main>
</template>

<style scoped src="./referenceIndex.css"></style>
<style scoped>
.aggregate {
  padding-bottom: 36px;
}
.aggregate h2 {
  font-size: 18px;
  border: none;
  padding-bottom: 8px;
}
.aggregate h2,
h3 {
  color: var(--vp-c-brand-1);
  overflow-wrap: anywhere;
  line-height: 1.5;
}
p {
  font-size: 15px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}
</style>
