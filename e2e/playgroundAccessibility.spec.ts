import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import { openPlayground, selectPlaygroundScene } from './helpers.ts'

test.use({
  reducedMotion: 'reduce',
})

async function auditPlayground(page: Page, state: string) {
  const { violations } = await new AxeBuilder({
    page,
  })
    .include('.touch-lab')
    .analyze()

  expect(
    violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map(({ target, failureSummary }) => ({
        target,
        failureSummary,
      })),
    })),
    state,
  ).toEqual([])
}

for (const locale of [
  {
    path: '',
    colorScheme: 'light' as const,
    title: 'Playground',
    drawer: 'Drawer',
    swipe: 'Swipe to delete',
    carousel: 'Carousel',
    plot: 'Contact paths',
    contacts: 'Active contacts: 1',
  },
  {
    path: '/zh',
    colorScheme: 'dark' as const,
    title: '交互示例',
    drawer: '抽屉',
    swipe: '滑动删除',
    carousel: '轮播',
    plot: '触点轨迹',
    contacts: '当前触点数 1',
  },
]) {
  test(`audits ${locale.title} with expanded controls and validation errors`, async ({
    page,
  }) => {
    test.slow()
    await page.emulateMedia({
      colorScheme: locale.colorScheme,
      reducedMotion: 'reduce',
    })
    await page.goto(`${locale.path}/guide/playground.html`)
    const lab = page.getByRole('main', {
      name: locale.title,
    })

    await expect(lab.locator('.preview')).toHaveCSS('touch-action', 'none')
    await auditPlayground(page, 'preview')

    await selectPlaygroundScene(page, locale.carousel)
    await lab.locator('.carousel').press('End')
    await expect(lab.locator('.carousel').getByRole('img')).toHaveCount(1)
    await auditPlayground(page, 'last slide')

    await selectPlaygroundScene(page, locale.drawer)
    await lab.locator('[aria-controls=drawer-details]').press('Enter')
    await expect(lab.locator('#drawer-details')).toHaveAttribute(
      'aria-hidden',
      'false',
    )
    await auditPlayground(page, 'expanded drawer')

    await selectPlaygroundScene(page, locale.swipe)
    await lab.getByRole('listitem').first().getByRole('button').press('Enter')
    await auditPlayground(page, 'delete action')
    const zh = !!locale.path

    for (const scene of zh
      ? [
          '运动对比',
          '压感画板',
          '拖拽看板',
          '图片裁剪',
          '手势组合',
          '轨迹识别',
          '星图圈选',
          '双指地图',
          '嵌套手势',
          '海报排版',
          '插件系统',
          '高级手势',
          '动画时间线',
          '路径约束',
          '虚拟摇杆',
          '列表排序',
          '站点滚轮',
          '时段筛选',
          '跨端输入',
          '同步渲染',
          '分栏布局',
          '旋钮与仪表盘',
          '路径处理实验室',
          '物理碰撞与跟随',
          '手势意图与速度分析器',
          '坐标转换实验室',
          '手势配置对比器',
          '插件依赖与生命周期',
          '触控笔与压感实验室',
          '无限画布与边缘自动滚动',
          '空间查询与动态吸附',
          '无障碍网格编辑器',
          '单手缩放浏览器',
          '多指快捷操作面板',
          '触点切换与连续变换',
          '浏览器输入策略实验室',
          '边缘导航',
          '手势测试工作台',
          '自由变换编辑器',
          '智能投放区域',
          '性能分析',
        ]
      : [
          'Motion',
          'Ink',
          'Board',
          'Crop',
          'Rules',
          'Paths',
          'Star chart',
          'Map',
          'Nested',
          'Poster',
          'Plugins',
          'Gesture lab',
          'Timeline',
          'Constraints',
          'Joystick',
          'Sort list',
          'Station wheel',
          'Time range',
          'Adapters',
          'Renderers',
          'Split panes',
          'Rotary controls',
          'Path processing',
          'Physics sandbox',
          'Pan intent and velocity',
          'Coordinate mapping',
          'Gesture configuration comparison',
          'Plugin dependencies and lifecycle',
          'Stylus and pressure',
          'Infinite canvas',
          'Spatial queries and snapping',
          'Accessible grid editor',
          'One-handed zoom',
          'Multi-finger shortcuts',
          'Continuous transforms',
          'Browser input policies',
          'Edge navigation',
          'Gesture test bench',
          'Free transform',
          'Smart dropzones',
          'Profiler',
        ]) {
      await selectPlaygroundScene(page, scene)
      await auditPlayground(page, scene)
    }

    await selectPlaygroundScene(page, zh ? '实时手势' : 'Live gestures')
    await auditPlayground(page, 'live')
    await selectPlaygroundScene(page, zh ? '录制回放' : 'Recording replay')
    await auditPlayground(page, 'record')
    await lab
      .getByRole('button', {
        name: zh ? '试用拖动示例' : 'Try a sample drag',
      })
      .click()
    await expect(
      lab.getByRole('img', {
        name: locale.plot,
      }),
    ).toHaveAccessibleDescription(`${locale.contacts} · #1 X 12 px, Y 3.64 px`)
    await auditPlayground(page, 'comparison')

    for (const summary of await lab
      .locator('.lab-panel details + details summary')
      .all()) {
      await summary.click()
    }

    await lab.getByText(zh ? '导入 JSON' : 'Import JSON').click()
    const input = lab.getByRole('textbox')

    await input.fill('{')
    await input.press('Enter')
    await expect(lab.getByRole('alert')).toBeVisible()
    await auditPlayground(page, 'policy controls and invalid recording')
  })
}

