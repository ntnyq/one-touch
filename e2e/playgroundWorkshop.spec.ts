import { expect, test } from './fixtures.ts'
import { openPlayground, selectPlaygroundScene } from './helpers.ts'

test('splits a drag between list and sheet and restores both offsets on cancel', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Nested')
  const surface = page.locator('.nested-surface')
  const offsets = page.locator('.stage [role=status] strong')

  await page
    .getByRole('button', {
      name: 'Pull down',
    })
    .click()
  await expect(offsets).toHaveText(['Stops · 0 px', 'Harbor line · 52 px'])
  await page
    .getByRole('button', {
      name: 'Push up',
    })
    .click()
  await expect(offsets).toHaveText(['Stops · 104 px', 'Harbor line · 0 px'])
  const driver = await createGestureDriver(surface)

  await driver.press({
    x: 130,
    y: 120,
  })
  await driver.move({
    x: 130,
    y: 270,
  })
  await expect(offsets).toHaveText(['Stops · 0 px', 'Harbor line · 46 px'])
  await driver.move({
    x: 130,
    y: 200,
  })
  await expect(offsets).toHaveText(['Stops · 24 px', 'Harbor line · 0 px'])
  await driver.cancel()
  await expect(offsets).toHaveText(['Stops · 104 px', 'Harbor line · 0 px'])
})

test('snaps a poster layer, cancels a drag and scales the group', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Poster')
  const surface = page.locator('.poster-surface')
  const status = page.locator('.stage [role=status]')
  const driver = await createGestureDriver(surface)

  await driver.press({
    x: 60,
    y: 60,
  })
  await driver.move({
    x: 62,
    y: 90,
  })
  await expect(surface.locator('g[stroke] path')).toHaveCount(2)
  await driver.cancel()
  await expect(status).toContainText(/X 60\s+Y 68/)
  await page
    .getByRole('button', {
      name: 'All',
      exact: true,
    })
    .click()
  await page
    .getByRole('button', {
      name: 'Zoom out',
      exact: true,
    })
    .click()
  await expect(status).toContainText('756 × 333')
  await page
    .getByRole('combobox', {
      name: 'Snapping',
    })
    .click()
  await page
    .getByRole('option', {
      name: 'Grid',
    })
    .click()
  await surface.press('ArrowRight')
  await expect(status).toContainText(/X 120\s+Y 80/)
})

test('updates plugin options and checks invalid order without replacing the working manager', async ({
  page,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Plugins')
  const sample = page.getByRole('button', {
    name: 'Try 180 px',
  })
  const output = page.locator('.plugin-surface [role=status]')
  const toggle = page.getByRole('button', {
    name: 'Milestone',
    exact: true,
  })
  const slider = page.getByRole('slider', {
    name: 'Threshold',
  })

  await sample.click()
  await expect(output).toHaveText('reached · 120 px')
  await page
    .getByRole('button', {
      name: 'Swap order',
    })
    .click()
  await expect(page.getByText('dependency-order')).toBeVisible()
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await slider.press('End')
  await page.keyboard.press('Escape')
  await sample.click()
  await expect(output).toHaveText('None')
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await slider.press('Home')
  await page.keyboard.press('Escape')
  await toggle.click()
  await sample.click()
  await expect(output).toHaveText('None')
  await toggle.click()
  await sample.click()
  await expect(output).toHaveText('reached · 40 px')
})
