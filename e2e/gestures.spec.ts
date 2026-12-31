import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
import type { bindWheel, consumeScroll as scrollHelper } from 'one-touch/dom'
import { expect, test } from './fixtures.ts'

test.beforeEach(async ({ page }) => {
  await page.goto('/examples/h5/')
  await expect(page.locator('#surface')).toHaveCSS('touch-action', 'none')
})

test('maps taps to local CSS pixels and tracks drag distance', async ({
  page,
  drive,
  mode,
}) => {
  const surface = page.locator('#surface')
  const output = page.locator('output')

  await surface.evaluate(el =>
    el.addEventListener('pointerdown', event =>
      el.setAttribute('data-trusted', String(event.isTrusted)),
    ),
  )
  const driver = await drive(surface)

  await driver.tap({
    x: 50,
    y: 70,
  })
  await expect(output).toHaveText('Tap (50, 70)')
  await expect(surface).toHaveAttribute('data-trusted', String(mode === 'cdp'))
  await driver.drag({
    from: {
      x: 40,
      y: 90,
    },
    to: {
      x: 180,
      y: 90,
    },
    duration: 180,
    steps: 6,
  })
  await expect(output).toHaveText('140.00 · 0.00 · 1.00 · 0.00')
})

test('preserves the remaining pointer across a partial lift and cancels the pair', async ({
  page,
  drive,
}) => {
  const surface = page.locator('#surface')
  const output = page.locator('output')
  const history = await surface.evaluateHandle(el => {
    const events: string[] = []

    for (const type of [
      'pointerdown',
      'pointermove',
      'pointerup',
      'pointercancel',
    ]) {
      el.addEventListener(type, event => {
        if (event instanceof PointerEvent) {
          events.push(`${type}:${event.pointerId}`)
        }
      })
    }

    return events
  })
  const driver = await drive(surface)

  await driver.press([
    {
      id: 1,
      x: 60,
      y: 80,
    },
    {
      id: 2,
      x: 120,
      y: 80,
    },
  ])
  await driver.move({
    id: 2,
    x: 180,
    y: 80,
  })
  await expect(output).toHaveText(/2\.00 · 0\.00$/)
  await driver.move({
    id: 2,
    x: 60,
    y: 200,
  })
  await expect(output).toHaveText(/2\.00 · 90\.00$/)
  await driver.release(2)
  await driver.move({
    id: 1,
    x: 90,
    y: 80,
  })
  await driver.press({
    id: 3,
    x: 200,
    y: 80,
  })
  await driver.cancel()
  const events = await history.jsonValue()

  await history.dispose()
  expect(
    events.filter(value => value.startsWith('pointercancel')),
  ).toHaveLength(2)
  const first = events[0]?.split(':')[1]
  const second = events[1]?.split(':')[1]

  expect(first).not.toBe(second)
  expect(events).toContain(`pointerup:${second}`)
  expect(events).toContain(`pointermove:${first}`)
  expect(events).toContain(`pointercancel:${first}`)
  await driver.tap({
    x: 30,
    y: 40,
  })
  await expect(output).toHaveText('Tap (30, 40)')
})

test('recovers after persisted pagehide and detaches on permanent pagehide', async ({
  page,
  drive,
}) => {
  const driver = await drive(page.locator('#surface'))
  const output = page.locator('output')

  await driver.press({
    x: 80,
    y: 100,
  })
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent('pagehide', {
        persisted: true,
      }),
    ),
  )
  await driver.release()
  await expect(output).toHaveText('Ready')
  await driver.tap({
    x: 55,
    y: 80,
  })
  await expect(output).toHaveText('Tap (55, 80)')
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pagehide')),
  )
  await driver.tap({
    x: 35,
    y: 60,
  })
  await expect(output).toHaveText('Tap (55, 80)')
})