test('exposes the active scene, zoom, slide, drawer and saved items', async ({
  page,
}) => {
  await openPlayground(page)
  const lab = page.locator('.touch-lab')
  const toolbar = lab.getByRole('toolbar')
  const preview = lab.getByRole('group', {
    name: 'Image preview',
  })

  await page.setViewportSize({
    width: 1280,
    height: 820,
  })
  await expect(toolbar).toHaveAccessibleName('Examples')
  await expect(
    toolbar.getByRole('button', {
      name: 'Image preview',
      pressed: true,
    }),
  ).toBeVisible()
  await page.setViewportSize({
    width: 390,
    height: 760,
  })
  await lab
    .getByRole('button', {
      name: 'All scenes',
      exact: true,
    })
    .click()
  const directory = lab.getByRole('dialog')

  await expect(directory.getByRole('region')).toHaveCount(8)
  await expect(directory.locator('section button')).toHaveCount(47)
  await expect(directory.locator('[aria-current=true]')).toHaveText(
    'Image preview',
  )
  await auditPlayground(page, 'scene directory')
  await page.keyboard.press('Escape')
  await expect(directory).toBeHidden()
  await expect(preview).toHaveAccessibleDescription(/arrows to pan/)
  await preview.press('=')
  await preview.press('ArrowRight')
  await expect(
    lab.getByRole('status', {
      name: 'Zoom and position',
    }),
  ).toHaveText('Alpine lake · 150% · X 32 px · Y 0 px')
  await expect(preview).toHaveAccessibleDescription(
    /^Alpine lake · 150% · X 32 px · Y 0 px Focus the image/,
  )
  await lab
    .getByRole('button', {
      name: 'Reset',
      exact: true,
    })
    .press('Enter')
  await expect(
    lab.getByRole('status', {
      name: 'Reset',
    }),
  ).toHaveText('Image preview reset')
  await selectPlaygroundScene(page, 'Carousel')
  const carousel = lab.getByRole('group', {
    name: 'Carousel',
  })

  await expect(carousel).toHaveAccessibleDescription(
    /^Alpine lake · 1 \/ 3 Use/,
  )
  await carousel.press('ArrowRight')
  await expect(carousel).toHaveAccessibleDescription(
    /^Sunset beacon · 2 \/ 3 Use/,
  )
  await expect(carousel).toMatchAriaSnapshot(`
    - group "Carousel":
      - img "Sunset beacon"
  `)
  await expect(
    lab.getByRole('status', {
      name: 'Current slide',
    }),
  ).toContainText('Sunset beacon · 2 / 3')
  await selectPlaygroundScene(page, 'Drawer')
  const details = lab.getByRole('region', {
    name: 'Image details',
  })

  await expect(details).toHaveCount(0)
  await lab
    .getByRole('button', {
      name: 'Open',
      expanded: false,
    })
    .press('Enter')
  await expect(details).toContainText('Aurora')
  await lab
    .getByRole('button', {
      name: 'Close',
      expanded: true,
    })
    .press('Escape')
  await expect(details).toHaveCount(0)
  await selectPlaygroundScene(page, 'Swipe to delete')
  const saved = lab.getByRole('list', {
    name: 'Saved',
  })
  const remove = saved.getByRole('button', {
    name: 'Delete Alpine lake',
  })

  await expect(remove).toHaveCount(0)
  await saved
    .getByRole('button', {
      name: 'Actions for Alpine lake',
    })
    .press('Enter')
  await remove.press('Enter')
  await expect(saved.getByRole('listitem')).toHaveCount(2)
  await expect(
    lab.getByRole('status', {
      name: 'Saved image changes',
    }),
  ).toHaveText('Deleted Alpine lake · Saved 2')
})

