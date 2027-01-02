import { existsSync } from 'node:fs'
import { expect, test } from './fixtures.ts'

const packed = '.artifacts/release/wechat-projects/webview'
const directory = existsSync(packed) ? packed : 'examples/wechat/dist/webview'

test.beforeEach(async ({ page }) => {
  await page.route('https://webview.test/**', route => {
    const file = route.request().url().endsWith('/index.js')
      ? 'index.js'
      : 'index.html'

    return route.fulfill({
      path: `${directory}/${file}`,
    })
  })
  await page.goto('https://webview.test/')
  await expect(page.locator('#surface')).toHaveCSS('touch-action', 'none')
})

test('runs the generated WebView page across cache restoration and teardown', async ({
  page,
  createGestureDriver,
}) => {
  const surface = page.locator('#surface')
  const output = page.locator('output')
  const driver = await createGestureDriver(surface)
  const tap = (x: number) =>
    driver.tap({
      x,
      y: 55,
    })

  await tap(90)
  await expect(output).toHaveText('Tap (90, 55)')
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent('pagehide', {
        persisted: true,
      }),
    ),
  )
  await tap(130)
  await expect(output).toHaveText('Tap (130, 55)')
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pagehide')),
  )
  await tap(170)
  await expect(output).toHaveText('Tap (130, 55)')
})

test('reports pen samples and accepts a tap after pen cancellation', async ({
  page,
  createGestureDriver,
}) => {
  const surface = page.locator('#surface')
  const pen = {
    pointerId: 42,
    pointerType: 'pen',
    pressure: 0.5,
    twist: 90,
    buttons: 1,
  }

  await surface.dispatchEvent('pointerdown', pen)
  await expect(page.locator('output')).toHaveText(/^Pen 0\.5 · .* · 90°$/)
  await surface.dispatchEvent('pointercancel', pen)
  const driver = await createGestureDriver(surface)

  await driver.tap({
    x: 50,
    y: 60,
  })
  await expect(page.locator('output')).toHaveText('Tap (50, 60)')
})

test('limits menu suppression to the press surface and clears pending holds on hide', async ({
  page,
  createGestureDriver,
}) => {
  const press = page.locator('#press')
  const menuAllowed = (selector: string) =>
    page.locator(selector).evaluate(el =>
      el.dispatchEvent(
        new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
        }),
      ),
    )

  await press.scrollIntoViewIfNeeded()
  const driver = await createGestureDriver(press)
  const point = {
    x: 70,
    y: 45,
  }

  await driver.press(point)
  await expect(press).toHaveText('Long press')
  expect(await menuAllowed('#press')).toBe(false)
  expect(await menuAllowed('h2')).toBe(true)
  await driver.release()
  await expect(press).toHaveText('Long press')
  await driver.tap(point)
  await expect(press).toHaveText('Tap')
  await driver.press(point)
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent('pagehide', {
        persisted: true,
      }),
    ),
  )
  await driver.advance(600)
  await driver.release()
  await expect(press).toHaveText('Tap')
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pagehide')),
  )
  expect(await menuAllowed('#press')).toBe(true)
})

test('cancels pending holds on visibility loss without page navigation', async ({
  page,
  createGestureDriver,
}) => {
  const press = page.locator('#press')

  await press.scrollIntoViewIfNeeded()
  const driver = await createGestureDriver(press)
  const point = {
    x: 70,
    y: 45,
  }

  await driver.tap(point)
  await driver.press(point)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    })
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await driver.advance(600)
  await driver.release()
  await expect(press).toHaveText('Tap')
  await driver.press(point)
  await expect(press).toHaveText('Long press')
  await driver.release()
})

test('tracks horizontal drags and allows trusted vertical scrolling', async ({
  page,
  mode,
  createGestureDriver,
}) => {
  const press = page.locator('#press')

  await press.evaluate(el =>
    el.scrollIntoView({
      block: 'end',
    }),
  )
  const before = await page.evaluate(() => window.scrollY)
  const driver = await createGestureDriver(press)

  await driver.drag({
    from: {
      x: 40,
      y: 50,
    },
    to: {
      x: 130,
      y: 50,
    },
    duration: 160,
  })
  await expect(press).toHaveText('Pan (90, 0)')
  expect(await page.evaluate(() => window.scrollY)).toBe(before)

  if (mode !== 'cdp') {
    return
  }

  await driver.drag({
    from: {
      x: 80,
      y: 80,
    },
    to: {
      x: 80,
      y: -70,
    },
    duration: 240,
  })
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(before)
  await driver.advance(600)
  await expect(press).toHaveText(/^(Pan \(90, 0\)|Cancelled)$/)
})
