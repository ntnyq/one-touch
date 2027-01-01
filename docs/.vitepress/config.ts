import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitepress'
import type { DefaultTheme } from 'vitepress'
import { createWorkspaceAliases } from '../../scripts/packages.ts'
import { apiGroups } from './api.ts'
import { checkApiLinks } from './checkApiLinks.ts'
import { packageGroups } from './packages.ts'

/**
 * Production origin shared by canonical URLs and the sitemap.
 */
const SITE_ORIGIN = 'https://one-touch.ntnyq.dev'

/**
 * Keep both labels with the relative path until navigation selects a locale.
 */
function createNavigationItem({
  path,
  enText,
  zhText = enText,
}: {
  path: string
  enText: string
  zhText?: string
}) {
  return {
    text: {
      en: enText,
      zh: zhText,
    },
    link: path,
  }
}

/**
 * Shared navigation order for both documentation languages.
 */
const sections = [
  {
    directory: 'guide',
    text: {
      en: 'Guide',
      zh: '指南',
    },
    items: [
      createNavigationItem({
        path: 'quick-start',
        enText: 'Quick start',
        zhText: '快速开始',
      }),
      createNavigationItem({
        path: 'playground',
        enText: 'Playground',
        zhText: '交互示例',
      }),
      createNavigationItem({
        path: 'composition',
        enText: 'Composition',
        zhText: '手势组合',
      }),
      createNavigationItem({
        path: 'api',
        enText: 'API overview',
        zhText: 'API 总览',
      }),
    ],
  },
  {
    directory: 'packages',
    text: {
      en: 'Packages',
      zh: '包文档',
    },
    items: [
      createNavigationItem({
        path: '',
        enText: 'Package index',
        zhText: '包索引',
      }),
      createNavigationItem({
        path: 'one-touch',
        enText: 'one-touch',
      }),
    ],
  },
  {
    directory: 'develop',
    text: {
      en: 'Development',
      zh: '开发',
    },
    items: [
      createNavigationItem({
        path: 'monorepo',
        enText: 'Workspace',
        zhText: '工作区',
      }),
      createNavigationItem({
        path: 'compatibility',
        enText: 'Platform compatibility',
        zhText: '平台兼容矩阵',
      }),
      createNavigationItem({
        path: 'benchmarks',
        enText: 'Benchmarks',
        zhText: '性能基准',
      }),
      createNavigationItem({
        path: 'release',
        enText: 'Release checks',
        zhText: '发布检查',
      }),
      createNavigationItem({
        path: 'roadmap',
        enText: 'Roadmap',
        zhText: '开发规划',
      }),
      createNavigationItem({
        path: 'plugin-api',
        enText: 'Plugin API',
        zhText: '插件接口',
      }),
      createNavigationItem({
        path: 'plugin-template',
        enText: 'Third-party plugin template',
        zhText: '第三方插件模板',
      }),
      createNavigationItem({
        path: 'plugin-protocol',
        enText: 'Extension protocol',
        zhText: '扩展协议',
      }),
    ],
  },
]

function buildPackageSidebars(
  base: string,
  locale: 'en' | 'zh',
  links: DefaultTheme.SidebarItem[],
) {
  const categories = packageGroups.map(group => ({
    text: group[locale],
    items: group.names.map(name => ({
      text: name,
      link: base + name,
    })),
  }))

  return buildGroupedSidebars(base, links, categories)
}

function buildGroupedSidebars(
  base: string,
  links: DefaultTheme.SidebarItem[],
  categories: { text: string; items: { text: string; link: string }[] }[],
) {
  const sidebar: DefaultTheme.SidebarMulti = {}

  function createItems(activeCategory?: (typeof categories)[number]) {
    return [
      ...links,
      ...categories.map(group => ({
        ...group,
        collapsed: group !== activeCategory,
      })),
    ]
  }

  // VitePress preserves manual toggles until the active category changes.
  // Match detail pages before the directory fallback for standalone links.
  for (const category of categories) {
    const items = createItems(category)

    for (const item of category.items) {
      sidebar[`${item.link}.md`] = items
    }
  }

  sidebar[base] = createItems()

  return sidebar
}

/**
 * Build section links and directory-specific sidebars for one locale.
 * @param zh - Use the Simplified Chinese navigation.
 * @returns Navigation and sidebar links for one language.
 */