test('describes frame data, thresholds and import recovery', async ({
  page,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Recording replay')
  await page.getByText('Try a sample drag').click()
  await page.getByText('View full data').click()
  const panel = page.getByRole('region', {
    name: 'Trace inspector',
  })
  const frame = panel.getByRole('slider', {
    name: 'Frame',
  })
  const input = panel.getByRole('textbox', {
    name: 'Recording JSON',
  })
  const plot = panel.getByRole('img', {
    name: 'Contact paths',
  })

  await expect(
    panel.getByRole('article', {
      name: /^Reference/,
    }),
  ).toHaveCount(1)
  await expect(
    panel.getByRole('article', {
      name: /^Current/,
    }),
  ).toHaveCount(1)
  await frame.press('End')
  await expect(frame).toHaveAccessibleDescription(/Lifted #1 X 65 px/)
  await expect(
    panel.getByRole('status', {
      name: 'Frame',
    }),
  ).toHaveAttribute('aria-live', 'off')
  await expect(frame).toHaveAttribute('aria-valuetext', '6 / 6 · 200 ms · end')
  await expect(plot).toHaveAccessibleDescription(
    'Active contacts: 0 · Lifted #1 X 65 px, Y -3.84 px',
  )
  const pan = panel.getByRole('slider', {
    name: 'pan.threshold',
    exact: true,
  })

  await pan.press('ArrowRight')
  await expect(
    panel.getByRole('status', {
      name: 'Frame',
    }),
  ).toHaveAttribute('aria-live', 'polite')
  await expect(pan).toHaveAttribute('aria-valuetext', '21 px')
  await page.getByText('Import JSON').click()
  await input.fill('{')
  await input.press('Enter')
  await expect(input).toHaveAccessibleDescription(/Check the recording format/)
  await input.fill('')
  await input.press('Enter')
  await page.getByText('Import JSON').click()
  await expect(input).toHaveAccessibleDescription(/^Paste a recording/)
  await expect(
    panel.getByRole('status', {
      name: 'Recording import',
    }),
  ).toHaveText('Recording loaded. Frames: 6.')
  await expect(plot).toHaveAccessibleDescription(
    'Active contacts: 1 · #1 X 0 px, Y 0 px',
  )
})

test('distinguishes active and lifted contacts in recording coordinates', async ({
  page,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Recording replay')
  await page.getByText('Import JSON').click()
  const input = page.getByRole('textbox', {
    name: 'Recording JSON',
  })
  const left = {
    id: 5,
    x: -12.5,
    y: 30,
  }
  const right = {
    id: 8,
    x: 67,
    y: 20,
  }

  await input.fill(
    JSON.stringify({
      version: 1,
      frames: [
        {
          type: 'start',
          timeStamp: 0,
          points: [left, right],
          changedPoints: [left, right],
        },
        {
          type: 'end',
          timeStamp: 20,
          points: [left],
          changedPoints: [right],
        },
        {
          type: 'end',
          timeStamp: 40,
          points: [],
          changedPoints: [left],
        },
      ],
    }),
  )
  await input.press('Enter')
  const frame = page.getByRole('slider', {
    name: 'Frame',
  })

  await expect(frame).toHaveAccessibleDescription(
    'Active contacts: 2 · #5 X -12.5 px, Y 30 px · #8 X 67 px, Y 20 px',
  )
  await frame.press('ArrowRight')
  await expect(frame).toHaveAccessibleDescription(
    'Active contacts: 1 · #5 X -12.5 px, Y 30 px · Lifted #8 X 67 px, Y 20 px',
  )
})

test('keeps Chinese VoiceOver focus descriptions concise after deletion and replay', async ({
  page,
}) => {
  await page.goto('/zh/guide/playground.html')
  const lab = page.locator('.touch-lab')

  await expect(lab.locator('.preview')).toHaveCSS('touch-action', 'none')
  await selectPlaygroundScene(page, '滑动删除')
  const saved = lab.getByRole('list', {
    name: '收藏',
  })

  await expect(saved).toHaveAccessibleDescription('')
  await expect(
    lab.getByRole('button', {
      name: '全部场景',
    }),
  ).toHaveAccessibleDescription('展开操作后按 Tab 聚焦删除按钮，按 Esc 收起。')
  await saved
    .getByRole('button', {
      name: '操作 雪山湖畔',
    })
    .press('Enter')
  await saved
    .getByRole('button', {
      name: '删除 雪山湖畔',
    })
    .press('Enter')
  const next = saved.getByRole('button', {
    name: '操作 落日灯塔',
  })

  await expect(next).toBeFocused()
  await expect(next).toHaveAccessibleDescription('')
  await selectPlaygroundScene(page, '实时手势')
  const live = lab.getByRole('region', {
    name: '实时手势',
  })

  await expect(
    live.getByRole('group', {
      name: '模拟触点',
    }),
  ).toHaveAccessibleDescription(/按住空格键/)
  await selectPlaygroundScene(page, '录制回放')
  await lab.getByText('导入 JSON').click()
  const input = lab.getByRole('textbox', {
    name: '录制 JSON',
  })

  await expect(input).not.toHaveAttribute('placeholder')
  await lab
    .getByText('录制 JSON', {
      exact: true,
    })
    .click()
  await expect(input).toBeFocused()
  await input.press('Enter')
  const forward = lab.getByRole('button', {
    name: '下一帧',
  })

  await expect(forward).toHaveAccessibleDescription(
    '当前帧 1 / 6 · 0 ms · start',
  )
  const firstDescription = await forward.getAttribute('aria-describedby')

  await forward.press('Enter')
  await expect(forward).not.toHaveAttribute(
    'aria-describedby',
    firstDescription ?? '',
  )
  await expect(forward).toHaveAccessibleDescription(
    '当前帧 2 / 6 · 40 ms · move',
  )
  const slider = lab.getByRole('slider', {
    name: '帧',
    exact: true,
  })

  await slider.press('ArrowRight')
  await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute(
    'aria-valuetext',
    '4 / 6 · 120 ms · move',
  )
  await expect(forward).toHaveAccessibleDescription(
    '当前帧 4 / 6 · 120 ms · move',
  )
  await expect(
    lab.getByRole('button', {
      name: '上一帧',
    }),
  ).toHaveAccessibleDescription('当前帧 4 / 6 · 120 ms · move')
})
