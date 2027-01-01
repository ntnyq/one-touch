import { readFile } from 'node:fs/promises'
import { expect, test } from './fixtures.ts'
import { openPlayground, selectPlaygroundScene } from './helpers.ts'

test('runs advanced contact samples and rejects slow releases after configuration', async ({
  page,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Gesture lab')
  const stage = page.locator('.stage')
  const run = stage.getByText('Run sample')
  const select = stage.getByRole('combobox')
  const result = stage.getByRole('status')

  for (const [i, name] of [
    'multiFingerTransformEnd',
    'multiFingerSwipe',
    'multiFingerTap',
    'flick',
    'edgeSwipe',
    'forcePress',
    'panHold',
    'longPressZoomEnd',
  ].entries()) {
    await select.click()
    await page.getByRole('option').nth(i).click()
    await run.click()
    await expect(run).toBeEnabled()
    await expect(result).toContainText(name)
    await expect(stage.locator('polyline')).toHaveCount(i <= 2 ? 3 : 1)
  }

  await select.click()
  await page.getByRole('option').nth(3).click()
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page.getByRole('slider').press('End')
  await page.keyboard.press('Escape')
  await run.click()
  await expect(result).toContainText('Release speed below threshold')
})

test('scrubs the animated tracks in either direction across a delayed repeat', async ({
  page,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Timeline')
  const stage = page.locator('.stage')
  const scrub = stage.getByRole('slider')
  const art = stage.locator('svg g[transform]')

  await expect(scrub).toHaveAttribute('max', '2400')
  await stage.getByText('Parallel').click()
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page.getByText('Delay 300 ms').click()
  await page.getByText('Repeat twice').click()
  await page.keyboard.press('Escape')
  await expect(scrub).toHaveAttribute('max', '2200')
  await scrub.press('End')
  await expect(art).toHaveAttribute(
    'transform',
    'translate(820 160) rotate(270) scale(1.35)',
  )
  await scrub.press('Home')
  await expect(art).toHaveAttribute(
    'transform',
    'translate(140 160) rotate(0) scale(0.7)',
  )
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page
    .getByText('Spring', {
      exact: true,
    })
    .click()
  await page.keyboard.press('Escape')
  await stage
    .getByRole('button', {
      name: 'Play',
      exact: true,
    })
    .click()
  await expect(scrub).not.toHaveValue('0')
  await stage
    .getByRole('button', {
      name: 'Pause',
      exact: true,
    })
    .click()
  await expect(
    stage.getByRole('button', {
      name: 'Play',
      exact: true,
    }),
  ).toBeVisible()
})

test('projects to a disc, rim and grid and restores the input on cancellation', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Constraints')
  const stage = page.locator('.stage')
  const mode = stage.getByRole('combobox')
  const pad = stage.locator('.constraint-pad')
  const result = stage.getByRole('status')

  await mode.click()
  await page.getByRole('option').nth(2).click()
  await expect(stage).toContainText('Distance · 0.0')
  await mode.click()
  await page.getByRole('option').nth(3).click()
  await expect(stage).toContainText('Distance · 33.6')
  await mode.click()
  await page.getByRole('option').nth(6).click()
  await pad.press('ArrowRight')
  await expect(result).toContainText('640, 320')
  const driver = await createGestureDriver(pad)

  await driver.press({
    x: 54,
    y: 65,
  })
  await driver.move({
    x: 90,
    y: 126,
  })
  await expect(result).not.toContainText('652, 305')
  await driver.cancel()
  await expect(result).toContainText('652, 305')
})

test('profiles a sample, captures keyboard input and imports the exported frames', async ({
  page,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Profiler')
  const stage = page.locator('.stage')

  await stage.getByText('Run sample').click()
  await expect(stage).toContainText('Frames 122')
  await expect(stage).toContainText('pinch / onFrame')
  await stage.getByRole('combobox').click()
  await page
    .getByRole('option', {
      name: 'Pan only',
    })
    .click()
  await stage.getByText('Start capture').click()
  const pad = stage.locator('.profile-pad')

  await pad.focus()
  await page.keyboard.down('Space')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.up('Space')
  await stage.getByText('Stop capture').click()
  await expect(stage).toContainText('Frames 3')
  await expect(stage).toContainText('pan / onFrame')
  await expect(stage).not.toContainText('pinch / onFrame')
  const pending = page.waitForEvent('download')

  await stage.getByText('Export JSON').click()
  const json = await readFile(await (await pending).path(), 'utf8')

  expect(JSON.parse(json)).toMatchObject({
    metrics: {
      recognitionMs: {
        count: 3,
      },
    },
  })
  await selectPlaygroundScene(page, 'Recording replay')
  const inspector = page.locator('.inspect')

  await inspector
    .getByText('Import JSON', {
      exact: true,
    })
    .click()
  await inspector
    .getByRole('textbox', {
      name: 'Recording JSON',
    })
    .fill(json)
  await inspector
    .getByText('Load', {
      exact: true,
    })
    .click()
  await expect(inspector).toContainText(/\d \/ 3/)
})
