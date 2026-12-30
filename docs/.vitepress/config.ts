import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'
import type { DefaultTheme } from 'vitepress'

/**
 * Production origin shared by canonical URLs and the sitemap.
 */
const SITE_ORIGIN = 'https://one-touch.ntnyq.dev'

function sections(zh: boolean) {
  const page = (path: string, enText: string, zhText = enText) => ({
    text: zh ? zhText : enText,
    link: path,
  })

  return [
    {
      directory: 'guide',
      text: zh ? '指南' : 'Guide',
      items: [
        page('quick-start', 'Quick start', '快速开始'),
        page('playground', 'Playground', '交互示例'),
        page('composition', 'Composition', '手势组合'),
        page('api', 'API'),
      ],
    },
    {
      directory: 'packages',
      text: zh ? '包文档' : 'Packages',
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
      ].map(name => page(name, name)),
    },
    {
      directory: 'develop',
      text: zh ? '开发' : 'Development',
      items: [
        page('monorepo', 'Workspace', '工作区'),
        page('compatibility', 'Platform compatibility', '平台兼容矩阵'),
        page('benchmarks', 'Benchmarks', '性能基准'),
        page('release', 'Release checks', '发布检查'),
        page('roadmap', 'Roadmap', '开发规划'),
        page('plugin-api', 'Plugin API', '插件接口'),
        page('plugin-protocol', 'Extension protocol', '扩展协议'),
      ],
    },
  ]
}

/**
 * Build section links and directory-specific sidebars for one locale.
 * @param zh - Use the Simplified Chinese navigation.
 * @returns Navigation and sidebar links for one language.
 */
function navigation(zh: boolean) {
  const prefix = zh ? '/zh/' : '/'
  const nav: DefaultTheme.NavItem[] = []
  const sidebar: DefaultTheme.SidebarMulti = {}

  for (const { directory, text, items } of sections(zh)) {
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
          text: item.text,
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
