import { expect, test } from './fixtures.ts'
import { getBoundingBox } from './helpers.ts'

test('resizes independent panes and rolls back a drag', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=split')
  const files = page.getByRole('separator', {
    name: 'File pane',
  })
  const editor = page.getByRole('separator', {
    name: 'Editor pane',
  })

  await expect(files).toHaveAttribute('aria-orientation', 'horizontal')
  await files.press('End')
  await expect(files).toHaveAttribute('aria-valuenow', '50')
  await files.press('Enter')
  await expect(files).toHaveAttribute('aria-valuenow', '30')
  const driver = await createGestureDriver(editor)

  await driver.press({
    x: 50,
    y: 10,
  })
  await driver.move({
    x: 50,
    y: -48,
  })
  await expect(editor).not.toHaveAttribute('aria-valuenow', '67')
  await driver.cancel()
  await expect(editor).toHaveAttribute('aria-valuenow', '67')
  await page.setViewportSize({
    width: 1280,
    height: 800,
  })
  await expect(files).toHaveAttribute('aria-orientation', 'vertical')
})

test('adjusts a dial in half steps and crosses a complete turn', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=dial')
  const temp = page.getByRole('spinbutton', {
    name: 'Temperature',
  })

  await temp.press('ArrowUp')
  await expect(temp).toHaveAttribute('aria-valuenow', '24.5')
  await page
    .getByRole('button', {
      name: 'Temperature +',
      exact: true,
    })
    .click()
  await expect(temp).toHaveAttribute('aria-valuenow', '25')
  const dial = page.getByRole('spinbutton', {
    name: 'Angle',
  })
  const { width, height } = await getBoundingBox(dial)
  const driver = await createGestureDriver(dial)
  const x = width / 2
  const y = height / 2

  await driver.press({
    x,
    y: y * 0.25,
  })

  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ] as const) {
    await driver.move({
      x: x * (1 + dx * 0.75),
      y: y * (1 + dy * 0.75),
    })
  }

  await expect(dial).toHaveAttribute('aria-valuenow', '495')
  await driver.cancel()
  await expect(dial).toHaveAttribute('aria-valuenow', '135')
})

test('measures a loop, projects a point and samples by arc length', async ({
  page,
}) => {
  await page.goto('/guide/playground.html?scene=processing')
  const stage = page.locator('.stage')

  await stage
    .getByRole('button', {
      name: 'Loop',
      exact: true,
    })
    .click()
  await expect(stage.locator('.stats')).toContainText('Clockwise')
  await stage
    .getByRole('button', {
      name: 'Resample',
    })
    .click()
  const stats = stage.locator('.stats b')
  const previous = await stats.innerText()

  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page
    .getByRole('slider', {
      name: /Spacing/,
    })
    .press('End')
  await expect(stats).not.toHaveText(previous)
  await page.keyboard.press('Escape')
  const pad = stage.getByRole('group', {
    name: 'Path processing',
  })

  await pad.click()
  await expect(pad.locator('line')).toHaveCount(1)
  await stage
    .getByRole('button', {
      name: 'Smooth',
    })
    .click()
  await expect(stats).toContainText('161 → 161')
  await pad.focus()
  await page.keyboard.down('Space')
  await page.keyboard.press('ArrowRight')
  await expect(stats).toContainText('2 → 2')
  await page.keyboard.press('Escape')
  await page.keyboard.up('Space')
  await expect(stats).toContainText('161 → 161')
})

test('runs a bounce and reaches the predicted decay and follow positions', async ({
  page,
}) => {
  await page.goto('/guide/playground.html?scene=sandbox')
  const stage = page.locator('.stage')
  const run = stage.getByRole('button', {
    name: 'Run sample',
  })
  const position = stage.locator('.metrics span').first()

  await run.click()
  await expect(position).not.toContainText('210, 340')
  await stage
    .getByRole('button', {
      name: 'Stop',
      exact: true,
    })
    .click()
  await stage
    .getByRole('button', {
      name: 'Decay',
      exact: true,
    })
    .click()
  await run.click()
  const target = await stage.locator('.metrics span').last().innerText()

  await expect(run).toBeVisible()
  await expect(position).toHaveText(target.replace('Target', 'Position'))
  await stage
    .getByRole('button', {
      name: 'Follow',
      exact: true,
    })
    .click()
  await run.click()
  await expect(position).toContainText('765, 130')
})
