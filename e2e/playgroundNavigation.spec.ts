import { expect, test } from './fixtures.ts'
import { openPlayground, selectPlaygroundScene } from './helpers.ts'

test('shows the linked category and switches across groups in keyboard order', async ({
  page,
}) => {
  await page.setViewportSize({
    width: 1280,
    height: 820,
  })
  await page.goto('/zh/guide/playground.html?scene=poster')
  const nav = page.locator('.scene-nav')
  const categories = nav.getByRole('group')
  const current = categories.getByRole('button', {
    pressed: true,
  })
  const toolbar = nav.getByRole('toolbar')

  await expect(current).toHaveAccessibleName('拖拽与编辑')
  await expect(categories.getByRole('button')).toHaveCount(8)
  await expect(toolbar.getByRole('button')).toHaveCount(6)
  expect(
    await nav.evaluate(element => element.scrollWidth - element.clientWidth),
  ).toBeLessThanOrEqual(1)
  await expect(
    toolbar.getByRole('button', {
      pressed: true,
    }),
  ).toHaveAccessibleName('海报排版')
  await current.press('Home')
  await expect(current).toHaveAccessibleName('基础交互')
  await expect(current).toBeFocused()
  await expect(toolbar.getByRole('button')).toHaveCount(5)
  await expect(page).toHaveURL(/scene=preview/)
  await categories
    .getByRole('button', {
      name: '拖拽与编辑',
    })
    .click()
  await expect(page).toHaveURL(/scene=poster/)
  await categories
    .getByRole('button', {
      name: '基础交互',
    })
    .click()
  await selectPlaygroundScene(page, '分栏布局')
  await page.keyboard.press('ArrowRight')
  await expect(current).toHaveAccessibleName('手势识别')
  await expect(
    toolbar.getByRole('button', {
      pressed: true,
    }),
  ).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(page).toHaveURL(/scene=split/)
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowLeft')
  await expect(page).toHaveURL(/scene=replay/)
  await expect(current).toHaveAccessibleName('开发与调试')
})

test('keeps the mobile switcher compact and dismisses the directory without resetting the scene', async ({
  page,
}) => {
  await page.setViewportSize({
    width: 320,
    height: 640,
  })
  await openPlayground(page)
  const nav = page.locator('.scene-nav')
  const open = nav.getByRole('button', {
    name: 'All scenes',
  })
  const dialog = page.getByRole('dialog')

  await expect(open).toBeVisible()
  await expect(nav.locator('[role=toolbar]')).toBeHidden()
  expect(await nav.evaluate(el => el.clientHeight)).toBeLessThanOrEqual(62)
  await page
    .getByRole('button', {
      name: 'Previous scene',
    })
    .click()
  await expect(page).toHaveURL(/scene=replay/)
  await page
    .getByRole('button', {
      name: 'Next scene',
    })
    .click()
  await expect(page).toHaveURL(/scene=preview/)
  const categories = nav.getByRole('combobox', {
    name: 'Categories',
  })
  const scenes = nav.getByRole('combobox', {
    name: 'Examples',
  })

  await categories.click()
  await expect(page.getByRole('option')).toHaveCount(8)
  await page
    .getByRole('option', {
      name: 'Drag & edit',
    })
    .click()
  await scenes.click()
  await expect(page.getByRole('option')).toHaveCount(6)
  await page
    .getByRole('option', {
      name: 'Poster',
    })
    .click()
  await expect(page).toHaveURL(/scene=poster/)
  await expect(scenes).toHaveText('Poster')
  await open.click()
  await dialog
    .getByRole('button', {
      name: 'Map',
      exact: true,
    })
    .click()
  await expect(page.locator('.map-surface')).toBeVisible()
  await page
    .getByRole('button', {
      name: 'Zoom in',
      exact: true,
    })
    .click()
  await open.click()
  await expect(
    dialog.getByRole('button', {
      name: 'Map',
      exact: true,
    }),
  ).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.locator('.stage strong').first()).toHaveText('125%')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  )
})

test('keeps ink settings across layouts and restores defaults on reset', async ({
  page,
}) => {
  await page.goto('/guide/playground.html?scene=ink')
  const lab = page.locator('.touch-lab')
  const settings = lab.getByRole('button', {
    name: 'Scene settings',
  })
  const width = lab.getByRole('slider', {
    name: 'Max width',
  })

  await expect(settings).toBeVisible()
  await expect(width).toBeHidden()
  await settings.click()
  await width.press('End')
  await expect(width).toHaveAttribute('aria-valuenow', '60')
  await page.keyboard.press('Escape')
  await expect(settings).toBeFocused()
  await lab
    .getByRole('button', {
      name: 'All scenes',
    })
    .click()
  await expect(lab.getByRole('dialog')).toBeVisible()
  await page.setViewportSize({
    width: 1280,
    height: 820,
  })
  const ink = lab.getByRole('toolbar').getByRole('button', {
    name: 'Ink',
    pressed: true,
  })

  await expect(ink).toBeVisible()
  await expect(lab.getByRole('dialog')).toBeHidden()
  await settings.click()
  await expect(width).toHaveAttribute('aria-valuenow', '60')
  await page.keyboard.press('Escape')
  await lab
    .getByRole('button', {
      name: 'Reset',
      exact: true,
    })
    .click()
  await settings.click()
  await expect(width).toHaveAttribute('aria-valuenow', '24')
  await page.keyboard.press('Escape')
  await lab
    .getByRole('button', {
      name: 'API reference',
    })
    .click()
  await expect(
    lab.getByRole('link', {
      name: 'createStroke()',
    }),
  ).toHaveAttribute('href', '/api/ink#create-stroke')
})