test('guards contact transitions and driver lifetime', async ({
  page,
  drive,
}) => {
  const driver = await drive(page.locator('#surface'))

  await driver.press({
    x: 30,
    y: 30,
  })
  await expect(driver.press()).rejects.toThrow(/transition/)
  const pending = driver.advance(20)

  await expect(driver.release()).rejects.toThrow(/Concurrent/)
  await pending
  await driver.reset()
  expect(driver.points).toHaveLength(0)
  await driver.destroy()
  await driver.destroy()
  await expect(driver.press()).rejects.toThrow(/destroyed/)
})

test('keeps page timers running during a hold and clears them on cancel', async ({
  page,
  drive,
}) => {
  await page.evaluate(
    url => import(url),
    `./@fs/${import.meta.dirname}/hold.ts`,
  )
  const area = page.locator('#hold')
  const driver = await drive(area)

  await driver.press({
    x: 70,
    y: 90,
  })
  await driver.cancel()
  await driver.advance(350)
  await expect(area).not.toHaveAttribute('data-held', 'yes')
  await driver.press({
    x: 70,
    y: 90,
  })
  await driver.advance(350)
  await expect(area).toHaveAttribute('data-held', 'yes')
  await driver.release()
})

test('drops an interrupted contact when the original element is replaced', async ({
  page,
  drive,
}) => {
  const surface = page.locator('#surface')
  const driver = await drive(surface)

  await driver.press({
    x: 80,
    y: 80,
  })
  await surface.evaluate(el => el.replaceWith(el.cloneNode(true)))
  await expect(driver.release()).rejects.toThrow(/Target detached/)
  expect(driver.points).toHaveLength(0)
  await page.reload()
  await driver.tap({
    x: 60,
    y: 60,
  })
  await expect(page.locator('output')).toHaveText('Tap (60, 60)')
})

test('uses viewport coordinates and cancels outstanding contacts on disposal', async ({
  page,
  mode,
}) => {
  const surface = page.locator('#surface')
  const point = await surface.evaluate(el => {
    el.addEventListener('pointercancel', () =>
      el.setAttribute('data-cancelled', 'yes'),
    )
    const { left, top } = el.getBoundingClientRect()

    return {
      x: left + 80,
      y: top + 90,
    }
  })
  const driver = await createPlaywrightDriver(surface, {
    mode,
    coordinates: 'viewport',
  })

  try {
    await driver.tap(point)
    await expect(page.locator('output')).toHaveText('Tap (80, 90)')
    await driver.press(point)
  } finally {
    await driver.destroy()
  }

  await expect(surface).toHaveAttribute('data-cancelled', 'yes')
})

test('recovers after navigation and releases the original page for another driver', async ({
  page,
  drive,
}) => {
  const surface = page.locator('#surface')
  const driver = await drive(surface)
  const point = {
    x: 76,
    y: 65,
  }

  await driver.press(point)
  await page.reload()
  await expect(driver.release()).rejects.toThrow()
  expect(driver.points).toHaveLength(0)
  const next = await drive(surface)

  await next.tap(point)
  await expect(page.locator('output')).toHaveText('Tap (76, 65)')
  await driver.press(point)
  await page.close()
  await driver.destroy()
  expect(driver.points).toHaveLength(0)
})

test('checks browser capabilities and defaults to synthetic input', async ({
  page,
  browserName,
}) => {
  const surface = page.locator('#surface')

  if (browserName !== 'chromium') {
    await expect(
      createPlaywrightDriver(surface, {
        mode: 'cdp',
      }),
    ).rejects.toThrow(/Chromium/)
  }

  const driver = await createPlaywrightDriver(surface)

  try {
    await surface.evaluate(el =>
      el.addEventListener('pointerdown', event =>
        el.setAttribute('data-trusted', String(event.isTrusted)),
      ),
    )
    await driver.tap({
      x: 46,
      y: 57,
    })
    await expect(surface).toHaveAttribute('data-trusted', 'false')
    await expect(page.locator('output')).toHaveText('Tap (46, 57)')
  } finally {
    await driver.destroy()
  }
})

