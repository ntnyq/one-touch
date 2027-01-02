import { readFile } from 'node:fs/promises'
import type { Locator } from '@playwright/test'
import { runGeneratedGestureTests } from '../scripts/runGenerated.ts'
import { expect, test } from './fixtures.ts'
import { openPlayground, selectPlaygroundScene } from './helpers.ts'

async function downloadText(trigger: Locator) {
  const pending = trigger.page().waitForEvent('download')

  await trigger.click()
  const download = await pending

  return readFile(await download.path(), 'utf8')
}

async function loadRecordingJson(inspector: Locator, value: string) {
  if (!(await inspector.getByRole('textbox').isVisible())) {
    await inspector
      .getByText('Import JSON', {
        exact: true,
      })
      .click()
  }

  await inspector
    .getByRole('textbox', {
      name: 'Recording JSON',
    })
    .fill(value)
  await clickLoadRecording(inspector)
}

async function clickLoadRecording(inspector: Locator) {
  await inspector
    .getByText('Load', {
      exact: true,
    })
    .click()
}

test.beforeEach(async ({ page }) => {
  await openPlayground(page)
})

test('zooms around a double tap and resets on remount', async ({
  page,
  createGestureDriver,
}) => {
  const driver = await createGestureDriver(page.locator('.preview'))
  const output = page.locator('.tools output')
  const point = {
    x: 100,
    y: 100,
  }

  // Keep the recognition timer aligned with the driver during browser round trips.
  await page.clock.install({
    time: new Date('2026-01-01T00:00:00Z'),
  })
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
  await driver.tap(point)
  await driver.advance(60)
  await page.clock.runFor(60)
  await driver.tap(point)
  await page.clock.resume()
  await expect(output).toHaveText('200%')
  await page
    .getByRole('button', {
      name: 'Reset',
      exact: true,
    })
    .click()
  await expect(output).toHaveText('100%')
})

test('changes the carousel by one slide and rolls back cancellation', async ({
  page,
  createGestureDriver,
}) => {
  await selectPlaygroundScene(page, 'Carousel')
  const slider = page.locator('.carousel')

  await expect(slider).toHaveCSS('touch-action', 'pan-y')
  const driver = await createGestureDriver(slider)
  const output = page.locator('.tools output')

  await driver.drag({
    from: {
      x: 260,
      y: 100,
    },
    to: {
      x: 45,
      y: 100,
    },
    steps: 6,
    duration: 180,
  })
  await expect(output).toContainText('2 /')
  await driver.press({
    x: 250,
    y: 100,
  })
  await driver.move({
    x: 50,
    y: 100,
  })
  await expect(page.locator('.stage')).toContainClass('is-dragging')
  await driver.cancel()
  await expect(page.locator('.stage')).not.toContainClass('is-dragging')
  await expect(output).toContainText('2 /')
})

test('steps through traces, imports previous results and downloads a regression', async ({
  page,
}) => {
  const inspector = page.locator('.inspect')

  await selectPlaygroundScene(page, 'Recording replay')
  await page
    .getByText('Try a sample drag', {
      exact: true,
    })
    .click()
  await page.getByText('View full data').click()
  await expect(inspector.locator('.results article').first()).toContainText(
    'panStart',
  )
  await inspector
    .getByRole('button', {
      name: 'Next',
    })
    .click()
  await expect(inspector.locator('.results article').last()).toContainText(
    'panStart',
  )
  await inspector
    .getByRole('button', {
      name: 'First difference',
    })
    .click()
  await expect(inspector).toContainText('3 / 6')
  const reference = await downloadText(inspector.getByText('Export JSON'))

  await loadRecordingJson(inspector, reference)
  await expect(inspector).toContainText('Identical events')
  expect(reference).toContain('"matrix"')
  expect(reference).toContain('"velocity"')
  const altered = reference.replace('"matrix":[1,', '"matrix":[2,')

  await loadRecordingJson(inspector, altered)
  await expect(inspector.locator('.changed').first()).toContainText(
    /Changed field\s*matrix/,
  )
  await expect(inspector).toContainText('First difference at frame 1')
  const generated = await downloadText(inspector.getByText('Save Vitest'))

  runGeneratedGestureTests([generated])
  const old: unknown = JSON.parse(reference)

  if (
    old === null
    || typeof old !== 'object'
    || !('details' in old)
    || !('policy' in old)
  ) {
    throw new Error('Expected exported inspector settings')
  }

  Reflect.deleteProperty(old, 'details')
  Reflect.deleteProperty(old, 'policy')
  await loadRecordingJson(inspector, JSON.stringify(old))
  await expect(inspector).toContainText('Identical events')
  await loadRecordingJson(
    inspector,
    JSON.stringify({
      ...old,
      policy: {
        mode: 'invalid',
      },
    }),
  )
  await expect(inspector).toContainText('Check the recording format')
  await loadRecordingJson(inspector, reference)
  await expect(inspector).not.toContainText('Check the recording format')
})

