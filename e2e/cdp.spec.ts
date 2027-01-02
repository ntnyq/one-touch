import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
import type { Locator } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import { openPlayground, selectPlaygroundScene } from './helpers.ts'

async function scrollToCenter(locator: Locator) {
  await locator.evaluate(el =>
    el.scrollIntoView({
      block: 'center',
    }),
  )
}

test('captures a trusted pointer outside the H5 surface', async ({
  page,
  createGestureDriver,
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
  const driver = await createGestureDriver(surface)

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
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Swipe to delete')
  const row = page.locator('.slide-row').first()
  const content = row.locator('.row-content')

  await expect(content).toHaveCSS('touch-action', 'pan-y pinch-zoom')
  // Guarantee scroll room independently of the length of the guide.
  await page.addStyleTag({
    content: 'body { padding-bottom: 120vh !important }',
  })
  await scrollToCenter(content)
  await content.evaluate(el =>
    el.addEventListener('pointercancel', () =>
      el.setAttribute('data-cancelled', 'yes'),
    ),
  )
  const driver = await createGestureDriver(content)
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
  createGestureDriver,
}) => {
  await page.goto('/examples/h5/')
  const surface = page.locator('#surface')
  const first = await createGestureDriver(surface)
  const second = await createGestureDriver(surface)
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
    createGestureDriver,
  }) => {
    await openPlayground(page)
    await selectPlaygroundScene(page, scene)
    const content = page.locator(selector).first()

    await expect(content).toHaveCSS('touch-action', action)
    await scrollToCenter(content)
    const driver = await createGestureDriver(content)
    const getVisualViewportScale = () =>
      page.evaluate(() => window.visualViewport?.scale ?? 1)
    const before = await getVisualViewportScale()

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
      await expect.poll(getVisualViewportScale).toBeGreaterThan(before)
      await expect(
        page.locator('.slide-row').first().locator('.delete'),
      ).toBeDisabled()
    } else {
      await page.evaluate(async () => {
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
      })
      expect(await getVisualViewportScale()).toBe(before)
    }
  })
}

test('keeps drawer drags separate from horizontal scrolling', async ({
  page,
  createGestureDriver,
}) => {
  await openPlayground(page)
  await selectPlaygroundScene(page, 'Drawer')
  const handle = page.locator('.drawer-handle')
  const stage = page.locator('.stage')
  const toggle = stage.locator('[aria-expanded]')

  await expect(handle).toHaveCSS('touch-action', 'pan-x pinch-zoom')
  await page.addStyleTag({
    content:
      '.stage {overflow-x:auto!important} .stage::after {content:"";display:block;width:200%;height:1px}',
  })
  await scrollToCenter(stage)
  const driver = await createGestureDriver(handle)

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
  createGestureDriver,
}) => {
  await page.goto('/examples/h5/')
  await page.addScriptTag({
    type: 'module',
    content: `
      import { mountPressButton } from '/examples/h5/scroll.ts'
      document.body.style.paddingBottom = '150vh'
      const button = document.createElement('button')
      button.style.cssText = 'display:block;width:220px;height:80px'
      document.body.prepend(button)
      window.addEventListener('pagehide', mountPressButton(button), { once: true })
    `,
  })
  const button = page.locator('[data-press]')

  await expect(button).toHaveCSS('touch-action', 'auto')
  await scrollToCenter(button)
  const driver = await createGestureDriver(button)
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

test('updates computed scrolling inside a nested container and restores priority', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/examples/h5/')
  await page.evaluate(
    url => import(url),
    `./@fs/${import.meta.dirname}/nativeBehavior.ts`,
  )
  const surface = page.locator('#native-surface')
  const driver = await createGestureDriver(surface)
  const scroll = () => surface.evaluate(el => el.parentElement?.scrollTop)
  const drag = () =>
    driver.drag({
      from: {
        x: 100,
        y: 190,
      },
      to: {
        x: 100,
        y: 55,
      },
      duration: 250,
    })

  await surface.dispatchEvent('vertical')
  await expect(surface).toHaveCSS('touch-action', 'pan-x pinch-zoom')
  await drag()
  expect(await scroll()).toBe(0)
  await surface.dispatchEvent('horizontal')
  await expect(surface).toHaveCSS('touch-action', 'pan-y pinch-zoom')
  await drag()
  await expect.poll(scroll).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  await surface.dispatchEvent('detach')
  await expect(surface).toHaveCSS('touch-action', 'pan-x')
  expect(
    await surface.evaluate(el => el.style.getPropertyPriority('touch-action')),
  ).toBe('important')
})

for (const scene of ['preview', 'map', 'track']) {
  test(`coordinates computed viewport zoom on ${scene}`, async ({
    page,
    createGestureDriver,
  }) => {
    await page.goto('/examples/h5/')
    await page.evaluate(
      url => import(url),
      `./@fs/${import.meta.dirname}/nativeBehavior.ts`,
    )
    const surface = page.locator('#native-surface')

    if (scene !== 'track') {
      await surface.dispatchEvent(scene)
    }

    await expect(surface).toHaveCSS(
      'touch-action',
      scene === 'track' ? 'pan-y pinch-zoom' : 'none',
    )
    const driver = await createGestureDriver(surface)
    const scale = () => page.evaluate(() => window.visualViewport?.scale ?? 1)
    const before = await scale()

    await driver.press([
      {
        id: 1,
        x: 110,
        y: 100,
      },
      {
        id: 2,
        x: 150,
        y: 100,
      },
    ])

    for (let i = 1; i <= 8; i++) {
      await driver.move({
        id: 1,
        x: 110 - i * 10,
        y: 100,
      })
      await driver.move({
        id: 2,
        x: 150 + i * 10,
        y: 100,
      })
      await driver.advance(20)
    }

    await driver.release()

    if (scene === 'track') {
      await expect.poll(scale).toBeGreaterThan(before)
    } else {
      await expect(surface).toHaveAttribute('data-zoom', scene)
      expect(await scale()).toBe(before)
    }
  })
}
