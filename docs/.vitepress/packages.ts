/// <reference lib="es2023.array" />

import { basename, dirname } from 'node:path'
import { packagePaths } from '../../scripts/packages.ts'

/**
 * Keep both sidebar and index in workspace order with names sorted per group.
 */
export const packageGroups = [
  {
    directory: 'engine',
    en: 'Engines',
    zh: '引擎',
  },
  {
    directory: 'integrations',
    en: 'Integrations',
    zh: '框架集成',
  },
  {
    directory: 'platforms',
    en: 'Platforms',
    zh: '平台适配',
  },
  {
    directory: 'tooling',
    en: 'Tooling',
    zh: '开发工具',
  },
].map(group => ({
  en: group.en,
  zh: group.zh,
  names: Array.from(packagePaths)
    .filter(([, path]) => basename(dirname(path)) === group.directory)
    .map(([name]) => name)
    .toSorted(),
}))
