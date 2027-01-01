import { useData } from 'vitepress'
import { computed } from 'vue'
import { PLAYGROUND_MESSAGES } from '../constants/playgroundMessages'
import type { PlaygroundMessageKey } from '../types/playground'

export function usePlaygroundI18n() {
  const { localeIndex } = useData()
  const messageLocale = computed(() =>
    localeIndex.value === 'zh' ? 'zh' : 'root',
  )

  /**
   * Look up a label or message formatter in the active documentation locale.
   * @param messageKey - Key shared by the English and Chinese messages.
   * @returns The localized value for the requested key.
   */
  function t<K extends PlaygroundMessageKey>(messageKey: K) {
    return PLAYGROUND_MESSAGES[messageLocale.value][messageKey]
  }

  const localePath = computed(() => (messageLocale.value === 'zh' ? '/zh' : ''))
  const packagesBasePath = computed(() => `${localePath.value}/packages/`)
  const apiBasePath = computed(() => `${localePath.value}/api/`)

  return {
    t,
    packagesBasePath,
    apiBasePath,
  }
}
