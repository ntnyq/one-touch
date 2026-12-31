import { useData } from 'vitepress'
import { computed } from 'vue'
import { PLAYGROUND_MESSAGES } from '../constants/playgroundMessages'
import type { PlaygroundMessageKey } from '../types/playground'

export function usePlaygroundI18n() {
  const { localeIndex } = useData()
  const messageLocale = computed(() =>
    localeIndex.value === 'zh' ? 'zh' : 'root',
  )

  function t<K extends PlaygroundMessageKey>(messageKey: K) {
    return PLAYGROUND_MESSAGES[messageLocale.value][messageKey]
  }

  const packagesBasePath = computed(() =>
    messageLocale.value === 'zh' ? '/zh/packages/' : '/packages/',
  )

  return {
    t,
    packagesBasePath,
  }
}
