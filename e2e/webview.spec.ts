import { existsSync } from 'node:fs'
import { expect, test } from './fixtures.ts'

const directory = '.artifacts/release/wechat-projects/webview'

test('runs the packed WebView page across cache restoration and teardown', async ({
  page,
  createGestureDriver,
}) => {
  test.skip(
    !existsSync(directory),
    'Run pnpm run test to build packed examples',
  )
  await page.route('https://webview.test/**', route => {
    const file = route.request().url().endsWith('/index.js')
      ? 'index.js'
      : 'index.html'

    return route.fulfill({
      path: `${directory}/${file}`,
    })
  })
  await page.goto('https://webview.test/')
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
