<script setup lang="ts">
import { LucideSearch, LucideX } from '@lucide/vue'
import { ref } from 'vue'

/**
 * Localized labels for the index search field and clear button.
 */
defineProps<{
  /**
   * Accessible name for the filter.
   */
  label: string
  /**
   * Searchable fields on this index.
   */
  placeholder: string
  /**
   * Accessible name for clearing the search.
   */
  clearLabel: string
}>()

/**
 * Search text shared with the parent index.
 */
const query = defineModel<string>({
  required: true,
})
/**
 * Return keyboard focus to the filter after clearing a search.
 */
const search = ref<HTMLInputElement>()

/**
 * Restore the full list and keep the filter ready for another query.
 */
function clearFilter() {
  query.value = ''
  search.value?.focus()
}
</script>
<template>
  <div
    class="filter"
    role="search"
  >
    <LucideSearch
      :size="17"
      aria-hidden="true"
    />
    <input
      ref="search"
      v-model="query"
      type="search"
      :aria-label="label"
      :placeholder="placeholder"
      @keydown.esc.prevent="clearFilter"
    />
    <button
      v-if="query"
      type="button"
      :aria-label="clearLabel"
      @click="clearFilter"
    >
      <LucideX
        :size="17"
        aria-hidden="true"
      />
    </button>
  </div>
</template>
<style scoped>
.filter {
  display: flex;
  align-items: center;
  margin: 26px 0 40px;
  padding: 0 0 0 14px;
  gap: 10px;
  border-radius: 8px;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
}
.filter:focus-within {
  border-color: var(--vp-c-brand-1);
}
input::placeholder {
  color: var(--vp-c-text-2);
  opacity: 1;
}
input::-webkit-search-cancel-button {
  appearance: none;
}
.filter > svg {
  flex: none;
}
button {
  display: grid;
  place-items: center;
  flex: 0 0 44px;
  height: 44px;
  font-size: 18px;
  border-radius: 6px;
}
button:hover {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
input {
  width: 100%;
  min-width: 0;
  height: 48px;
  color: var(--vp-c-text-1);
  font-size: 16px;
}
@media (max-width: 599px) {
  .filter {
    margin: 20px 0 28px;
  }
}
</style>
