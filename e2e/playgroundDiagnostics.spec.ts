import { expect, test } from './fixtures.ts'
import { getBoundingBox } from './helpers.ts'

test('matches the intent and signed velocity samples to their input frames', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=intent')
  const stage = page.locator('.stage')
  const values = stage.locator('.metrics b')

  await expect(stage.locator('.intent-info')).toContainText('Activation #3')
  await expect(values.first()).toHaveText('0.183')
  await expect(values.last()).toHaveText(/^-/)
  await stage
    .getByRole('button', {
      name: 'Pause before release',
    })
    .click()
  await expect(values.last()).toHaveText('0.000')
  await stage
    .getByRole('button', {
      name: 'Slow start',
    })
    .click()
  await expect(stage.locator('.intent-info')).toContainText('Activation #6')
  await stage
    .getByRole('button', {
      name: 'Diagonal',
    })
    .click()
  await expect(stage.locator('output')).toContainText('· y')
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page.getByLabel('Lock the first axis').check()
  await page.keyboard.press('Escape')
  await expect(stage.locator('output')).toContainText('· x')
  const driver = await createGestureDriver(stage.locator('.trace-pad svg'))

  await driver.press({
    x: 45,
    y: 70,
  })
  await driver.move({
    x: 136,
    y: 70,
  })
  await expect(stage.locator('.trace-pad')).toContainText('Recording')
  await expect(stage.locator('output')).toContainText('right')
  await driver.release()
  await expect(stage.locator('.intent-info')).toContainText('Activation #2')
})

test('maps client coordinates to backing pixels and back through both matrices', async ({
  page,
  createGestureDriver,
}) => {
  await page.goto('/guide/playground.html?scene=coordinates')
  const stage = page.locator('.stage')
  const values = stage.locator('dd')
  const canvas = stage.locator('canvas')
  const driver = await createGestureDriver(canvas)

  await driver.press({
    x: 60,
    y: 90,
  })
  await driver.move({
    x: 135,
    y: 112,
  })
  await driver.release()

  async function verify(ratio: number) {
    const box = await getBoundingBox(canvas)
    const pairs = (await values.allTextContents()).map(s =>
      s.split(', ').map(Number),
    )

    for (const [i, offset] of [box.x, box.y].entries()) {
      const local = pairs[1]?.[i] ?? 0

      expect(Math.abs(local - (i ? 112 : 135))).toBeLessThan(2)
      expect(Math.abs((pairs[0]?.[i] ?? 0) - local - offset)).toBeLessThan(1)
      expect(Math.abs((pairs[2]?.[i] ?? 0) - local * ratio)).toBeLessThan(0.5)
    }

    await expect(values.last()).toHaveText('0.00000 px')
  }

  await verify(2)
  const world = await values.nth(3).innerText()

  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page
    .getByRole('slider', {
      name: 'Backing pixel ratio',
    })
    .press('End')
  await verify(3)
  await expect(values.nth(3)).toHaveText(world)
  await page
    .getByRole('slider', {
      name: 'World rotation',
    })
    .press('End')
  await expect(values.nth(3)).not.toHaveText(world)
  await expect(values.last()).toHaveText('0.00000 px')
})

test('compares the same recording with two clocks and jumps to the first difference', async ({
  page,
}) => {
  await page.goto('/guide/playground.html?scene=comparison')
  const stage = page.locator('.stage')
  const diff = stage.getByRole('button', {
    name: 'First difference at frame 3',
  })

  await diff.click()
  await expect(stage.locator('.transport')).toContainText('3/8')
  const panels = stage.locator('.twins section')

  await expect(panels.first()).toContainText('longPress')
  await expect(panels.last()).not.toContainText('longPress')
  await stage
    .getByRole('button', {
      name: 'Play',
      exact: true,
    })
    .click()
  await expect(stage.locator('.transport')).toContainText('8/8')
  await stage
    .getByRole('button', {
      name: 'A → B',
    })
    .click()
  await expect(
    stage.getByRole('button', {
      name: 'Identical events',
    }),
  ).toBeDisabled()
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page
    .getByRole('button', {
      name: 'Configuration B',
    })
    .click()
  await page
    .getByRole('slider', {
      name: 'Hold delay',
    })
    .press('End')
  await page.keyboard.press('Escape')
  await expect(diff).toBeVisible()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    stage
      .getByRole('link', {
        name: 'Export JSON',
      })
      .click(),
  ])

  expect(download.suggestedFilename()).toBe('gesture-comparison.json')
})

test('retains the installed plugin after rollback and cleans up optional dependencies', async ({
  page,
}) => {
  await page.goto('/guide/playground.html?scene=lifecycle')
  const stage = page.locator('.stage')
  const result = stage.locator('.chain-pad strong')
  const log = stage.locator('.chain-log')
  const run = stage.getByRole('button', {
    name: 'Run 120 px drag',
  })

  await run.click()
  await expect(result).toContainText('→ 120 px')
  await stage
    .getByRole('button', {
      name: 'Fail update',
    })
    .click()
  await expect(stage.locator('output')).toContainText(
    'previous configuration retained · 60 px',
  )
  await expect(log).toContainText('shortcut.dispose')
  await run.click()
  await expect(result).toContainText('120 px')
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page.getByLabel('Accept new sessions').uncheck()
  await page.keyboard.press('Escape')
  await run.click()
  await expect(result).toHaveText('—')
  await expect(log).toContainText('shortcut.apply · false')
  await page
    .getByRole('button', {
      name: 'Scene settings',
    })
    .click()
  await page.getByLabel('Accept new sessions').check()
  await page.getByLabel('Install optional direction plugin').uncheck()
  await page
    .getByRole('slider', {
      name: 'Next distance threshold',
    })
    .press('End')
  await page.keyboard.press('Escape')
  await expect(stage.locator('.edge-row').last()).toContainText('Absent')
  await run.click()
  await expect(result).toHaveText('120 px')
  await stage
    .getByRole('button', {
      name: 'Apply 180 px',
    })
    .click()
  await run.click()
  await expect(result).toHaveText('—')
  await stage
    .getByRole('button', {
      name: 'Destroy',
    })
    .click()
  await expect(run).toBeDisabled()
  await expect(log).toContainText('distance.dispose')
  await stage
    .getByRole('button', {
      name: 'Reinstall',
    })
    .click()
  await expect(run).toBeEnabled()
})
