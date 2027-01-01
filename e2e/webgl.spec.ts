import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

async function openWebglDemo(page: Page) {
  await page.goto('/examples/h5/webgl.html')
  const canvas = page.locator('canvas')
  const output = page.locator('output')

  await expect(output).not.toContainText('Loading')

  return {
    canvas,
    output,
    available: (await output.textContent()) !== 'WebGL unavailable',
  }
}

async function expectCanvasResolution(canvas: Locator) {
  await expect
    .poll(() =>
      canvas.evaluate(
        el =>
          el instanceof HTMLCanvasElement
          && el.width === Math.round(el.clientWidth * devicePixelRatio),
      ),
    )
    .toBe(true)
}

test('renders the transformed triangle and resets the drawing buffer', async ({
  page,
  createGestureDriver,
}) => {
  const { canvas, available } = await openWebglDemo(page)

  if (!available) {
    await expect(page.getByRole('button')).toBeDisabled()

    return
  }

  const readCenterPixelRed = () =>
    canvas.evaluate(el => {
      if (!(el instanceof HTMLCanvasElement)) {
        throw new Error('Canvas missing')
      }

      const gl = el.getContext('webgl')

      if (!gl) {
        throw new Error('Missing WebGL')
      }

      const rgba = new Uint8Array(4)

      gl.readPixels(
        gl.drawingBufferWidth / 2,
        gl.drawingBufferHeight / 2,
        1,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        rgba,
      )

      return rgba[0]
    })

  expect(await readCenterPixelRed()).toBeGreaterThan(50)
  const driver = await createGestureDriver(canvas)

  await driver.press({
    x: 40,
    y: 140,
  })
  await driver.move({
    x: 220,
    y: 140,
  })
  await driver.release()
  expect(await readCenterPixelRed()).toBeLessThan(30)
  await page.getByRole('button').click()
  expect(await readCenterPixelRed()).toBeGreaterThan(50)
})

test('selects each object, rolls back a pinch and restores the scene', async ({
  page,
  createGestureDriver,
}) => {
  const { canvas, output, available } = await openWebglDemo(page)

  test.skip(!available, 'WebGL unavailable')
  const driver = await createGestureDriver(canvas)
  const initial = await output.innerText()

  await driver.press({
    x: 295,
    y: 295,
  })
  await driver.move({
    x: 255,
    y: 295,
  })
  await driver.release()
  const moved = await output.innerText()

  expect(moved.split('/')[0]).toBe(initial.split('/')[0])
  expect(moved).not.toBe(initial)
  await driver.press([
    {
      id: 1,
      x: 150,
      y: 160,
    },
    {
      id: 2,
      x: 210,
      y: 160,
    },
  ])
  await driver.move({
    id: 2,
    x: 150,
    y: 280,
  })
  await expect(output).toContainText('2.00 · -2.00')
  await driver.cancel()
  await expect(output).toHaveText(moved)
  await page.setViewportSize({
    width: 350,
    height: 720,
  })
  await expectCanvasResolution(canvas)
  await driver.press({
    x: 140,
    y: 140,
  })
  await driver.move({
    x: 190,
    y: 140,
  })
  await expect(output).not.toHaveText(moved)
  const lost = await canvas.evaluate(el => {
    if (!(el instanceof HTMLCanvasElement)) {
      return false
    }

    const ext = el.getContext('webgl')?.getExtension('WEBGL_lose_context')

    if (!ext) {
      return false
    }

    el.addEventListener(
      'webglcontextlost',
      () => setTimeout(ext.restoreContext.bind(ext), 350),
      {
        once: true,
      },
    )
    ext.loseContext()

    return true
  })

  if (lost) {
    await expect(output).toHaveText('WebGL context lost')
    await expect(output).toHaveText(moved)
    await expect(page.getByRole('button')).toBeEnabled()
  }

  await driver.cancel()
  await driver.press({
    x: 140,
    y: 140,
  })
  await driver.move({
    x: 190,
    y: 140,
  })
  await page.evaluate(() => {
    window.dispatchEvent(
      new PageTransitionEvent('pagehide', {
        persisted: true,
      }),
    )
    window.dispatchEvent(
      new PageTransitionEvent('pageshow', {
        persisted: true,
      }),
    )
  })
  await expect(output).toHaveText(moved)
  await driver.cancel()
  await driver.press({
    x: 140,
    y: 140,
  })
  await page.setViewportSize({
    width: 410,
    height: 720,
  })
  await driver.move({
    x: 170,
    y: 140,
  })
  await driver.release()
  await expect(output).not.toHaveText(moved)
  await expectCanvasResolution(canvas)
  await page.getByRole('button').click()
  await expect(output).toHaveText(initial)
})
