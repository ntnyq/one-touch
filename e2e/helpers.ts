import type { Locator, Page } from '@playwright/test'
import { expect } from './fixtures.ts'

export async function getBoundingBox(locator: Locator) {
  const box = await locator.boundingBox()

  if (!box) {
    throw new Error(`Missing bounding box for ${locator.toString()}`)
  }

  return box
}

type MousePoint = [x: number, y: number]

export async function dragWithMouse(
  page: Page,
  [startX, startY]: MousePoint,
  [endX, endY]: MousePoint,
  steps: number,
) {
  await page.mouse.move(startX, startY)
  await page.mouse.down()

  try {
    await page.mouse.move(endX, endY, {
      steps,
    })
  } finally {
    await page.mouse.up()
  }
}

export async function openPlayground(page: Page) {
  await page.goto('/guide/playground.html')
  await expect(page.locator('.preview')).toHaveCSS('touch-action', 'none')
}

export async function selectPlaygroundScene(page: Page, name: string) {
  const lab = page.locator('.touch-lab')
  const target = {
    name,
    exact: true,
  }
  const shortcut = lab.getByRole('toolbar').getByRole('button', target)

  if (await shortcut.isVisible()) {
    if ((await shortcut.getAttribute('aria-pressed')) !== 'true') {
      await shortcut.click()
    }

    return
  }

  await lab.locator('.directory-trigger').click()
  await lab.getByRole('dialog').getByRole('button', target).click()
  await expect(
    lab.getByRole('heading', {
      level: 1,
    }),
  ).toHaveText(name)
}
