import { existsSync } from 'node:fs'
import { expect, test } from './fixtures.ts'

test('maps a PixiJS drag through CSS and parent scale and restores cancellation', async ({
  page,
  createGestureDriver,
}) => {
  test.skip(
    !existsSync('examples/h5/public/engines.local/pixi.js'),
    'Requires local PixiJS',
  )
  await page.goto('/examples/h5/renderers.html')
  const canvas = page.locator('#pixi canvas')
  const output = page.locator('#pixi output')

  await expect(output).toHaveText('x 120.0 · y 80.0')
  const driver = await createGestureDriver(canvas)

  await driver.press({
    x: 160,
    y: 80,
  })
  await driver.move({
    x: 200,
    y: 110,
  })
  await expect(output).toHaveText('x 160.0 · y 120.0')
  await driver.cancel()
  await expect(output).toHaveText('x 120.0 · y 80.0')
  await page.getByRole('button').click()
  await expect(canvas).toHaveCSS('touch-action', 'none')
  await driver.press({
    x: 160,
    y: 80,
  })
  await driver.move({
    x: 200,
    y: 110,
  })
  await driver.release()
  await expect(output).toHaveText('x 120.0 · y 80.0')
})

test('renders Three.js rotation and pinch and restores the camera on cancel', async ({
  page,
  createGestureDriver,
}) => {
  test.skip(
    !existsSync('examples/h5/public/engines.local/three.module.js'),
    'Requires local Three.js',
  )
  await page.goto('/examples/h5/renderers.html')
  const canvas = page.locator('#three canvas')
  const output = page.locator('#three output')

  await expect(output).toHaveText('x 0.00 · y 0.00 · zoom 1.00')
  const driver = await createGestureDriver(canvas)

  await driver.press({
    x: 160,
    y: 80,
  })
  await driver.move({
    x: 200,
    y: 110,
  })
  await driver.release()
  await expect(output).toHaveText('x 0.30 · y 0.40 · zoom 1.00')
  const rotated = await canvas.screenshot()

  await driver.press([
    {
      id: 1,
      x: 120,
      y: 80,
    },
    {
      id: 2,
      x: 180,
      y: 80,
    },
  ])
  await driver.move({
    id: 2,
    x: 240,
    y: 80,
  })
  await expect(output).toContainText('zoom 2.00')
  expect((await canvas.screenshot()).equals(rotated)).toBe(false)
  await driver.cancel()
  await expect(output).toHaveText('x 0.30 · y 0.40 · zoom 1.00')
  expect((await canvas.screenshot()).equals(rotated)).toBe(true)
  await page.getByRole('button').click()
  await expect(canvas).toHaveCSS('touch-action', 'auto')
})

test('drags a Phaser disk and rolls back an interrupted drag', async ({
  page,
  mode,
  createGestureDriver,
}) => {
  const engine = 'examples/h5/public/engines.local/phaser.js'

  test.skip(!existsSync(engine), 'Requires local Phaser')
  await page.route('https://phaser.test/**', route => {
    const path = new URL(route.request().url()).pathname

    if (path === '/phaser.js') {
      return route.fulfill({
        path: engine,
      })
    }

    return route.fulfill({
      path: `examples/platforms/dist/${path === '/engines.js' ? 'engines.js' : 'phaser.html'}`,
    })
  })
  await page.goto('https://phaser.test/')
  const canvas = page.locator('canvas')

  await expect(canvas).toHaveAccessibleName('Drag or pinch')
  await page.mouse.move(180, 160)
  await page.mouse.down()
  await page.mouse.move(220, 180)
  await expect(canvas).toHaveAccessibleName('Pan 40, 20')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(canvas).toHaveAccessibleName('Cancelled')
  await page.mouse.up()

  if (mode === 'cdp') {
    const driver = await createGestureDriver(canvas)

    await driver.press([
      {
        id: 1,
        x: 120,
        y: 160,
      },
      {
        id: 2,
        x: 180,
        y: 160,
      },
    ])
    await driver.move({
      id: 2,
      x: 240,
      y: 160,
    })
    await expect(canvas).toHaveAccessibleName('Scale 2.00')
    await driver.cancel()
    await expect(canvas).toHaveAccessibleName('Cancelled')
  }
})
