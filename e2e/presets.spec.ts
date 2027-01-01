import { expect, test } from './fixtures.ts'
import { dragWithMouse, getBoundingBox } from './helpers.ts'

test.beforeEach(async ({ page }) => {
  await page.goto('/examples/h5/presets.html')
})

test('snaps the leading pane to two thirds and limits further travel', async ({
  page,
}) => {
  const divider = page.locator('#divider')
  const box = await getBoundingBox(divider)

  const x = box.x + box.width / 2
  const y = box.y + box.height / 2

  await dragWithMouse(page, [x, y], [x + 52, y], 4)
  await expect(page.locator('#split output')).toHaveText(['67%', '33%'])
  await dragWithMouse(page, [x + 54, y], [x + 150, y], 4)
  await expect(page.locator('#split output')).toHaveText(['80%', '20%'])
})

test('reorders cards within a column then inserts before a card in another column', async ({
  page,
}) => {
  const first = page.locator('#board').getByText('Pick a photo', {
    exact: true,
  })
  const second = page.locator('#board').getByText('Edit caption', {
    exact: true,
  })

  await first.dragTo(second, {
    targetPosition: {
      x: 30,
      y: 32,
    },
  })
  await expect(page.locator('#planned .card')).toHaveText([
    'Edit caption',
    'Pick a photo',
  ])
  await first.dragTo(page.locator('#done .card'), {
    targetPosition: {
      x: 30,
      y: 5,
    },
  })
  await expect(page.locator('#done .card')).toHaveText([
    'Pick a photo',
    'Choose layout',
  ])
  await expect(page.locator('#ghost')).toBeHidden()
  await expect(page.locator('.source,.active,.before,.append')).toHaveCount(0)
})

test('moves and resizes the image selection and exports the selected pixels', async ({
  page,
}) => {
  const frame = page.locator('#selection')
  const save = page.locator('#save')

  await expect(save).toHaveAttribute('href', /^data:image\/png/)
  const original = await save.getAttribute('href')

  await frame.scrollIntoViewIfNeeded()
  const box = await getBoundingBox(frame)

  const x = box.x + box.width / 2
  const y = box.y + box.height / 2

  await dragWithMouse(page, [x, y], [x + 28, y], 3)
  await expect(save).not.toHaveAttribute('href', original!)
  await expect(page.locator('#dimensions')).toHaveText('480 × 320 px')
  const moved = await getBoundingBox(frame)

  const right = moved.x + moved.width - 4

  await dragWithMouse(page, [right, y], [right - 32, y], 3)
  const result = await save.evaluate(async link => {
    const image = new Image()

    image.src = link.getAttribute('href')!
    await image.decode()

    return [image.naturalWidth, image.naturalHeight]
  })

  expect(result[0]).toBeLessThan(480)
  expect(result[0]! / result[1]!).toBe(1.5)
  await expect(page.locator('#dimensions')).toHaveText(
    `${result.join(' × ')} px`,
  )
})
