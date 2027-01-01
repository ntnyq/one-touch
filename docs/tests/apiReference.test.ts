import assert from 'node:assert/strict'
import { existsSync, globSync, readFileSync } from 'node:fs'
import { parseSync } from 'rolldown/utils'
import { expect, it } from 'vitest'
import { api } from '../../packages/one-touch/tests/release/shared/api.ts'
import { compileVueExample } from '../../packages/one-touch/tests/release/shared/readmes.ts'
import { apiGroups } from '../.vitepress/api.ts'
import { readApiEntries } from '../.vitepress/apiEntries.ts'

const topics = apiGroups.flatMap(group => group.pages)

function readTopic(locale: 'en' | 'zh', path: string) {
  const prefix = locale === 'en' ? 'docs' : 'docs/zh'

  return readApiEntries(
    readFileSync(`${prefix}/api/${path}.md`, 'utf8'),
    locale,
  )
}

it.each(['docs/api', 'docs/zh/api'])('lists every topic in %s once', cwd => {
  expect(
    globSync('*.md', {
      cwd,
    }).toSorted(),
  ).toStrictEqual(
    ['index.md', ...topics.map(({ path }) => `${path}.md`)].toSorted(),
  )
})

it.each(topics)(
  'keeps outlines, signatures, source links and example imports aligned for $path',
  ({ path }) => {
    const english = readTopic('en', path)
    const chinese = readTopic('zh', path)

    expect(english.length).toBeGreaterThan(0)
    expect(new Set(english.map(entry => entry.anchor)).size).toBe(
      english.length,
    )
    const contract = ({
      name,
      anchor,
      imports,
      signature,
      file,
    }: (typeof english)[number]) => ({
      name,
      anchor,
      imports,
      signature,
      file,
    })

    expect(chinese.map(contract)).toStrictEqual(english.map(contract))

    for (const entry of [...english, ...chinese]) {
      checkExample(path, entry)
    }
  },
)

it('documents each published name exactly once per import path', () => {
  const entries = topics.flatMap(({ path }) => readTopic('en', path))
  const documented = entries.flatMap(entry =>
    entry.imports.map(source => `${source}#${entry.name.replace(/\(\)$/, '')}`),
  )
  const published = Object.entries(api).flatMap(([source, { types, values }]) =>
    [...types, ...values].map(name => `${source}#${name}`),
  )

  expect(documented.toSorted()).toStrictEqual(published.toSorted())
})

function checkExample(
  path: string,
  entry: ReturnType<typeof readTopic>[number],
) {
  const name = entry.name.replace(/\(\)$/, '')
  const id = `${path}#${entry.anchor}`

  assert.ok(existsSync(entry.file), entry.file)
  assert.match(entry.signature, new RegExp(`\\b${name}\\b`), id)

  const { language, code } = entry.example
  const script = language === 'vue' ? compileVueExample(code, id, true) : code
  const result = parseSync('example.ts', script)

  assert.deepEqual(result.errors, [], id)
  assert.ok(
    result.module.staticImports.some(
      ({ moduleRequest, entries }) =>
        entry.imports.includes(moduleRequest.value)
        && entries.some(
          ({ importName, isType }) =>
            importName.name === name
            && isType === api[moduleRequest.value]?.types.includes(name),
        ),
    ),
    id,
  )
}

// Bookmarks published before the separate API index was introduced.
it.each([
  {
    file: 'docs/guide/api.md',
    anchors: [
      'api-reference',
      'entry-points',
      'choosing-a-session',
      'input-and-sessions',
      'gesture-options',
      'pair-gestures-and-transforms',
      'geometry',
      'pan-intent-and-velocity',
      'interaction-controls',
      'input-validation-and-recovery',
      'session-termination',
      'wheel-and-mouse-input',
      'choosing-a-factory',
      'swipe-filters-and-optional-gestures',
      'browser-input-policy',
      'pan-tap-and-swipe-options',
      'input-filtering-and-boundary-cancellation',
      'zoom-rotation-and-snapping',
      'hold-zoom-and-multi-finger-transforms',
      'single-contact-strokes',
      'plugin-input',
      'plugin-cleanup',
      'plugin-dependencies-and-subscriptions',
      'plugin-registration-order',
      'plugin-events-and-extensions-in-framework-bindings',
      'plugin-diagnostics',
    ],
  },
  {
    file: 'docs/zh/guide/api.md',
    anchors: [
      'api-参考',
      '公开入口',
      '创建会话',
      '输入与会话',
      '手势配置',
      '双指手势与复合变换',
      '几何计算',
      '拖动意图与速度',
      '交互控制',
      '输入校验与恢复',
      '会话终止',
      '滚轮与鼠标输入',
      '工厂函数选择',
      '滑动与进阶手势',
      '浏览器输入策略',
      '拖动、点击与滑动参数',
      '输入过滤与移出取消',
      '缩放、旋转与吸附',
      '长按缩放与多指变换',
      '单指轨迹识别',
      '插件输入',
      '插件清理',
      '插件依赖与事件订阅',
      '插件注册顺序',
      '框架绑定中的插件事件和扩展',
      '插件调试记录',
    ],
  },
])('preserves published section links in $file', ({ file, anchors }) => {
  const source = readFileSync(file, 'utf8')
  const ids = Array.from(
    source.matchAll(/^#+ .*? \{#([^}]+)\}$/gm),
    match => match[1],
  )

  expect(ids).toStrictEqual(expect.arrayContaining(anchors))
  expect(new Set(ids).size).toBe(ids.length)
})
