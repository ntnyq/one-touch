import { fileURLToPath } from 'node:url'
import UnoCSS from 'unocss/vite'
import { defineConfig } from 'vitepress'
import type { DefaultTheme } from 'vitepress'

/**
 * Production origin shared by canonical URLs and the sitemap.
 */
const SITE_ORIGIN = 'https://one-touch.ntnyq.dev'

/**
 * Keep both labels with the relative path until navigation selects a locale.
 */
function createPage({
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
      createPage({
        path: 'quick-start',
        enText: 'Quick start',
        zhText: '快速开始',
      }),
      createPage({
        path: 'playground',
        enText: 'Playground',
        zhText: '交互示例',
      }),
      createPage({
        path: 'composition',
        enText: 'Composition',
        zhText: '手势组合',
      }),
      createPage({
        path: 'api',
        enText: 'API',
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
      'one-touch',
      'core',
      'manager',
      'plugin',
      'recognizers',
      'math',
      'physics',
      'dom',
      'miniprogram',
      'vue',
      'react',
      'bindings',
      'devtools',
      'test-utils',
    ].map(name =>
      createPage({
        path: name,
        enText: name,
      }),
    ),
  },
  {
    directory: 'develop',
    text: {
      en: 'Development',
      zh: '开发',
    },
    items: [
      createPage({
        path: 'monorepo',
        enText: 'Workspace',
        zhText: '工作区',
      }),
      createPage({
        path: 'compatibility',
        enText: 'Platform compatibility',
        zhText: '平台兼容矩阵',
      }),
      createPage({
        path: 'benchmarks',
        enText: 'Benchmarks',
        zhText: '性能基准',
      }),
      createPage({
        path: 'release',
        enText: 'Release checks',
        zhText: '发布检查',
      }),
      createPage({
        path: 'roadmap',
        enText: 'Roadmap',
        zhText: '开发规划',
      }),
      createPage({
        path: 'plugin-api',
        enText: 'Plugin API',
        zhText: '插件接口',
      }),
      createPage({
        path: 'plugin-protocol',
        enText: 'Extension protocol',
        zhText: '扩展协议',
      }),
    ],
  },
]

/**
 * Build section links and directory-specific sidebars for one locale.
 * @param zh - Use the Simplified Chinese navigation.
 * @returns Navigation and sidebar links for one language.
 */
function navigation(zh: boolean) {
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
    sidebar[base] = [
      {
        text,
        items: items.map(item => ({
          text: item.text[locale],
          link: base + item.link,
        })),
      },
    ]
  }

  nav.splice(1, 0, {
    text: 'Playground',
    link: `${prefix}guide/playground`,
  })

  return {
    nav,
    sidebar,
  }
}

export default defineConfig({
  vite: {
    plugins: [UnoCSS()],
    resolve: {
      // The guide runs against workspace sources before package builds.
      alias: ['index', 'dom', 'physics', 'devtools'].map(entry => ({
        find:
          entry === 'index'
            ? /^one-touch$/
            : new RegExp(`^one-touch/${entry}$`),
        replacement: fileURLToPath(
          new URL(`../../packages/one-touch/src/${entry}.ts`, import.meta.url),
        ),
      })),
    },
  },
  title: 'OneTouch',
  description:
    'Type-safe, composable multi-touch gestures for the web and mini programs.',
  cleanUrls: true,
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
      themeConfig: navigation(false),
    },
    zh: {
      label: '简体中文',
      lang: 'zh-CN',
      link: '/zh/',
      description: '适用于 Web 和小程序的类型安全、可组合的多点触控手势库。',
      themeConfig: {
        ...navigation(true),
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
