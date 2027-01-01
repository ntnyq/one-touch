import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

test.use({
  reducedMotion: 'reduce',
})

async function checkWidth(page: Page) {
  const overflow = await page
    .locator('html, .reference-index, .vp-doc, .vp-doc table, .vp-doc pre')
    .evaluateAll(elements =>
      elements
        .filter(element => element.scrollWidth > element.clientWidth + 1)
        .map(element => element.outerHTML.slice(0, 120)),
    )

  expect(overflow).toEqual([])
}

async function checkAccessibility(page: Page, selector: string) {
  const { violations } = await new AxeBuilder({
    page,
  })
    .include(selector)
    .analyze()

  expect(
    violations.map(({ id, nodes }) => [id, nodes[0]?.failureSummary]),
  ).toEqual([])
}

for (const locale of [
  {
    prefix: '',
    scheme: 'light',
    width: 320,
    legacy: 'entry-points',
    clear: 'Clear filter',
  },
  {
    prefix: '/zh',
    scheme: 'dark',
    width: 375,
    legacy: '公开入口',
    clear: '清除筛选',
  },
] as const) {
  test(`filters packages and resets sidebar groups in ${locale.scheme} mode`, async ({
    page,
  }) => {
    const base = `${locale.prefix}/packages/`
    const sidebar = page.locator('.VPSidebar')
    const collapsed = sidebar.locator('button[aria-expanded="false"]')
    const index = page.locator('.package-index')
    const search = index.getByRole('searchbox')

    await page.setViewportSize({
      width: locale.width,
      height: 760,
    })
    await page.emulateMedia({
      colorScheme: locale.scheme,
    })
    await page.goto(base)
    await expect(collapsed).toHaveCount(4)
    await checkWidth(page)
    await checkAccessibility(page, '.package-index')
    await search.fill('no-such-package')
    await expect(index.getByRole('status')).toBeVisible()
    await search.press('Escape')
    await expect(search).toHaveValue('')
    await search.fill('integrations vue')
    const results = index.locator('h3 a')

    await expect(results).toHaveText(['@one-touch/vue'])
    await results.tap()
    await expect(sidebar.locator('a[aria-current="page"]')).toHaveAttribute(
      'href',
      `${base}vue`,
    )
    await expect(collapsed).toHaveCount(3)
    await page.locator('.VPLocalNav .menu').tap()
    await sidebar.locator(`a[href="${base}"]`).tap()
    await expect(index).toBeVisible()
    await expect(collapsed).toHaveCount(4)
  })

  test(`filters and opens API entries on mobile in ${locale.scheme} mode`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: locale.width,
      height: 760,
    })
    await page.emulateMedia({
      colorScheme: locale.scheme,
    })
    await page.goto(`${locale.prefix}/api/`)
    const search = page.getByRole('searchbox')
    const results = page.locator('.api-index li a')

    await expect(page.locator('html.dark')).toHaveCount(
      locale.scheme === 'dark' ? 1 : 0,
    )
    await checkWidth(page)
    await search.fill('no-such-gesture')
    await expect(page.locator('.api-index [role="status"]')).toBeVisible()
    await page
      .getByRole('button', {
        name: locale.clear,
      })
      .tap()
    await expect(search).toBeFocused()
    await expect(search).toHaveValue('')
    await search.fill('createPan() one-touch/recognizers')
    await expect(results).toHaveText(['createPan()'])
    await checkAccessibility(page, '.api-index')
    await results.tap()
    await expect(page).toHaveURL(
      new RegExp(`${locale.prefix}/api/recognizers-pan#create-pan$`),
    )
    await expect(page.locator('#create-pan')).toBeInViewport()
    await expect(page.locator('.vp-doc button.copy').first()).toHaveCSS(
      'opacity',
      '1',
    )
    await checkWidth(page)
    await checkAccessibility(page, '.vp-doc')

    await page.goto(`${locale.prefix}/api/core#gesture-frame`)
    await expect(page.locator('#gesture-frame')).toBeInViewport()
    await checkWidth(page)
  })

  test(`retains legacy API links for ${locale.legacy}`, async ({ page }) => {
    for (const extension of ['.html', '']) {
      await page.goto(
        `${locale.prefix}/guide/api${extension}#${encodeURIComponent(locale.legacy)}`,
      )
      await expect(page.locator(`#${locale.legacy}`)).toBeInViewport()
      await checkWidth(page)
    }

    await page
      .locator('.vp-doc table a[href$="/recognizers-pan#create-pan"]')
      .first()
      .click()
    await expect(page.locator('#create-pan')).toBeInViewport()
  })
}

test('keeps the desktop outline and active anchor when switching themes', async ({
  page,
}) => {
  await page.setViewportSize({
    width: 1440,
    height: 900,
  })
  await page.goto('/api/recognizers-pan')
  await page.locator('.VPDocAsideOutline a[href="#create-swipe"]').click()
  await expect(page.locator('#create-swipe')).toBeInViewport()
  await page.locator('.VPSwitchAppearance:visible').click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(page.locator('#create-swipe')).toBeInViewport()
  await expect(page).toHaveURL(/#create-swipe$/)
})
