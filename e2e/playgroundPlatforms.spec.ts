import { expect, test } from './fixtures.ts'
import {
  getBoundingBox,
  openPlayground,
  selectPlaygroundScene,
} from './helpers.ts'

test('compares projected and nearest stops and navigates the wheel', async ({
  page,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Station wheel')
  const wheel = page.getByRole('spinbutton')
  const flick = page.getByRole('button', {
    name: 'Flick forward',
  })

  await flick.click()
  await expect(wheel).toHaveAttribute('aria-valuetext', 'East Market')
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page
    .getByRole('switch', {
      name: 'Predict destination',
    })
    .click()
  await page.keyboard.press('Escape')
  await flick.click()
  await expect(page.locator('.stage [role=status]')).toContainText('Old Town')
  await wheel.press('ArrowDown')
  await expect(wheel).toHaveAttribute('aria-valuetext', 'Ferry Pier')
  await wheel.press('End')
  await expect(wheel).toHaveAttribute('aria-valuetext', 'Lighthouse')
})

test('adjusts both hours independently and restores the range on cancel', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Time range')
  const start = page.getByRole('slider', {
    name: 'Start hour',
  })
  const end = page.getByRole('slider', {
    name: 'End hour',
  })

  await expect(page.locator('.stage [role=status]')).toContainText('546')
  const chart = page.locator('.bars')
  const { width, height } = await getBoundingBox(chart)
  const driver = await createGestureDriver(chart)

  await driver.press({
    id: 1,
    x: (width * 7) / 24,
    y: height * 0.3,
  })
  await driver.press({
    id: 2,
    x: (width * 10) / 24,
    y: height * 0.7,
  })
  await driver.move({
    id: 1,
    x: width / 4,
    y: height * 0.3,
  })
  await driver.move({
    id: 2,
    x: width / 2,
    y: height * 0.7,
  })
  await expect(start).toHaveAttribute('aria-valuenow', '6')
  await expect(end).toHaveAttribute('aria-valuenow', '12')
  await driver.cancel()
  await expect(start).toHaveAttribute('aria-valuenow', '7')
  await expect(end).toHaveAttribute('aria-valuenow', '10')
  await start.press('End')
  await expect(start).toHaveAttribute('aria-valuenow', '10')
  await page
    .getByRole('button', {
      name: 'Morning peak',
    })
    .click()
  await end.press('Home')
  await page
    .getByRole('combobox', {
      name: 'Step',
    })
    .click()
  await page
    .getByRole('option', {
      name: '2 h',
    })
    .click()
  await expect(start).toHaveAttribute('aria-valuenow', '8')
  await expect(end).toHaveAttribute('aria-valuenow', '8')
  await end.press('ArrowRight')
  await expect(end).toHaveAttribute('aria-valuenow', '10')
})

test('compares three independent recognizers for one and two contacts', async ({
  page,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Adapters')
  const stage = page.locator('.stage')

  await stage
    .getByRole('button', {
      name: 'Run sample',
    })
    .click()
  await expect(stage.locator('.readout b')).toHaveText(
    Array.from(
      {
        length: 3,
      },
      () => 'panStart · pan · panEnd',
    ),
  )
  await stage
    .getByRole('button', {
      name: 'Two contacts',
    })
    .click()
  await expect(stage.locator('polyline')).toHaveCount(2)
  await expect(stage.getByRole('status')).toHaveText('Matching results')
})

test('updates both renderers and rolls back a cancelled canvas drag', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Renderers')
  const canvas = page.locator('.panels canvas')
  const svg = page.locator('.panels svg > g')
  const pixels = () =>
    canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL())
  const initial = await pixels()

  await page
    .locator('.stage')
    .getByRole('button', {
      name: 'Rotate right',
    })
    .click()
  await expect(svg).not.toHaveAttribute('transform', 'matrix(1 0 0 1 0 0)')
  const rotated = await pixels()

  expect(rotated === initial).toBe(false)
  const transform = (await svg.getAttribute('transform')) ?? ''
  const driver = await createGestureDriver(canvas)

  await driver.press({
    x: 60,
    y: 70,
  })
  await driver.move({
    x: 110,
    y: 70,
  })
  await expect(svg).not.toHaveAttribute('transform', transform)
  await driver.cancel()
  await expect(svg).toHaveAttribute('transform', transform)
  expect((await pixels()) === rotated).toBe(true)
})
