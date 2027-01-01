import { expect, test } from './fixtures.ts'
import {
  getBoundingBox,
  openPlayground,
  selectPlaygroundScene,
} from './helpers.ts'

test('steers and boosts with independent contacts and springs back on release', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Joystick')
  const pad = page.locator('.joystick-pad')
  const status = page.locator('.stage [role=status]')
  const { width } = await getBoundingBox(pad)
  const driver = await createGestureDriver(pad)
  const unit = width / 960

  await driver.press({
    id: 1,
    x: 172 * unit,
    y: 335 * unit,
  })
  await expect(status).toContainText('Strength 0%')
  await driver.move({
    id: 1,
    x: 325 * unit,
    y: 335 * unit,
  })
  await expect(status).toContainText('Strength 100%')
  await driver.press({
    id: 2,
    x: 804 * unit,
    y: 345 * unit,
  })
  await expect(status).toContainText('2×')
  await driver.release(2)
  await expect(status).toContainText('1×')
  await expect(status).toContainText('Strength 100%')
  await driver.release()
  await expect(status).toContainText('Strength 0%')
  await pad.focus()
  await page.keyboard.down('ArrowUp')
  await expect(status).toContainText('Y -1.00')
  await page.keyboard.press('Escape')
  await page.keyboard.up('ArrowUp')
  await expect(status).toContainText('Strength 0%')
})

test('scrolls at the queue edge, commits and cancels keyboard moves', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Sort list')
  const list = page.getByRole('listbox')
  const rows = list.getByRole('option')

  await list.scrollIntoViewIfNeeded()
  const { height } = await getBoundingBox(list)
  const driver = await createGestureDriver(list)

  await driver.press({
    x: 22,
    y: 30,
  })
  await expect(list.locator('.lifted')).toContainText('Night Ferry')
  await driver.move({
    x: 22,
    y: height - 10,
  })
  await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(90)
  await driver.release()
  await expect(rows.first()).toContainText('Slow Current')
  await list.press('Home')
  await list.press('Space')
  await list.press('End')
  await expect(page.locator('.stage [role=status]')).toContainText('36 / 36')
  await list.press('Escape')
  await expect(rows.first()).toContainText('Slow Current')
  await list.press('Enter')
  await list.press('End')
  await list.press('Enter')
  await expect(rows.last()).toContainText('Slow Current')
  await expect(list).toBeFocused()
})

test('hands a decaying release from the stop list to the sheet only when enabled', async ({
  page,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Nested')
  const stage = page.locator('.stage')
  const inertia = page.getByRole('switch', {
    name: 'Inertia',
  })
  const demo = page.getByRole('button', {
    name: 'Flick down',
  })

  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await inertia.click()
  await page.keyboard.press('Escape')
  await demo.click()
  await expect(stage).toContainText('Stops · 52 px')
  await expect(stage).toContainText('Harbor line · 0 px')
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await inertia.click()
  await page.keyboard.press('Escape')
  await demo.click()
  await expect(stage).toContainText('Stops · 0 px')
  await expect(stage).toContainText('Harbor line · 122 px')
  await expect(demo).toBeVisible()
})

test('zooms at the mouse pointer and pans with trackpad deltas without losing the transform', async ({
  page,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Map')
  const surface = page.locator('.map-surface')
  const status = page.locator('.stage [role=status]')
  const zoom = page.locator('.stage strong').first()
  const { x, y, width, height } = await getBoundingBox(surface)
  const wheel = {
    clientX: x + width / 4,
    clientY: y + height / 2,
    deltaY: -120,
    cancelable: true,
  }

  await surface.dispatchEvent('wheel', wheel)
  await expect(zoom).toHaveText('130%')
  await expect(status).not.toContainText('X 480')
  const previous = await status.innerText()

  await page
    .getByRole('button', {
      name: 'Trackpad',
      exact: true,
    })
    .click()
  await surface.dispatchEvent('wheel', wheel)
  await expect(status).not.toHaveText(previous)
  await expect(zoom).toHaveText('130%')
  await surface.dispatchEvent('wheel', {
    ...wheel,
    ctrlKey: true,
  })
  await expect(zoom).not.toHaveText('130%')
  const after = await zoom.innerText()

  await page
    .getByRole('button', {
      name: 'Rotate right',
    })
    .click()
  await expect(zoom).toHaveText(after)
})
