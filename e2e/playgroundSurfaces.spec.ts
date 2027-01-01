import { expect, test } from './fixtures.ts'
import { getBoundingBox } from './helpers.ts'

test('preserves pen axes when seeking and restores the previous stroke on cancellation', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=stylus')
  const stage = page.locator('.stage')
  const canvas = stage.locator('canvas')
  const meters = stage.locator('.axes b')
  const tilt = await canvas.evaluate(el => {
    const rect = el.getBoundingClientRect()

    function dispatch(
      type: string,
      offset: number,
      pressure: number,
      twist: number,
    ) {
      const event = new PointerEvent(type, {
        bubbles: true,
        pointerType: 'pen',
        pointerId: 91,
        buttons: type === 'pointerup' ? 0 : 1,
        clientX: rect.left + offset,
        clientY: rect.top + 95,
        pressure,
        tiltX: 15,
        tiltY: 20,
        twist,
      })

      el.dispatchEvent(event)

      return event.tiltX
    }

    const initial = dispatch('pointerdown', 80, 0.25, 90)

    dispatch('pointermove', 160, 0.75, 180)
    dispatch('pointerup', 160, 0, 180)

    return initial
  })

  await expect(stage).toContainText('Stylus input')
  await expect(meters.nth(0)).toHaveText('0.75')
  await expect(meters.nth(1)).toHaveText(String(tilt))
  await expect(meters.nth(3)).toHaveText('180')
  const driver = await createGestureDriver(canvas)

  await driver.press({
    x: 80,
    y: 76,
  })
  await driver.cancel()
  await expect(meters.nth(3)).toHaveText('180')
  await stage
    .getByRole('button', {
      name: 'Play sample',
    })
    .click()
  const slider = stage.getByRole('slider')

  await expect(slider).not.toHaveValue('0')
  await slider.press('Home')
  await expect(slider).toHaveValue('0')
  await expect(meters.nth(3)).toHaveText('0')
})

test('scrolls on two axes while holding a note and rolls back on cancel', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=infinite')
  const stage = page.locator('.stage')

  await stage
    .getByRole('button', {
      name: 'Zoom in',
    })
    .click()
  const area = stage.locator('.field')
  const { width, height } = await getBoundingBox(area)
  const driver = await createGestureDriver(area)

  await driver.press({
    x: width / 2,
    y: height / 2,
  })
  await driver.move({
    x: width - 14,
    y: height - 14,
  })
  await expect(stage.locator('output')).toHaveText(/^[1-9]\d*, [1-9]\d* px\/s$/)
  await expect(stage.locator('.coordinates span')).not.toHaveText('Center 0, 0')
  await driver.cancel()
  await expect(stage.locator('.coordinates span')).toHaveText('Center 0, 0')
  await expect(stage.locator('.chosen span')).toHaveText('0, 0')
  await driver.drag({
    from: {
      x: width / 2,
      y: height / 2,
    },
    to: {
      x: width / 2 + 80,
      y: height / 2,
    },
    duration: 150,
    steps: 4,
  })
  await expect(stage.locator('.chosen span')).toHaveText('40, 0')
})

test('updates the spatial index for added, moved and removed ports', async ({
  page,
}) => {
  await page.goto('/guide/playground.html?scene=spatial')
  const stage = page.locator('.stage')
  const area = stage.getByRole('group', {
    name: 'Spatial queries and snapping',
  })
  const result = stage.locator('output')

  await stage
    .getByRole('button', {
      name: 'Add here',
    })
    .click()
  await expect(result).toContainText('97 nodes · Hits 1')
  await expect(result).toContainText('Snap #97')
  await stage
    .getByRole('button', {
      name: 'Move nodes',
    })
    .click()
  await area.press('ArrowRight')
  await expect(result).toContainText('Snap #97')
  await expect(area.locator('rect').last()).toHaveAttribute('x', '528')
  await stage
    .getByRole('button', {
      name: 'Remove #97',
    })
    .click()
  await expect(result).toContainText('96 nodes')
  await stage
    .getByRole('button', {
      name: 'Index / scan',
    })
    .click()
  await expect(stage.locator('code')).toHaveText(/ms · (\d+) \/ \1$/)
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page
    .getByRole('slider', {
      name: 'Reset node density',
    })
    .press('End')
  await expect(result).toContainText('1536 nodes')
})

test('shares grid selection across keyboard and pointer input', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=grid')
  const grid = page.getByRole('group', {
    name: 'Accessible grid editor',
  })
  const cells = grid.getByRole('button')
  const status = page.locator('.stage output')

  await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)
  await cells.first().focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowRight')
  await expect(cells.nth(6)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(cells.nth(4)).toBeFocused()
  await expect(status).toContainText('Cancelled')
  await page.keyboard.press('Shift+ArrowRight')
  await expect(cells.nth(6)).toHaveText('Health')
  await expect(cells.nth(5)).toBeDisabled()
  const box = await getBoundingBox(grid)

  async function center(i: number) {
    const b = await getBoundingBox(cells.nth(i))

    return {
      x: b.x + b.width / 2 - box.x,
      y: b.y + b.height / 2 - box.y,
    }
  }

  const driver = await createGestureDriver(grid)

  await driver.drag({
    from: await center(0),
    to: await center(2),
    duration: 200,
    steps: 6,
  })
  await expect(cells.nth(2)).toHaveText('Camera')
  await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)
  await cells.nth(2).click()
  await expect(status).toContainText('Picked up')
  await cells.nth(0).click()
  await expect(cells.first()).toHaveText('Camera')
  await page
    .getByRole('checkbox', {
      name: 'Reduce motion',
    })
    .check()
  await expect(page.locator('.stage code')).toHaveText('0 ms')
})
