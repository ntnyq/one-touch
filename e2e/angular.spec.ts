import { expect, test } from './fixtures.ts'
import { dragWithMouse, getBoundingBox } from './helpers.ts'

test('switches between the Angular directive, preset and plugin hosts', async ({
  page,
}) => {
  await page.goto('/examples/angular/')
  const counter = page.locator('.dial strong')
  const source = page.locator('pre')

  await expect(source).toContainText('oneTouchTap')
  await counter.tap()
  await expect(counter).toHaveText('1')
  await page
    .getByText('重置', {
      exact: false,
    })
    .click()
  await expect(counter).toHaveText('0')

  await page
    .getByText('injectGesture', {
      exact: true,
    })
    .click()
  await expect(source).toContainText('onPanCancel')
  const slider = page.getByRole('slider')
  const { x, y, width } = await getBoundingBox(slider)

  await dragWithMouse(
    page,
    [x + width / 2, y + 50],
    [x + width * 0.8, y + 50],
    5,
  )
  await expect(slider).toHaveAttribute('aria-valuenow', '80')
  await slider.press('ArrowLeft')
  await expect(slider).toHaveAttribute('aria-valuenow', '79')

  await page
    .getByText('injectPluginGesture', {
      exact: true,
    })
    .click()
  await expect(source).toContainText('createLongPress')
  await counter.click()
  await expect(counter).toHaveText('0')
  await counter.hover()
  await page.mouse.down()

  try {
    await expect(counter).toHaveText('1')
  } finally {
    await page.mouse.up()
  }
})

test('runs the embedded Angular components with matching source in both documentation languages', async ({
  page,
}) => {
  await page.goto('/packages/angular.html')
  const demo = page.locator('.angular-demo')
  const counter = demo.locator('.dial strong')
  const source = demo.locator('pre')

  await expect(demo.locator('.dial')).toContainText('Taps')
  await counter.tap()
  await expect(counter).toHaveText('1')
  await demo.locator('summary').click()
  await expect(source).toContainText('(oneTouchTap)')
  await expect(demo.locator('button.copy')).toHaveCount(1)
  await demo
    .getByRole('button', {
      name: 'Drag',
    })
    .click()
  await expect(source).toContainText('injectGesture')
  const slider = demo.getByRole('slider', {
    name: 'Progress',
  })

  await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuenow', '51')
  await demo
    .getByRole('button', {
      name: 'Reset',
    })
    .click()
  await expect(slider).toHaveAttribute('aria-valuenow', '50')

  await page.goto('/zh/packages/angular.html')
  await expect(demo.locator('.dial')).toContainText('点击次数')
  await demo
    .getByRole('button', {
      name: '长按',
    })
    .click()
  await demo.locator('summary').click()
  await expect(source).toContainText('injectPluginGesture')
  await expect(demo.locator('summary')).toContainText('hold.ts')
  await counter.hover()
  await page.mouse.down()

  try {
    await expect(counter).toHaveText('1')
  } finally {
    await page.mouse.up()
  }
})
