import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
import { expect, test } from './fixtures.ts'

test('captures a trusted pointer outside the H5 surface', async ({
  page,
  drive,
}) => {
  await page.goto('/examples/h5/')
  const surface = page.locator('#surface')

  await page.addStyleTag({
    content: 'body { padding-bottom: 120vh !important }',
  })
  await surface.evaluate(el => {
    el.addEventListener('gotpointercapture', () =>
      el.setAttribute('data-capture', 'held'),
    )
    el.addEventListener('lostpointercapture', () =>
      el.setAttribute('data-capture', 'released'),
    )
  })
  const driver = await drive(surface)

  await driver.press({
    x: 60,
    y: 60,
  })
  await driver.move({
    x: 60,
    y: -35,
  })
  await expect(surface).toHaveAttribute('data-capture', 'held')
  await expect(page.locator('output')).toHaveText(/-95\.00/)
  await driver.release()
  await expect(surface).toHaveAttribute('data-capture', 'released')
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('pan-y preserves vertical scrolling while a horizontal swipe reveals Delete', async ({
  page,
  drive,
}) => {
  await page.goto('/guide/playground.html')
  await expect(page.locator('.preview')).toHaveCSS('touch-action', 'none')
  await page
    .getByRole('button', {
      name: 'Swipe to delete',
    })
    .click()
  const row = page.locator('.slide-row').first()
  const content = row.locator('.row-content')

  await expect(content).toHaveCSS('touch-action', 'pan-y')
  // Guarantee scroll room independently of the length of the guide.
  await page.addStyleTag({
    content: 'body { padding-bottom: 120vh !important }',
  })
  await content.evaluate(el =>
    el.scrollIntoView({
      block: 'center',
    }),
  )
  await content.evaluate(el =>
    el.addEventListener('pointercancel', () =>
      el.setAttribute('data-cancelled', 'yes'),
    ),
  )
  const driver = await drive(content)
  const before = await page.evaluate(() => window.scrollY)

  await driver.drag({
    from: {
      x: 200,
      y: 35,
    },
    to: {
      x: 60,
      y: 35,
    },
    duration: 200,
  })
  await expect(row.locator('.delete')).toBeEnabled()
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
  await expect(content).not.toHaveAttribute('data-cancelled', 'yes')
  await driver.drag({
    from: {
      x: 190,
      y: 35,
    },
    to: {
      x: 190,
      y: -120,
    },
    duration: 260,
  })
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(before)
  await expect(content).toHaveAttribute('data-cancelled', 'yes')
})

test('rejects Chromium contexts without touch support', async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: false,
  })

  try {
    await expect(
      createPlaywrightDriver(page.locator('body'), {
        mode: 'cdp',
      }),
    ).rejects.toThrow(/hasTouch/)
  } finally {
    await page.close()
  }
})

test('isolates active CDP contacts per page and releases ownership', async ({
  page,
  drive,
}) => {
  await page.goto('/examples/h5/')
  const surface = page.locator('#surface')
  const first = await drive(surface)
  const second = await drive(surface)
  const point = {
    x: 48,
    y: 60,
  }
  const pending = first.press(point)

  await expect(second.press(point)).rejects.toThrow(/Concurrent CDP/)
  await pending
  await expect(second.tap(point)).rejects.toThrow(/Concurrent CDP/)
  expect(second.points).toHaveLength(0)
  await first.release()
  await expect(page.locator('output')).toHaveText('Tap (48, 60)')
  await second.press(point)
  await second.reset()
  await first.press(point)
  await first.destroy()
  await second.tap(point)
})
