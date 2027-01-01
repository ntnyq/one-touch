import { expect, test } from './fixtures.ts'
import { dragWithMouse, getBoundingBox } from './helpers.ts'

test.beforeEach(async ({ page }) => {
  await page.goto('/examples/h5/interactions.html')
})

test('resizes on a grid and drops into a second container', async ({
  page,
}) => {
  const handle = page.locator('#handle')
  const box = await getBoundingBox(handle)

  await dragWithMouse(
    page,
    [box.x + 16, box.y + 16],
    [box.x + 53, box.y + 34],
    4,
  )
  await expect(page.locator('output')).toHaveText('200 × 110')
  const card = page.locator('#card')

  await card.dragTo(page.locator('.lane').last())
  await expect(page.locator('.lane').last().locator('#card')).toHaveCount(1)
  await expect(page.locator('.active')).toHaveCount(0)
})

test('scrolls a held row and commits the new index without more pointer moves', async ({
  page,
}) => {
  const list = page.locator('#list')
  const bounds = await getBoundingBox(list)

  await page.mouse.move(bounds.x + 50, bounds.y + 22)
  await page.mouse.down()
  await expect(page.locator('.row.active')).toHaveText('Item 01')
  await page.mouse.move(bounds.x + 50, bounds.y + bounds.height - 2)
  await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(90)
  await page.mouse.up()
  await expect(page.locator('.row.active')).toHaveCount(0)
  await expect(page.locator('.row').first()).toHaveText('Item 02')
  expect(
    await list.evaluate(el =>
      Array.from(el.children).findIndex(row => row.textContent === 'Item 01'),
    ),
  ).toBeGreaterThan(4)
})

test('reorders and cancels with a stable list focus', async ({ page }) => {
  const list = page.getByRole('listbox', {
    name: 'Sort items',
  })
  const first = list.getByRole('option').first()

  await list.focus()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowDown')
  await expect(first).toHaveText('Item 02')
  await expect(list).toHaveAttribute('aria-activedescendant', 'item-0')
  await expect(page.locator('#sort-status')).toContainText('position 2 of 20')
  await page.keyboard.press('Escape')
  await expect(first).toHaveText('Item 01')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(first).toHaveText('Item 02')
  await expect(first).toHaveAttribute('aria-selected', 'true')
  await expect(list).toBeFocused()
})

test('resizes and moves the card without a pointer', async ({ page }) => {
  const handle = page.getByRole('group', {
    name: 'Resize box',
  })
  const card = page.getByRole('button', {
    name: 'Review layout',
  })

  await page.locator('#list').focus()
  await page.keyboard.press('Tab')
  await expect(handle).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('output')).toHaveText('170 × 80')
  await card.focus()
  await page.keyboard.press('Space')
  await expect(page.locator('#card-status')).toHaveText('Review layout in Done')
  await expect(card).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.lane').first().locator('#card')).toHaveCount(1)
  await expect(card).toBeFocused()
})
