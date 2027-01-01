import { expect, test } from './fixtures.ts'

test('distinguishes tap-drag zoom, cancellation, and triple tap', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=zoom')
  const surface = page.getByRole('group', {
    name: 'One-handed zoom',
  })
  const driver = await createGestureDriver(surface)
  const status = page.locator('.stage output')
  const point = {
    x: 135,
    y: 175,
  }

  await driver.press(point)
  await driver.release()
  await driver.press(point)
  await driver.move({
    x: 135,
    y: 75,
  })
  await expect(status).toContainText('doubleTapPan')
  await driver.cancel()
  await expect(status).toContainText('1.00×')

  for (let n = 0; n < 3; n++) {
    await driver.press(point)
    await driver.release()

    if (n === 1) {
      await expect(status).toContainText('2.00×')
    }
  }

  await expect(status).toContainText('multiTap · 1.00×')
  await surface.press('+')
  await expect(status).toContainText('2.00×')
})

test('runs multi-contact shortcuts through recognizers and edits layers', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=shortcuts')
  const stage = page.locator('.stage')
  const sheet = stage.locator('.sheet')
  const driver = await createGestureDriver(sheet.locator('svg'))

  await driver.drag({
    from: {
      x: 60,
      y: 100,
    },
    to: {
      x: 150,
      y: 140,
    },
    duration: 150,
    steps: 5,
  })
  await expect(sheet.locator('path')).toHaveCount(3)

  for (const [command, event] of [
    ['Undo', 'twoFingerTap'],
    ['Redo', 'multiFingerMultiTap'],
    ['Pan', 'multiFingerPan'],
    ['Switch layer', 'multiFingerSwipe'],
    ['Palette', 'multiFingerLongPress'],
    ['Focus mode', 'multiFingerTap'],
  ] as const) {
    await stage
      .getByRole('button', {
        name: new RegExp(`· ${command}`),
      })
      .click()
    await expect(stage.locator('output')).toHaveText(event)
    await expect(sheet.locator('path')).toHaveCount(command === 'Undo' ? 2 : 3)
  }

  await expect(sheet.getByRole('button')).toHaveCount(3)
  await expect(sheet.locator('.layers')).toBeHidden()
})

test('preserves accumulated motion only in the first transform', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=continuity')
  const stage = page.locator('.stage')
  const next = stage.getByRole('button', {
    name: 'Next frame',
  })

  for (let i = 0; i < 5; i++) {
    await next.click()
  }

  const metrics = stage.locator('.metric')

  await expect(metrics.first()).toContainText('Starts 1')
  await expect(metrics.last()).toContainText('Starts 3')
  await expect(metrics.last()).toContainText('1.00×')
  await expect(metrics.first()).not.toContainText('1.00×')
  const driver = await createGestureDriver(stage.locator('.pad'))

  await driver.press({
    id: 1,
    x: 80,
    y: 55,
  })
  await driver.press({
    id: 2,
    x: 150,
    y: 55,
  })
  await driver.move({
    id: 2,
    x: 220,
    y: 55,
  })
  await driver.release(2)
  await expect(metrics.first()).toContainText('2.00×')
  await expect(metrics.last()).toContainText('1.00×')
  await driver.cancel()
  await expect(metrics.first()).toContainText('Starts 0')
})

test('detaches browser input without suppressing native controls', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=browser')
  const stage = page.locator('.stage')
  const surface = stage.getByRole('group', {
    name: 'Browser input policies',
  })
  const driver = await createGestureDriver(surface)
  const output = stage.locator('.events code').last()

  await surface.getByRole('button').click()
  await expect(surface.getByRole('button')).toContainText('1')
  await expect(output).toHaveText('—')

  async function drag() {
    await driver.drag({
      from: {
        x: 226,
        y: 64,
      },
      to: {
        x: 66,
        y: 64,
      },
      steps: 5,
      duration: 200,
    })
  }

  await drag()
  await expect(output).toContainText('panEnd')
  await expect
    .poll(() => surface.locator('.strip').evaluate(el => el.scrollLeft))
    .toBeGreaterThan(0)
  await stage
    .getByRole('button', {
      name: 'Detach binding',
    })
    .click()
  await drag()
  await expect(output).toHaveText('—')
  await stage
    .getByRole('button', {
      name: 'Attach binding',
    })
    .click()
  await drag()
  await expect(output).toContainText('panEnd')
})
