import { expect, test } from './fixtures.ts'
import { openPlayground, selectPlaygroundScene } from './helpers.ts'

test('arbitrates the same contacts by order, priority and activation time', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Rules')
  const rows = page.locator('.outcome')
  const events = (index: number) => rows.nth(index).locator('code')

  await expect(events(0)).toHaveText(['panStart', 'panEnd', 'swipe'])
  await expect(events(1)).toHaveText(['panStart', 'panEnd'])
  await expect(events(2)).toHaveText(['swipe'])
  await expect(events(3)).toHaveText(['panStart', 'panEnd', 'swipe'])

  await page
    .getByRole('button', {
      name: 'Short flick',
    })
    .click()
  await expect(events(0)).toHaveText(['swipe'])
  await expect(events(3)).toHaveCount(0)

  await page
    .getByRole('button', {
      name: 'Slow drag',
    })
    .click()
  await expect(rows.first().locator('small')).toHaveText(['432 ms', '720 ms'])
  await expect(rows.nth(2).locator('small')).toHaveText(['576 ms', '720 ms'])

  const driver = await createGestureDriver(page.locator('.rules-surface'))

  await driver.press({
    x: 40,
    y: 75,
  })
  await driver.move({
    x: 180,
    y: 75,
  })
  await expect(events(0)).toHaveText(['panStart'])
  await driver.cancel()
  await expect(rows.locator('code')).toHaveCount(0)
  await expect(page.locator('.rules-surface')).toContainText(
    'Gesture cancelled',
  )
  await page
    .getByRole('button', {
      name: 'Long flick',
    })
    .click()
  await expect(events(2)).toHaveText(['swipe'])
})

test('distinguishes path direction, detects circular motion and installs a drawn template', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Paths')
  const forward = page.getByRole('button', {
    name: 'Forward',
    exact: true,
  })
  const reverse = page.getByRole('button', {
    name: 'Reverse',
    exact: true,
  })
  const status = page.locator('.stage [role=status]')
  const useTemplate = page.getByRole('button', {
    name: 'Use as template',
  })

  await forward.click()
  await expect(status).toHaveText('Matched · Error 0.000')
  await reverse.click()
  await expect(status).toHaveText('No match')
  await page
    .getByRole('button', {
      name: 'Circle',
      exact: true,
    })
    .click()
  await reverse.click()
  await expect(status).toHaveText('Circle · counterclockwise')
  await forward.click()
  await expect(status).toHaveText('Circle · clockwise')
  const surface = page.locator('.path-surface')
  const driver = await createGestureDriver(surface)

  await driver.press({
    x: 80,
    y: 50,
  })
  await driver.move({
    x: 130,
    y: 100,
  })
  await driver.cancel()
  await expect(useTemplate).toBeDisabled()

  await driver.press({
    x: 50,
    y: 75,
  })
  await driver.move({
    x: 70,
    y: 135,
  })
  await driver.move({
    x: 290,
    y: 135,
  })
  await driver.release()
  await useTemplate.click()
  await expect(useTemplate).toBeDisabled()
  await expect(page.locator('.stage')).toContainText('Custom')
  await forward.click()
  await expect(status).toContainText('Matched')
  await reverse.click()
  await expect(status).toHaveText('No match')
})

test('filters spatial candidates, supports reversed rectangles and cancels a lasso', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Star chart')
  const counts = page.locator('.star-stats b')
  const surface = page.locator('.star-surface')
  const hits = surface.locator('.hit')
  const initial = await hits.count()

  expect(initial).toBeGreaterThan(0)
  expect(initial).toBeLessThan(Number(await counts.nth(1).innerText()))
  await page
    .getByRole('button', {
      name: 'Box',
      exact: true,
    })
    .click()
  await expect.poll(() => hits.count()).toBeGreaterThan(initial)
  await page
    .getByRole('button', {
      name: 'Lasso',
    })
    .click()
  await expect(hits).toHaveCount(initial)
  const driver = await createGestureDriver(surface)

  await driver.press({
    x: 70,
    y: 50,
  })
  await expect(hits).toHaveCount(0)
  await driver.move({
    x: 140,
    y: 150,
  })
  await expect(counts.nth(1)).not.toHaveText('0')
  await driver.move({
    x: 240,
    y: 110,
  })
  await expect.poll(() => hits.count()).toBeGreaterThan(0)
  expect(await hits.count()).toBeLessThan(initial)
  await driver.cancel()
  await expect(hits).toHaveCount(initial)
  await page
    .getByRole('button', {
      name: 'Clear',
      exact: true,
    })
    .click()
  await expect(counts).toHaveText(['360', '0', '0'])
  await page
    .getByRole('button', {
      name: 'Box',
      exact: true,
    })
    .click()
  const start = {
    x: 260,
    y: 145,
  }
  const end = {
    x: 65,
    y: 60,
  }

  await driver.press(start)
  await driver.move(end)
  await driver.release()
  await expect.poll(() => hits.count()).toBeGreaterThan(0)
  const selected = await hits.count()

  await driver.press(end)
  await driver.move(start)
  await driver.release()
  await expect(hits).toHaveCount(selected)
  await surface.focus()
  await page.keyboard.down('Space')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await expect(hits).not.toHaveCount(selected)
  await page.keyboard.press('Escape')
  await page.keyboard.up('Space')
  await expect(hits).toHaveCount(selected)
})

test('composes map transforms across contact changes and rolls back interrupted edits', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Map')
  const surface = page.locator('.map-surface')
  const status = page.locator('.stage [role=status]')
  const controls = page.locator('.stage strong')
  const image = surface.locator('image')
  const driver = await createGestureDriver(surface)
  const first = {
    id: 1,
    x: 140,
    y: 55,
  }
  const second = {
    id: 2,
    x: 180,
    y: 55,
  }

  await driver.press(first)
  await driver.press(second)
  await expect(status).toContainText('Active contacts: 2')
  await driver.move({
    id: 2,
    x: 140,
    y: 135,
  })
  await expect(controls).toHaveText(['200%', '90°'])
  await driver.release(2)
  const transformed = await image.getAttribute('transform')

  await expect(status).toContainText('Active contacts: 1')
  await expect(controls).toHaveText(['200%', '90°'])
  await driver.move({
    id: 1,
    x: 210,
    y: 65,
  })
  await expect(image).not.toHaveAttribute('transform', String(transformed))
  await driver.release()
  await expect(controls).toHaveText(['200%', '90°'])
  const previous = await image.getAttribute('transform')

  await driver.press(first)
  await driver.move({
    id: 1,
    x: 220,
    y: 100,
  })
  await driver.cancel()
  await expect(image).toHaveAttribute('transform', String(previous))
  await page
    .getByRole('button', {
      name: 'Reset',
      exact: true,
    })
    .click()
  await page
    .getByRole('button', {
      name: 'Zoom in',
      exact: true,
    })
    .click()
  await page
    .getByRole('button', {
      name: 'Rotate right',
    })
    .click()
  await expect(controls).toHaveText(['125%', '30°'])
  await expect(status).toContainText(/X 480\s+Y 250/)
})