function buildLocaleNavigation(zh: boolean) {
  const locale = zh ? 'zh' : 'en'
  const prefix = zh ? '/zh/' : '/'
  const nav: DefaultTheme.NavItem[] = []
  const sidebar: DefaultTheme.SidebarMulti = {}

  for (const { directory, text: labels, items } of sections) {
    const text = labels[locale]
    const base = `${prefix}${directory}/`
    const first = items[0]

    if (!first) {
      continue
    }

    nav.push({
      text,
      link: base + first.link,
      activeMatch: `^${base}(?!playground)`,
    })
    const links = items.map(item => ({
      text: item.text[locale],
      link: base + item.link,
    }))

    if (directory !== 'packages') {
      sidebar[base] = [
        {
          text,
          items: links,
        },
      ]
      continue
    }

    Object.assign(sidebar, buildPackageSidebars(base, locale, links))
  }

  const apiBase = `${prefix}api/`

  nav.splice(1, 0, {
    text: 'API',
    link: apiBase,
    activeMatch: `^${apiBase}`,
  })
  Object.assign(sidebar, buildApiSidebars(apiBase, locale))

  nav.push({
    text: 'Playground',
    link: `${prefix}guide/playground`,
  })

  return {
    nav,
    sidebar,
  }
}

/**
 * Group reference pages under their translated topic labels.
 * @param apiBase - Locale-specific API directory.
 * @param locale - Navigation language.
 * @returns Sidebar configurations for the index and detail pages.
 */
function buildApiSidebars(apiBase: string, locale: 'en' | 'zh') {
  const index = {
    text: locale === 'zh' ? 'API 索引' : 'API index',
    link: apiBase,
  }
  const categories = apiGroups.map(group => ({
    text: group[locale],
    items: group.pages.map(page => ({
      text: page[locale],
      link: apiBase + page.path,
    })),
  }))

  return buildGroupedSidebars(apiBase, [index], categories)
}

export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      // The guide runs against workspace sources before package builds.
      alias: createWorkspaceAliases(
        fileURLToPath(new URL('../../', import.meta.url)),
        [
          'index',
          'accessibility',
          'angular',
          'animation',
          'constraints',
          'core',
          'devtools',
          'dom',
          'ink',
          'interactions',
          'manager',
          'math',
          'miniprogram',
          'react-native',
          'path',
          'physics',
          'plugin',
          'presets',
          'recognizers',
          'scroll',
          'spatial',
        ],
      ),
    },
  },
  title: 'OneTouch',
  description:
    'Type-safe, composable multi-touch gestures for the web and mini programs.',
  cleanUrls: true,
  buildEnd({ outDir }) {
    checkApiLinks(outDir, SITE_ORIGIN)
  },
  head: [
    [
      'link',
      {
        rel: 'icon',
        type: 'image/svg+xml',
        href: '/logo.svg',
      },
    ],
  ],
  sitemap: {
    hostname: SITE_ORIGIN,
  },
  transformHead({ pageData }) {
    if (pageData.isNotFound === true) {
      return []
    }

    const path = pageData.relativePath
      .replace(/(^|\/)index\.md$/, '$1')
      .replace(/\.md$/, '')

    return [
      [
        'link',
        {
          rel: 'canonical',
          href: `${SITE_ORIGIN}/${path}`,
        },
      ],
    ]
  },
  themeConfig: {
    logo: '/logo.svg',
    socialLinks: [
      {
        icon: 'github',
        link: 'https://github.com/ntnyq/one-touch',
      },
    ],
    search: {
      provider: 'local',
    },
  },
  locales: {
    root: {
      label: 'English',
      lang: 'en',
      themeConfig: buildLocaleNavigation(false),
    },
    zh: {
      label: '简体中文',
      lang: 'zh-CN',
      link: '/zh/',
      description: '适用于 Web 和小程序的类型安全、可组合的多点触控手势库。',
      themeConfig: {
        ...buildLocaleNavigation(true),
        docFooter: {
          prev: '上一页',
          next: '下一页',
        },
        outline: {
          label: '本页内容',
        },
        sidebarMenuLabel: '菜单',
        returnToTopLabel: '返回顶部',
        langMenuLabel: '切换语言',
      },
    },
  },
})