test('reports stylus input and wheel zoom and detaches the wheel listener', async ({
  page,
}) => {
  const surface = page.locator('#surface')
  const output = page.locator('output')

  const tilt = await surface.evaluate(el => {
    const event = new PointerEvent('pointerdown', {
      pointerId: 42,
      pointerType: 'pen',
      pressure: 0.5,
      tiltX: 10,
      tiltY: -20,
      twist: 90,
    })

    el.dispatchEvent(event)

    // WebKit exposes neutral tilt on constructed PointerEvents.
    return [event.tiltX, event.tiltY]
  })

  await expect(output).toHaveText(`Pen 0.5 · ${tilt.join('° · ')}° · 90°`)
  await surface.evaluate(el =>
    el.dispatchEvent(
      new PointerEvent('pointercancel', {
        pointerId: 42,
        pointerType: 'pen',
      }),
    ),
  )
  const zoom = () =>
    surface.evaluate(el =>
      el.dispatchEvent(
        new WheelEvent('wheel', {
          ctrlKey: true,
          deltaY: -10,
          cancelable: true,
        }),
      ),
    )

  expect(await zoom()).toBe(false)
  await expect(output).toHaveText('Wheel 0 · 0 · 1.11')
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pagehide')),
  )
  expect(await zoom()).toBe(true)
})

test('accumulates fractional motion before handing off at a geometric boundary', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const path = '/examples/h5/scroll.ts'
    const mod: unknown = await import(path)

    // oxlint-disable-next-line unicorn/consistent-function-scoping -- This guard runs in the browser realm.
    function isModule(
      value: unknown,
    ): value is { consumeScroll: typeof scrollHelper } {
      return (
        value !== null
        && typeof value === 'object'
        && 'consumeScroll' in value
        && typeof value.consumeScroll === 'function'
      )
    }

    if (!isModule(mod)) {
      throw new Error('Missing scroll helper')
    }

    const { consumeScroll } = mod
    const el = document.createElement('div')

    el.style.cssText = 'height:100px;overflow:auto;scroll-behavior:auto'
    const content = document.createElement('div')

    content.style.height = '400px'
    el.append(content)
    document.body.append(el)
    el.scrollTop = 100
    const used = Array.from(
      {
        length: 10,
      },
      () =>
        consumeScroll(
          el,
          {
            x: 0,
            y: 0.1,
          },
          'y',
        ).y,
    )

    return {
      used,
      position: el.scrollTop,
      end: consumeScroll(
        el,
        {
          x: 0,
          y: 120,
        },
        'y',
      ).y,
    }
  })

  expect(result.used).toStrictEqual(
    Array.from(
      {
        length: 10,
      },
      () => 0.1,
    ),
  )
  expect(result.position).toBeCloseTo(99, 1)
  expect(result.end).toBeCloseTo(99, 8)
})

test('keeps wheel passive by default and permits explicit cancellation', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const path = '/examples/h5/scroll.ts'
    const mod: unknown = await import(path)

    // oxlint-disable-next-line unicorn/consistent-function-scoping -- Runs inside the browser.
    function hasWheel(
      value: unknown,
    ): value is { bindWheel: typeof bindWheel } {
      return (
        typeof value === 'object'
        && value !== null
        && 'bindWheel' in value
        && typeof value.bindWheel === 'function'
      )
    }

    if (!hasWheel(mod)) {
      throw new Error('Missing wheel binding')
    }

    const element = document.createElement('div')

    document.body.append(element)
    const dispatch = (cancelable: boolean) =>
      element.dispatchEvent(
        new WheelEvent('wheel', {
          cancelable,
        }),
      )
    const passive = mod.bindWheel(element, event => event.preventDefault?.())
    const allowed = dispatch(true)

    passive()
    const active = mod.bindWheel(
      element,
      event => {
        if (event.cancelable === true) {
          event.preventDefault?.()
        }
      },
      {
        passive: false,
      },
    )
    const blocked = dispatch(true)
    const fixed = dispatch(false)

    active()

    return [allowed, blocked, fixed, dispatch(true)]
  })

  expect(result).toStrictEqual([true, false, true, true])
})
