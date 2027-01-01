import { expect, test } from './fixtures.ts'
import { getBoundingBox } from './helpers.ts'

test('separates album navigation from swiping between photos', async ({
  page,
  createGestureDriver,
}) => {
  await page.emulateMedia({
    reducedMotion: 'reduce',
  })
  await page.goto('/guide/playground.html?scene=edge')
  const surface = page.getByRole('group', {
    name: 'Edge navigation',
  })
  const stage = page.locator('.stage')
  const driver = await createGestureDriver(surface)

  await driver.press({
    x: 12,
    y: 126,
  })
  await driver.move({
    x: 214,
    y: 126,
  })
  await expect(stage.getByRole('status')).not.toContainText(' 0%')
  await driver.cancel()
  await expect(surface).toBeVisible()
  await expect(stage.getByRole('status')).toContainText(' 0%')
  await driver.drag({
    from: {
      x: 235,
      y: 142,
    },
    to: {
      x: 90,
      y: 142,
    },
    duration: 300,
    steps: 5,
  })
  await expect(stage.locator('.caption')).toContainText('Northern lights')
  await driver.drag({
    from: {
      x: 12,
      y: 126,
    },
    to: {
      x: 225,
      y: 126,
    },
    duration: 320,
    steps: 5,
  })
  await expect(surface).toBeHidden()
  await stage
    .getByRole('button', {
      name: 'Alpine lake',
    })
    .click()
  await expect(stage.locator('.caption')).toContainText('Alpine lake')
})

test('runs all logical clock examples and exposes a failed boundary assertion', async ({
  page,
}) => {
  await page.goto('/guide/playground.html?scene=bench')
  const stage = page.locator('.stage')
  const button = (name: string) =>
    stage.getByRole('button', {
      name,
      exact: true,
    })

  await button('Next input').click()
  await expect(stage.locator('.readings strong')).toHaveText('299 ms')
  await expect(stage.locator('.checks code').last()).toHaveText('No events')
  await button('+1 ms').click()
  await expect(stage.locator('.checks code').last()).toHaveText('longPress')

  for (const name of [
    'Hold boundary',
    'Hold or drag',
    'Double tap',
    'Second contact',
    'Cancellation',
    'Pan threshold',
  ]) {
    await button(name).click()
    await button('Run all').click()
    await expect(stage.getByRole('status')).toHaveText('Passed')
    await expect(stage.locator('.readings b')).toHaveText(['0', '0'])
  }

  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page
    .getByRole('slider', {
      name: 'Movement',
    })
    .press('Home')
  await page.keyboard.press('Escape')
  await button('Run all').click()
  await expect(stage.getByRole('status')).toHaveText('Failed')
})

test('keeps the opposite corner fixed while resizing a rotated postcard', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=transform')
  const stage = page.locator('.stage')
  const surface = stage.getByRole('group', {
    name: 'Free transform',
  })
  const handles = surface.locator('.handle')

  await expect(handles).toHaveCount(8)
  await stage
    .getByRole('button', {
      name: 'Rotate 15°',
    })
    .click()
  await expect(stage.locator('.readout')).toContainText('15°')
  const original = await getBoundingBox(handles.first())
  const grip = await getBoundingBox(handles.nth(4))
  const box = await getBoundingBox(surface)
  const driver = await createGestureDriver(surface)
  const start = {
    x: grip.x + grip.width / 2 - box.x,
    y: grip.y + grip.height / 2 - box.y,
  }

  await driver.press(start)
  await driver.move({
    x: start.x + 16,
    y: start.y + 13,
  })
  await expect(stage.locator('.readout b')).not.toContainText('320 × 200')
  const fixed = await getBoundingBox(handles.first())

  expect(Math.abs(fixed.x - original.x)).toBeLessThan(1)
  expect(Math.abs(fixed.y - original.y)).toBeLessThan(1)
  await driver.cancel()
  await expect(stage.locator('.readout b')).toContainText('320 × 200')
  await surface.press('ArrowLeft')
  await expect(stage.locator('.readout')).toContainText('15°')
})

test('arbitrates overlapping dropzones and rejects incompatible files', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=dropzone')
  const stage = page.locator('.stage')
  const file = stage.getByRole('button', {
    name: 'Clip.mp4',
  })
  const status = stage.getByRole('status')

  await file.press('Space')

  for (let i = 0; i < 6; i++) {
    await file.press('ArrowDown')
  }

  await expect(status).toHaveText('Media')
  await file.press('p')
  await expect(status).toHaveText('Archive')
  await file.press('a')
  await expect(status).toHaveText('Media')
  await file.press('Enter')
  await expect(status).toContainText('Dropped')
  await expect(stage.locator('.folder strong')).toHaveText('Media · 1')
  const board = stage.locator('.board')
  const { width } = await getBoundingBox(board)
  const driver = await createGestureDriver(board)

  await driver.drag({
    from: {
      x: (width * 5) / 6,
      y: 50,
    },
    to: {
      x: width * 0.25,
      y: 200,
    },
    duration: 200,
    steps: 5,
  })
  await expect(status).toHaveText('File type rejected')
  await stage
    .getByRole('button', {
      name: 'Area 50%',
    })
    .click()
  await driver.drag({
    from: {
      x: width / 6,
      y: 50,
    },
    to: {
      x: width * 0.25,
      y: 200,
    },
    duration: 200,
    steps: 5,
  })
  await expect(stage.locator('.folder strong')).toHaveText('Media · 2')
})
