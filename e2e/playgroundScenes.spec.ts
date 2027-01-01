import { expect, test } from './fixtures.ts'
import {
  getBoundingBox,
  openPlayground,
  selectPlaygroundScene,
} from './helpers.ts'

test('compares a shared release, seeks and leaves no active playback on reset', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Motion')
  const tracks = page.locator('.motion-tracks')
  const lanes = tracks.locator('.rail > span')
  const timeline = page.getByRole('slider', {
    name: 'Elapsed time',
  })
  const speed = page.getByRole('slider', {
    name: 'Release velocity',
  })

  await expect(tracks).toContainText('583 px')
  await expect(tracks).toContainText('335 px')
  await expect(tracks).toContainText('500 px')
  await timeline.press('Home')
  await expect(lanes).toHaveCount(3)
  await expect(tracks.getByText('165 px')).toHaveCount(3)
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await speed.press('End')
  await expect(speed).toHaveAttribute('aria-valuenow', '3')
  await page.keyboard.press('Escape')
  const driver = await createGestureDriver(tracks)

  const bounds = await getBoundingBox(tracks)
  const rail = await getBoundingBox(tracks.locator('.rail').first())

  // Target the midpoint independently of viewport gutters and track padding.
  await driver.press({
    x: 40,
    y: 120,
  })
  await driver.move({
    x: rail.x - bounds.x + rail.width / 2,
    y: 120,
  })
  await expect(tracks.getByText('500 px')).toHaveCount(3)
  await driver.cancel()
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await expect(speed).toHaveAttribute('aria-valuenow', '3')
  await page.keyboard.press('Escape')
  await driver.drag({
    from: {
      x: 210,
      y: 100,
    },
    to: {
      x: 110,
      y: 100,
    },
    steps: 5,
    duration: 240,
  })
  await expect(page.locator('.work-area')).not.toContainText('3.00 px/ms')
  await page
    .getByRole('button', {
      name: 'Reset',
      exact: true,
    })
    .click()
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await expect(speed).toHaveAttribute('aria-valuenow', '2.1')
  await page.keyboard.press('Escape')
  await expect(timeline).toHaveValue('1500')
})

test('loads the ink scene from a link, scrubs, draws, erases and undoes', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=ink')
  const surface = page.locator('.ink-surface')
  const strokes = surface.locator('polygon')
  const timeline = page.getByRole('slider', {
    name: 'Elapsed time',
  })

  await expect(surface).toHaveCSS('touch-action', 'none')
  await expect(strokes).toHaveCount(8)
  await timeline.press('Home')
  await expect(strokes).toHaveCount(1)
  await timeline.press('End')
  await expect(strokes).toHaveCount(8)
  await page
    .getByRole('button', {
      name: 'Clear',
      exact: true,
    })
    .click()
  await expect(strokes).toHaveCount(0)
  const driver = await createGestureDriver(surface)
  const start = {
    x: 40,
    y: 40,
  }
  const end = {
    x: 230,
    y: 40,
  }

  await driver.press(start)
  await driver.move(end)
  await expect(strokes).toHaveCount(1)
  await driver.cancel()
  await expect(strokes).toHaveCount(0)
  await driver.drag({
    from: start,
    to: end,
    steps: 6,
    duration: 240,
  })
  await expect(strokes).toHaveCount(1)
  await page
    .getByRole('button', {
      name: 'Eraser',
    })
    .click()
  await driver.tap({
    x: 100,
    y: 40,
  })
  await expect(strokes).toHaveCount(0)
  await page
    .getByRole('button', {
      name: 'Undo',
      exact: true,
    })
    .click()
  await expect(strokes).toHaveCount(1)
  await page
    .getByRole('button', {
      name: 'Pen',
      exact: true,
    })
    .click()
  await surface.focus()
  await page.keyboard.down('Space')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.up('Space')
  await expect(strokes).toHaveCount(2)
  await selectPlaygroundScene(page, 'Motion')
  await expect(page).toHaveURL(/scene=motion/)
  await page.reload()
  await expect(page.locator('.motion-tracks')).toBeVisible()
})