test('rejects recordings above the frame limit', async ({ page }) => {
  const inspector = page.locator('.inspect')

  await selectPlaygroundScene(page, 'Recording replay')
  await page.getByText('Import JSON').click()
  // Build the large fixture in the page to avoid editing 4 MB of text in Firefox.
  await inspector
    .getByRole('textbox', {
      name: 'Recording JSON',
    })
    .evaluate((input: HTMLInputElement) => {
      const frame = {
        type: 'start',
        timeStamp: 0,
        points: [
          {
            id: 1,
            x: 0,
            y: 0,
          },
        ],
        changedPoints: [],
      }

      const value = JSON.stringify({
        version: 1,
        frames: Array.from(
          {
            length: 50001,
          },
          () => frame,
        ),
      })

      Object.assign(input, {
        value,
      })
      input.dispatchEvent(
        new Event('input', {
          bubbles: true,
        }),
      )
    })
  await clickLoadRecording(inspector)
  await expect(inspector).toContainText('Check the recording format')
})

test('compares a custom recognizer against the preset and retains its policy', async ({
  page,
}) => {
  const inspector = page.locator('.inspect')

  await selectPlaygroundScene(page, 'Recording replay')
  await page
    .getByText('Try a sample drag', {
      exact: true,
    })
    .click()
  await page.getByText('View full data').click()

  for (const title of ['Recognizers', 'Rule', 'Custom plugin']) {
    await inspector
      .locator('summary')
      .filter({
        hasText: title,
      })
      .click()
  }

  await inspector
    .getByRole('checkbox', {
      name: 'travel',
      exact: true,
    })
    .check()
  await inspector
    .getByLabel('Rule', {
      exact: true,
    })
    .selectOption('race')
  await inspector
    .getByLabel('First', {
      exact: true,
    })
    .selectOption('travel')
  await inspector
    .getByLabel('Second', {
      exact: true,
    })
    .selectOption('pan')
  await inspector.getByLabel('travel.distance').fill('5')
  await inspector
    .getByRole('button', {
      name: 'Back',
      exact: true,
    })
    .click()
  await expect(inspector.locator('article').last()).toContainText('travel')
  const json = await downloadText(inspector.getByText('Export JSON'))

  await inspector
    .getByRole('checkbox', {
      name: 'travel',
      exact: true,
    })
    .uncheck()
  await loadRecordingJson(inspector, json)
  await expect(inspector).toContainText('Identical events')
  await expect(
    inspector.getByRole('checkbox', {
      name: 'travel',
      exact: true,
    }),
  ).toBeChecked()
})

test('rolls back an interrupted swipe and requires explicit deletion', async ({
  page,
  createGestureDriver,
}) => {
  await selectPlaygroundScene(page, 'Swipe to delete')
  const rows = page.locator('.slide-row')
  const count = await rows.count()
  const row = rows.first()
  const driver = await createGestureDriver(row.locator('.row-content'))

  await driver.press({
    x: 180,
    y: 32,
  })
  await driver.move({
    x: 75,
    y: 32,
  })
  await expect(row).toContainClass('is-dragging')
  await driver.cancel()
  await expect(row).not.toContainClass('is-dragging')
  await expect(row.locator('.delete')).toBeDisabled()
  await expect(row.locator('.front')).toHaveCSS(
    'transform',
    'matrix(1, 0, 0, 1, 0, 0)',
  )
  await expect(rows).toHaveCount(count)

  await row
    .getByRole('button', {
      name: 'Actions for Alpine lake',
    })
    .click()
  await row
    .getByRole('button', {
      name: 'Delete',
    })
    .click()
  await expect(rows).toHaveCount(count - 1)
  await page
    .getByRole('button', {
      name: 'Undo delete',
    })
    .click()
  await expect(rows).toHaveCount(count)
  await expect(rows.first()).toContainText('Alpine lake')
})

