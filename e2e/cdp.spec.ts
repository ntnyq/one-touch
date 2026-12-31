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

  await expect(content).toHaveCSS('touch-action', 'pan-y pinch-zoom')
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

for (const [scene, selector, action, zoom] of [
  ['Carousel', '.carousel', 'pan-y', false],
  ['Swipe to delete', '.slide-row .row-content', 'pan-y pinch-zoom', true],
] as const) {
  test(`checks viewport zoom for horizontal pan in ${scene}`, async ({
    page,
    drive,
  }) => {
    await page.goto('/guide/playground.html')
    await expect(page.locator('.preview')).toHaveCSS('touch-action', 'none')
    await page
      .getByRole('button', {
        name: scene,
        exact: true,
      })
      .click()
    const content = page.locator(selector).first()

    await expect(content).toHaveCSS('touch-action', action)
    await content.evaluate(el =>
      el.scrollIntoView({
        block: 'center',
      }),
    )
    const driver = await drive(content)
    const scale = () => page.evaluate(() => window.visualViewport?.scale ?? 1)
    const before = await scale()

    await driver.press([
      {
        id: 1,
        x: 105,
        y: 32,
      },
      {
        id: 2,
        x: 145,
        y: 32,
      },
    ])

    for (let i = 1; i <= 8; i++) {
      await driver.move({
        id: 1,
        x: 105 - i * 10,
        y: 32,
      })
      await driver.move({
        id: 2,
        x: 145 + i * 10,
        y: 32,
      })
      await driver.advance(20)
    }

    await driver.release()

    if (zoom) {
      await expect.poll(scale).toBeGreaterThan(before)
      await expect(
        page.locator('.slide-row').first().locator('.delete'),
      ).toBeDisabled()
    } else {
      await page.evaluate(async () => {
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
      })
      expect(await scale()).toBe(before)
    }
  })
}

test('keeps drawer drags separate from horizontal scrolling', async ({
  page,
  drive,
}) => {
  await page.goto('/guide/playground.html')
  await expect(page.locator('.preview')).toHaveCSS('touch-action', 'none')
  await page
    .getByRole('button', {
      name: 'Drawer',
      exact: true,
    })
    .click()
  const handle = page.locator('.drawer-handle')
  const stage = page.locator('.stage')
  const toggle = stage.locator('[aria-expanded]')

  await expect(handle).toHaveCSS('touch-action', 'pan-x pinch-zoom')
  await page.addStyleTag({
    content:
      '.stage {overflow-x:auto!important} .stage::after {content:"";display:block;width:200%;height:1px}',
  })
  await stage.evaluate(el =>
    el.scrollIntoView({
      block: 'center',
    }),
  )
  const driver = await drive(handle)

  await driver.drag({
    from: {
      x: 120,
      y: 30,
    },
    to: {
      x: 120,
      y: -80,
    },
    duration: 240,
  })
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(await stage.evaluate(el => el.scrollLeft)).toBe(0)
  await handle.evaluate(async el => {
    await Promise.all(
      el.parentElement?.getAnimations().map(animation => animation.finished)
        ?? [],
    )
  })
  await driver.drag({
    from: {
      x: 190,
      y: 24,
    },
    to: {
      x: 40,
      y: 46,
    },
    duration: 240,
  })
  await expect
    .poll(() => stage.evaluate(el => el.scrollLeft))
    .toBeGreaterThan(0)
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
})

test('native scrolling cancels a button press without a late tap or hold', async ({
  page,
  drive,
}) => {
  await page.goto('/examples/h5/')
  await page.addScriptTag({
    type: 'module',
    content: `
      import { mountButton } from '/examples/h5/scroll.ts'
      document.body.style.paddingBottom = '150vh'
      const button = document.createElement('button')
      button.style.cssText = 'display:block;width:220px;height:80px'
      document.body.prepend(button)
      window.addEventListener('pagehide', mountButton(button), { once: true })
    `,
  })
  const button = page.locator('[data-press]')

  await expect(button).toHaveCSS('touch-action', 'auto')
  await button.evaluate(el =>
    el.scrollIntoView({
      block: 'center',
    }),
  )
  const driver = await drive(button)
  const origin = {
    x: 90,
    y: 55,
  }
  const before = await page.evaluate(() => window.scrollY)

  await driver.drag({
    from: origin,
    to: {
      x: 90,
      y: -85,
    },
    duration: 220,
  })
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(before)
  await expect(button).toHaveAttribute('data-press', 'cancel')
  await page.waitForTimeout(550)
  await expect(button).toHaveAttribute('data-press', 'cancel')
  await button.scrollIntoViewIfNeeded()
  await driver.tap(origin)
  await expect(button).toHaveAttribute('data-press', 'tap')
})
