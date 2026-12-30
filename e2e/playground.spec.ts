import { readFile } from 'node:fs/promises'
import { runGenerated } from '../scripts/runGenerated.ts'
import { expect, test } from './fixtures.ts'

test.beforeEach(async ({ page }) => {
  await page.goto('/guide/playground.html')
  await expect(page.locator('.preview')).toHaveCSS('touch-action', 'none')
})

test('zooms around a double tap and resets on remount', async ({
  page,
  drive,
}) => {
  const driver = await drive(page.locator('.preview'))
  const output = page.locator('.tools output')
  const point = {
    x: 100,
    y: 100,
  }

  await driver.tap(point)
  await driver.advance(60)
  await driver.tap(point)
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
  drive,
}) => {
  await page
    .getByRole('button', {
      name: 'Carousel',
      exact: true,
    })
    .click()
  const slider = page.locator('.carousel')

  await expect(slider).toHaveCSS('touch-action', 'pan-y')
  const driver = await drive(slider)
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
  await expect(page.locator('.stage')).toHaveClass(/dragging/)
  await driver.cancel()
  await expect(page.locator('.stage')).not.toHaveClass(/dragging/)
  await expect(output).toContainText('2 /')
})

test('steps through traces, imports previous results and downloads a regression', async ({
  page,
}) => {
  const inspector = page.locator('.inspect')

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
  const exported = page.waitForEvent('download')

  await inspector.getByText('Export JSON').click()
  const file = await (await exported).path()

  await inspector
    .getByPlaceholder('Recording JSON')
    .fill(await readFile(file, 'utf8'))
  await inspector
    .getByText('Load', {
      exact: true,
    })
    .click()
  await expect(inspector).toContainText('Identical events')
  const reference = await readFile(file, 'utf8')

  expect(reference).toContain('"matrix"')
  expect(reference).toContain('"velocity"')
  const altered = reference.replace('"matrix":[1,', '"matrix":[2,')

  await inspector.getByPlaceholder('Recording JSON').fill(altered)
  await inspector
    .getByText('Load', {
      exact: true,
    })
    .click()
  await expect(inspector.locator('.changed').first()).toContainText('matrix')
  await expect(inspector).toContainText('First difference at frame 1')
  const generated = page.waitForEvent('download')

  await inspector.getByText('Save Vitest').click()
  runGenerated([await readFile(await (await generated).path(), 'utf8')])
  const load = async (value: string) => {
    await inspector.getByPlaceholder('Recording JSON').fill(value)
    await inspector
      .getByText('Load', {
        exact: true,
      })
      .click()
  }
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
  await load(JSON.stringify(old))
  await expect(inspector).toContainText('Identical events')
  await load(
    JSON.stringify({
      ...old,
      policy: {
        mode: 'invalid',
      },
    }),
  )
  await expect(inspector).toContainText('Check the recording format')
  await load(reference)
  await expect(inspector).not.toContainText('Check the recording format')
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

  await load(
    JSON.stringify({
      version: 1,
      frames: Array.from(
        {
          length: 50001,
        },
        () => frame,
      ),
    }),
  )
  await expect(inspector).toContainText('Check the recording format')
})

test('compares a custom recognizer against the preset and retains its policy', async ({
  page,
}) => {
  const inspector = page.locator('.inspect')

  await inspector.locator('summary').click()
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
    .getByText('Back', {
      exact: true,
    })
    .click()
  await expect(inspector.locator('article').last()).toContainText('travel')
  const exported = page.waitForEvent('download')

  await inspector.getByText('Export JSON').click()
  const json = await readFile(await (await exported).path(), 'utf8')

  await inspector
    .getByRole('checkbox', {
      name: 'travel',
      exact: true,
    })
    .uncheck()
  await inspector.getByPlaceholder('Recording JSON').fill(json)
  await inspector
    .getByText('Load', {
      exact: true,
    })
    .click()
  await expect(inspector).toContainText('Identical events')
  await expect(
    inspector.getByRole('checkbox', {
      name: 'travel',
      exact: true,
    }),
  ).toBeChecked()
})