test('uses the VitePress locale for scene controls and inspector messages', async ({
  page,
}) => {
  await page.goto('/zh/guide/playground.html')
  const lab = page.locator('.touch-lab')

  await expect(
    lab.getByRole('button', {
      name: '放大',
    }),
  ).toBeEnabled()
  await selectPlaygroundScene(page, '滑动删除')
  await expect(
    lab.getByRole('button', {
      name: '操作 雪山湖畔',
    }),
  ).toBeVisible()
  await selectPlaygroundScene(page, '录制回放')
  await lab.getByText('导入 JSON').click()
  await lab
    .getByRole('textbox', {
      name: '录制 JSON',
    })
    .fill('{')
  await lab
    .getByRole('button', {
      name: '载入',
    })
    .click()
  await expect(lab.getByRole('alert')).toContainText('录制或对比文件无效')
})

test('cancels pending drags on blur and visibility changes', async ({
  page,
  createGestureDriver,
}) => {
  await selectPlaygroundScene(page, 'Carousel')
  const driver = await createGestureDriver(page.locator('.carousel'))
  const stage = page.locator('.stage')

  for (const event of ['blur', 'visibilitychange']) {
    await driver.press({
      x: 250,
      y: 100,
    })
    await driver.move({
      x: 50,
      y: 100,
    })
    await expect(stage).toContainClass('is-dragging')
    await page.evaluate(type => {
      const target = type === 'blur' ? window : document

      target.dispatchEvent(new Event(type))
    }, event)
    await expect(stage).not.toContainClass('is-dragging')
    await expect(page.locator('.tools output')).toContainText('1 /')
    await driver.cancel()
  }
})

test('shows live motion and failed recognizers', async ({
  page,
  createGestureDriver,
}) => {
  const panel = page.locator('.live')

  await selectPlaygroundScene(page, 'Live gestures')
  await page
    .locator('.inspect summary')
    .filter({
      hasText: 'Rule',
    })
    .click()
  await page
    .getByLabel('Rule', {
      exact: true,
    })
    .selectOption('race')
  // WebKit may dispatch a layout-induced mouse move with pointer ID 1.
  const id = 2
  const driver = await createGestureDriver(panel.locator('.live-surface'))

  await driver.press({
    id,
    x: 50,
    y: 60,
  })
  await driver.move({
    id,
    x: 150,
    y: 60,
  })
  await expect(panel).toContainText('right')
  await expect(panel).toContainText('Winner pan')
  await expect(panel).toContainText('Lost competition')
  await expect(
    panel.locator('span').filter({
      hasText: /^pan$/,
    }),
  ).toBeVisible()
  await driver.release(id)
  await driver.tap({
    id,
    x: 50,
    y: 60,
  })
  await expect(panel).toContainText('Pan threshold not reached')
  await expect(panel).toContainText('Contacts 0')
  await driver.advance(400)
  await driver.press({
    id,
    x: 40,
    y: 50,
  })
  await driver.advance(600)
  await expect(
    panel.locator('span').filter({
      hasText: /^longPress$/,
    }),
  ).toBeVisible()
  await driver.release(id)
})

