import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { defineLoader } from 'vitepress'
import { readJsonRecord } from '../../scripts/json.ts'
import {
  getPublishedPackageName,
  packagePaths,
} from '../../scripts/packages.ts'
import { packageGroups } from './packages.ts'

/**
 * Chinese equivalents of the descriptions in package manifests.
 */
const descriptions: Record<string, string> = {
  'one-touch': '适用于 Web 和小程序的类型安全、可组合的多点触控手势库',
  accessibility: '键盘手势、焦点管理和无障碍反馈',
  animation: '动画帧调度与运动轨迹播放',
  constraints: '位置、尺寸、路径和吸附约束',
  core: '触控输入标准化、触点跟踪与会话管理',
  ink: '生成和回放压感笔迹',
  interactions: '调整尺寸、边缘滚动与拖放目标',
  manager: '手势插件注册、手势组合与事件分发',
  math: '点的几何运算与仿射变换',
  path: '折线计算、简化、平滑与等距采样',
  physics: '边界限制、吸附、惯性与弹簧运动',
  plugin: '手势插件定义与类型',
  presets: '图片预览、轮播、画布、抽屉、排序、分栏、看板与裁剪预设',
  recognizers: '内置单点和多点触控手势识别器',
  scroll: '嵌套滚动与动量传递',
  spatial: '矩形空间索引、点查询、区域查询与最近邻查询',
  angular: 'Angular 手势绑定',
  bindings: '各框架共用的手势绑定',
  react: 'React 手势 Hooks',
  'react-native': 'React Native 触控事件处理与手势 Hook',
  'react-native-reanimated':
    '使用 Gesture Handler 和 Reanimated 在 UI 线程处理平移、缩放和旋转',
  solid: 'SolidJS 手势原语',
  svelte: 'Svelte 手势动作',
  vue: 'Vue 手势组合式函数',
  dom: 'Web 指针和触控事件绑定',
  miniprogram: '小程序触控事件处理',
  wechat: '微信小程序原生手势组件与 WXS 变换',
  create: '创建 OneTouch 插件项目',
  devtools: '录制、回放和检查触控手势',
  'test-utils': '模拟手势、DOM 和小程序输入的测试工具',
}

/**
 * Pair each published name with both descriptions for bilingual search.
 * @param name - Workspace directory name used by the documentation route.
 * @returns Package metadata without server-side paths.
 */
function readPackage(name: string) {
  const directory = packagePaths.get(name)

  assert.ok(directory !== undefined, `Unknown package: ${name}`)

  const manifest = new URL(`../../${directory}/package.json`, import.meta.url)
  const { description } = readJsonRecord(fileURLToPath(manifest))

  assert.ok(typeof description === 'string')

  return {
    name,
    published: getPublishedPackageName(name),
    en: description,
    zh: descriptions[name] ?? description,
  }
}

/**
 * Keep the aggregate package separate from the workspace categories.
 * @returns Index groups in sidebar order.
 */
function loadPackages() {
  return [
    {
      en: '',
      zh: '',
      packages: [readPackage('one-touch')],
    },
    ...packageGroups.map(group => ({
      en: group.en,
      zh: group.zh,
      packages: group.names.map(readPackage),
    })),
  ]
}

/**
 * VitePress serializes the index for the client.
 */
declare const data: ReturnType<typeof loadPackages>
export { data }

export default defineLoader({
  watch: [
    '../../packages/*/*/package.json',
    '../../packages/one-touch/package.json',
  ],
  load: loadPackages,
})