test('previews a board move without mutating the source and commits into an empty column', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Board')
  const board = page.locator('.photo-board')
  const inbox = board.getByRole('region', {
    name: 'Inbox',
  })
  const ready = board.getByRole('region', {
    name: 'Ready',
  })
  const lake = board.getByRole('button', {
    name: 'Alpine lake',
  })
  const origin = await getBoundingBox(board)
  const start = await getBoundingBox(lake)
  const target = await getBoundingBox(ready)
  const driver = await createGestureDriver(board)
  const from = {
    x: start.x - origin.x + start.width / 2,
    y: start.y - origin.y + start.height / 2,
  }
  const to = {
    x: target.x - origin.x + target.width / 2,
    y: from.y,
  }

  await driver.press(from)
  await driver.move(to)
  await expect(ready.locator('.insertion')).toBeVisible()
  await expect(inbox).toContainText('Alpine lake')
  await driver.cancel()
  await expect(ready.locator('.insertion')).toHaveCount(0)
  await expect(inbox).toContainText('Alpine lake')
  await driver.drag({
    from,
    to,
    steps: 5,
    duration: 240,
  })
  await expect(ready).toContainText('Alpine lake')
  await lake.press('Enter')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Escape')
  await expect(ready).toContainText('Alpine lake')
  await lake.press('Space')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Space')
  const picks = board.getByRole('region', {
    name: 'Picks',
  })

  await expect(picks.getByRole('button')).toHaveText([
    'Northern lights',
    'Alpine lake',
  ])
  await expect(lake).toBeFocused()
  await lake.click()
  await page
    .getByRole('button', {
      name: 'Move up',
    })
    .click()
  await page
    .getByRole('button', {
      name: 'Drop',
      exact: true,
    })
    .click()
  await expect(picks.getByRole('button')).toHaveText([
    'Alpine lake',
    'Northern lights',
  ])
})

test('keeps a scaled crop within the image, including after keyboard edits', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Crop')
  const result = page.getByRole('img', {
    name: 'Crop preview',
  })
  const move = page.getByRole('button', {
    name: 'Move',
    exact: true,
  })
  const resize = page.getByRole('button', {
    name: 'Resize',
    exact: true,
  })

  await expect(result).toHaveAttribute('viewBox', '230 60 580 380')
  await page
    .getByRole('button', {
      name: '1:1',
    })
    .click()
  await expect(result).toHaveAttribute('viewBox', '330 60 380 380')
  await move.press('Enter')
  await move.press('ArrowLeft')
  await expect(result).toHaveAttribute('viewBox', '320 60 380 380')
  await move.press('Escape')
  await expect(result).toHaveAttribute('viewBox', '330 60 380 380')
  await resize.press('Space')
  await resize.press('ArrowRight')
  await resize.press('Enter')
  await expect(result).toHaveAttribute('viewBox', '330 60 390 390')
  const driver = await createGestureDriver(page.locator('.crop-surface'))

  await driver.press({
    x: 185,
    y: 94,
  })
  await driver.move({
    x: 316,
    y: 94,
  })
  await expect(result).toHaveAttribute('viewBox', '570 60 390 390')
  await driver.cancel()
  await expect(result).toHaveAttribute('viewBox', '330 60 390 390')
  await driver.drag({
    from: {
      x: 263,
      y: 164,
    },
    to: {
      x: 150,
      y: 85,
    },
    steps: 5,
    duration: 200,
  })
  await expect(result).toHaveAttribute('viewBox', '330 60 160 160')
  await page.setViewportSize({
    width: 1200,
    height: 900,
  })
  await expect(result).toHaveAttribute('viewBox', '330 60 160 160')
})

test('fills the crossing of a single ink stroke', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=ink')
  const surface = page.locator('.ink-surface')

  await expect(surface).toHaveCSS('touch-action', 'none')
  const driver = await createGestureDriver(surface)

  await driver.press({
    x: 40,
    y: 30,
  })
  await driver.move({
    x: 100,
    y: 80,
  })
  await driver.move({
    x: 160,
    y: 130,
  })
  await driver.move({
    x: 40,
    y: 130,
  })
  await driver.move({
    x: 100,
    y: 80,
  })
  await driver.move({
    x: 160,
    y: 30,
  })
  await driver.release()

  const strokes = surface.locator('polygon')

  await expect(strokes).toHaveCount(9)
  const filled = await strokes.last().evaluate(polygon => {
    const bounds = polygon.closest('.ink-surface')!.getBoundingClientRect()
    const crossing = new DOMPoint(bounds.left + 100, bounds.top + 80)

    if (!(polygon instanceof SVGPolygonElement)) {
      throw new Error('Expected an ink polygon')
    }

    return polygon.isPointInFill(
      crossing.matrixTransform(polygon.getScreenCTM()!.inverse()),
    )
  })

  expect(filled).toBe(true)
})