test('navigates scenes and controls the preview, carousel and drawer by keyboard', async ({
  page,
}) => {
  await page.setViewportSize({
    width: 1280,
    height: 820,
  })
  const toolbar = page.locator('.touch-lab [role=toolbar]')
  const preview = page.locator('.preview')
  const output = page.locator('.tools output')

  await toolbar.locator('[aria-pressed=true]').focus()
  await page.keyboard.press('Tab')
  await expect(preview).toBeFocused()
  await page.keyboard.press('=')
  await expect(output).toHaveText('150%')
  await page.keyboard.press('ArrowRight')
  await expect(preview.locator('img')).toHaveAttribute(
    'style',
    /translate\(32px/,
  )
  await page.keyboard.press('0')
  await expect(output).toHaveText('100%')
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('ArrowRight')
  await expect(toolbar.locator('[aria-pressed=true]')).toHaveText('Carousel')
  await page.keyboard.press('Tab')
  await expect(page.locator('.carousel')).toBeFocused()
  await page.keyboard.press('End')
  await expect(output).toContainText('3 / 3')
  await page.keyboard.press('ArrowRight')
  await expect(output).toContainText('3 / 3')
  await page.keyboard.press('Home')
  await expect(output).toContainText('1 / 3')
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Tab')
  const drawer = page.locator('[aria-controls=drawer-details]')

  await expect(drawer).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(drawer).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(drawer).toHaveAttribute('aria-expanded', 'false')
  await expect(drawer).toBeFocused()
})

test('restores focus when closing, deleting and undoing saved images', async ({
  page,
}) => {
  await page.setViewportSize({
    width: 1280,
    height: 820,
  })
  await page.locator('.touch-lab [role=toolbar] [aria-pressed=true]').focus()
  await page.keyboard.press('End')
  await expect(page.locator('.capture-surface')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.live-surface')).toBeVisible()
  await selectPlaygroundScene(page, 'Swipe to delete')
  await page.locator('.touch-lab [role=toolbar] [aria-pressed=true]').focus()
  const rows = page.locator('.slide-row')
  const actions = rows.first().locator('[aria-expanded]')

  await page.keyboard.press('Tab')
  await expect(actions).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(rows.first().locator('.delete')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(actions).toBeFocused()
  await expect(actions).toHaveAttribute('aria-expanded', 'false')

  for (const count of [2, 1, 0]) {
    await expect(actions).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(rows).toHaveCount(count)
  }

  await expect(page.locator('.stage header button')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(actions).toBeFocused()
  await expect(page.locator('.stage [role=status]')).toContainText(
    'Restored Northern lights',
  )
})

test('drives live contacts and loads recordings from the keyboard', async ({
  page,
}) => {
  const surface = page.locator('.live-surface')
  const panel = page.locator('.live')
  const input = page.getByRole('textbox', {
    name: 'Recording JSON',
  })

  await selectPlaygroundScene(page, 'Live gestures')
  await surface.focus()
  await page.keyboard.down('Space')
  await page.keyboard.press('ArrowRight')
  await expect(panel).toContainText('right')
  await page.keyboard.up('Space')
  await expect(panel).toContainText('Contacts 0')
  await page.keyboard.down('Space')
  await page.keyboard.press('Escape')
  await page.keyboard.up('Space')
  await expect(panel).toContainText('Gesture cancelled')
  await page.keyboard.down('Space')
  await page.locator('.directory-trigger').focus()
  await page.keyboard.up('Space')
  await expect(panel).toContainText('Contacts 0')
  await selectPlaygroundScene(page, 'Recording replay')
  await page.getByText('Import JSON').click()
  await input.fill('{')
  await input.press('Enter')
  await expect(input).toHaveAttribute('aria-invalid', 'true')
  await input.fill('')
  await input.press('Enter')
  await expect(input).toBeHidden()
  await expect(
    page.getByRole('slider', {
      name: 'Frame',
    }),
  ).toHaveAttribute('aria-valuetext', /^1 \/ /)
})

test('captures a drag, replays it and resets edited thresholds', async ({
  page,
  createGestureDriver,
}) => {
  await selectPlaygroundScene(page, 'Recording replay')
  const surface = page.locator('.capture-surface')
  const driver = await createGestureDriver(surface)

  await driver.press({
    x: 42,
    y: 50,
  })
  await driver.advance(100)
  await driver.move({
    x: 60,
    y: 50,
  })
  await driver.advance(100)
  await driver.release()
  await expect(page.locator('.difference')).toContainText('Identical events')
  const distance = page.getByRole('spinbutton', {
    name: 'Pan distance',
  })

  await distance.fill('30')
  await distance.press('Enter')
  await page
    .getByRole('button', {
      name: 'First difference',
    })
    .click()
  await expect(page.locator('.difference')).toContainText('18 px')
  await page
    .getByRole('button', {
      name: 'Reset',
      exact: true,
    })
    .click()
  await expect(distance).toHaveValue('8')
  await expect(page.locator('.difference')).toContainText('Identical events')
  await page.getByLabel('Playback speed').selectOption('2')
  await page
    .getByRole('button', {
      name: 'Play',
      exact: true,
    })
    .click()
  await expect(
    page.getByRole('button', {
      name: 'Next',
      exact: true,
    }),
  ).toBeDisabled()
})

test('keeps the preview covered when the stage shrinks after a pinch and one-finger pan', async ({
  page,
  createGestureDriver,
}) => {
  const surface = page.locator('.preview')
  const driver = await createGestureDriver(surface)
  const output = page.locator('.tools output')

  await driver.press([
    {
      id: 1,
      x: 80,
      y: 110,
    },
    {
      id: 2,
      x: 140,
      y: 110,
    },
  ])
  await driver.move({
    id: 2,
    x: 200,
    y: 110,
  })
  await expect(output).toHaveText('200%')
  await driver.release(2)
  await driver.move({
    id: 1,
    x: 300,
    y: 110,
  })
  await driver.advance(200)
  await driver.release()
  const leftEdgeError = () =>
    surface.evaluate(el => {
      const image = el.querySelector('img')!

      return Math.abs(
        image.getBoundingClientRect().left - el.getBoundingClientRect().left,
      )
    })

  await expect.poll(leftEdgeError).toBeLessThan(0.5)
  await page.setViewportSize({
    width: 320,
    height: 760,
  })
  await expect.poll(leftEdgeError).toBeLessThan(0.5)
  await expect(output).toHaveText('200%')
})
