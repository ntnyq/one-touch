import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
import type { Page } from '@playwright/test'
import type { bindWheel, consumeScroll as scrollHelper } from 'one-touch/dom'
import { expect, test } from './fixtures.ts'

async function loadGestureFixture(page: Page, name: 'hold' | 'filters') {
  await page.evaluate(
    url => import(url),
    `./@fs/${import.meta.dirname}/${name}.ts`,
  )

  return page.locator(`#${name}`)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/examples/h5/')
  await expect(page.locator('#surface')).toHaveCSS('touch-action', 'none')
})

test('maps taps to local CSS pixels and tracks drag distance', async ({
  page,
  createGestureDriver,
  mode,
}) => {
  const surface = page.locator('#surface')
  const output = page.locator('output')

  await surface.evaluate(el =>
    el.addEventListener('pointerdown', event =>
      el.setAttribute('data-trusted', String(event.isTrusted)),
    ),
  )
  const driver = await createGestureDriver(surface)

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
  createGestureDriver,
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
  const driver = await createGestureDriver(surface)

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
  createGestureDriver,
}) => {
  const driver = await createGestureDriver(page.locator('#surface'))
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
  createGestureDriver,
}) => {
  const driver = await createGestureDriver(page.locator('#surface'))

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
  createGestureDriver,
}) => {
  const area = await loadGestureFixture(page, 'hold')
  const driver = await createGestureDriver(area)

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
  createGestureDriver,
}) => {
  const surface = page.locator('#surface')
  const driver = await createGestureDriver(surface)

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
  createGestureDriver,
}) => {
  const surface = page.locator('#surface')
  const driver = await createGestureDriver(surface)
  const point = {
    x: 76,
    y: 65,
  }

  await driver.press(point)
  await page.reload()
  await expect(driver.release()).rejects.toThrow()
  expect(driver.points).toHaveLength(0)
  const next = await createGestureDriver(surface)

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
  const dispatchCtrlWheel = () =>
    surface.evaluate(el =>
      el.dispatchEvent(
        new WheelEvent('wheel', {
          ctrlKey: true,
          deltaY: -10,
          cancelable: true,
        }),
      ),
    )

  expect(await dispatchCtrlWheel()).toBe(false)
  await expect(output).toHaveText('Wheel 0 · 0 · 1.11')
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pagehide')),
  )
  expect(await dispatchCtrlWheel()).toBe(true)
})

test('accumulates fractional motion before handing off at a geometric boundary', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const path = '/examples/h5/scroll.ts'
    const mod: unknown = await import(path)

    // oxlint-disable-next-line unicorn/consistent-function-scoping -- This guard runs in the browser realm.
    function hasConsumeScrollExport(
      value: unknown,
    ): value is { consumeScroll: typeof scrollHelper } {
      return (
        value !== null
        && typeof value === 'object'
        && 'consumeScroll' in value
        && typeof value.consumeScroll === 'function'
      )
    }

    if (!hasConsumeScrollExport(mod)) {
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
    function hasBindWheelExport(
      value: unknown,
    ): value is { bindWheel: typeof bindWheel } {
      return (
        typeof value === 'object'
        && value !== null
        && 'bindWheel' in value
        && typeof value.bindWheel === 'function'
      )
    }

    if (!hasBindWheelExport(mod)) {
      throw new Error('Missing wheel binding')
    }

    const element = document.createElement('div')

    document.body.append(element)
    const dispatchWheelEvent = (cancelable: boolean) =>
      element.dispatchEvent(
        new WheelEvent('wheel', {
          cancelable,
        }),
      )
    const unbindPassiveWheel = mod.bindWheel(element, event =>
      event.preventDefault?.(),
    )
    const allowed = dispatchWheelEvent(true)

    unbindPassiveWheel()
    const unbindActiveWheel = mod.bindWheel(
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
    const blocked = dispatchWheelEvent(true)
    const fixed = dispatchWheelEvent(false)

    unbindActiveWheel()

    return [allowed, blocked, fixed, dispatchWheelEvent(true)]
  })

  expect(result).toStrictEqual([true, false, true, true])
})

test('filters nested controls and cancels a captured mouse drag outside the bounds', async ({
  page,
}) => {
  const surface = await loadGestureFixture(page, 'filters')

  await surface.locator('span').click()
  expect(await surface.getAttribute('data-state')).toBeNull()
  await surface.hover({
    position: {
      x: 100,
      y: 60,
    },
  })
  await page.mouse.down({
    button: 'right',
  })
  await surface.hover({
    position: {
      x: 140,
      y: 60,
    },
  })
  await expect(surface).toHaveAttribute('data-state', 'drag')
  await page.mouse.move(1, 1)
  await page.mouse.up({
    button: 'right',
  })
  await expect(surface).toHaveAttribute('data-state', 'cancel')
  await surface.click({
    position: {
      x: 100,
      y: 60,
    },
  })
  await expect(surface).toHaveAttribute('data-state', 'tap')
})

test('exports a local recording with recognition and dispatch statistics', async ({
  page,
  createGestureDriver,
}) => {
  const control = page.locator('#record')

  await control.click()
  const driver = await createGestureDriver(page.locator('#surface'))

  await driver.tap({
    x: 40,
    y: 60,
  })
  await control.click()
  await expect(page.locator('#stats')).toContainText('Recognition P95')
  const link = page.locator('#download')

  await expect(link).toBeVisible()
  const result: unknown = await link.evaluate(async element => {
    const response = await fetch(element.getAttribute('href') ?? '')

    const data: unknown = await response.json()

    return data
  })

  expect(result).toMatchObject({
    version: 1,
    frames: [
      {
        type: 'start',
        timeStamp: 0,
      },
      {
        type: 'end',
      },
    ],
    metrics: {
      recognitionMs: {
        count: 2,
      },
      events: {
        tap: 1,
      },
    },
  })
  await control.click()
  await expect(link).toBeHidden()
})

test.describe('pointer bindings', () => {
  test.beforeEach(async ({ page }) => {
    await page.evaluate(
      url => import(url),
      `./@fs/${import.meta.dirname}/pointerBindings.ts`,
    )
  })

  for (const interruption of ['pointerout', 'pointermove']) {
    test(`retires a pen once after ${interruption} and accepts a new press`, async ({
      page,
    }) => {
      const surface = page.locator('#parent')
      const pen = {
        pointerId: 31,
        pointerType: 'pen',
        clientX: 25,
        clientY: 30,
        buttons: 1,
      }

      await surface.dispatchEvent('pointerdown', pen)
      await surface.dispatchEvent('pointermove', {
        ...pen,
        clientX: 60,
      })
      await surface.dispatchEvent(interruption, {
        ...pen,
        buttons: 0,
      })
      await expect(surface).toHaveAttribute('data-phase', 'cancel')
      await surface.dispatchEvent('lostpointercapture', pen)
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await expect(surface).toHaveAttribute('data-terminals', '1')
      await surface.dispatchEvent('pointerdown', pen)
      await surface.dispatchEvent('pointerup', {
        ...pen,
        buttons: 0,
      })
      await expect(surface).toHaveAttribute('data-tap', 'yes')
      await expect(surface).toHaveAttribute('data-terminals', '2')
    })
  }

  test('continues a pinch as a drag after one pointer is cancelled', async ({
    page,
  }) => {
    const surface = page.locator('#continuous')
    const send = (type: string, pointerId: number, clientX: number) =>
      surface.dispatchEvent(type, {
        pointerId,
        pointerType: 'touch',
        clientX,
        clientY: 30,
      })

    await send('pointerdown', 1, 20)
    await send('pointerdown', 2, 60)
    await send('pointermove', 2, 120)
    await send('pointercancel', 1, 20)
    await send('lostpointercapture', 1, 20)
    await send('pointermove', 2, 140)
    await send('pointerup', 2, 145)
    await expect(surface).toHaveAttribute('data-pinch', 'cancel')
    await expect(surface).toHaveAttribute('data-distance', '25')
  })

  test('keeps capture for another binding during a drag', async ({ page }) => {
    const surface = page.locator('#shared')

    await surface.hover()
    await page.mouse.down()
    await page.mouse.move(90, 20)
    await expect(surface).toHaveAttribute('data-phase', 'move')
    await surface.dispatchEvent('release-first')
    await page.mouse.move(220, 20)
    await page.mouse.up()
    await expect(surface).toHaveAttribute('data-phase', 'end')
  })

  test('restores inline touch-action priority after the last owner leaves', async ({
    page,
  }) => {
    const surface = page.locator('#shared')

    await surface.dispatchEvent('release-second')
    await expect(surface).toHaveCSS('touch-action', 'none')
    await surface.dispatchEvent('release-first')
    await expect(surface).toHaveCSS('touch-action', 'pan-y')
    expect(
      await surface.evaluate(el =>
        el.style.getPropertyPriority('touch-action'),
      ),
    ).toBe('important')
  })

  test('preserves external changes to only the touch-action priority', async ({
    page,
  }) => {
    const surface = page.locator('#shared')

    await surface.evaluate(el =>
      el.style.setProperty('touch-action', 'pan-x', 'important'),
    )
    await surface.dispatchEvent('release-second')
    await surface.dispatchEvent('release-first')
    await expect(surface).toHaveCSS('touch-action', 'pan-x')
    expect(
      await surface.evaluate(el =>
        el.style.getPropertyPriority('touch-action'),
      ),
    ).toBe('important')
  })

  for (const id of ['parent', 'nested', 'shadow']) {
    test(`preserves native clicks and ends child sessions in #${id}`, async ({
      page,
    }) => {
      const surface = page.locator(`#${id}`)
      const button = surface.locator('button')

      await button.locator('span').click()
      await expect(button).toHaveAttribute('data-click', 'yes')

      if (id === 'nested') {
        await button.dispatchEvent('check', {
          bubbles: false,
        })
        await expect(button).toHaveAttribute('data-active', 'false')
        await expect(button).toHaveAttribute('data-tap', 'yes')
        await expect(surface).toHaveAttribute('data-order', 'child,parent')
      }

      if (id === 'shadow') {
        await expect(surface).not.toHaveAttribute('data-tap', 'yes')
      } else {
        await expect(surface).toHaveAttribute('data-tap', 'yes')
      }
    })
  }

  for (const id of ['parent', 'nested']) {
    test(`applies the drag click policy and accepts the next tap in #${id}`, async ({
      page,
    }) => {
      const surface = page.locator(`#${id}`)
      const button = surface.locator('button')
      const label = button.locator('span')

      await label.hover()
      const box = await label.boundingBox()

      if (!box) {
        throw new Error('Missing button label')
      }

      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2 + 12, box.y + box.height / 2)
      await page.mouse.up()
      await expect(surface).toHaveAttribute('data-pan', 'end')
      expect(await surface.getAttribute('data-tap')).toBeNull()
      expect(await button.getAttribute('data-click')).toBe(
        id === 'parent' ? null : 'yes',
      )
      await button.evaluate(element => element.removeAttribute('data-click'))
      await button.press('Enter')
      await expect(button).toHaveAttribute('data-click', 'yes')
      expect(await surface.getAttribute('data-tap')).toBeNull()
      await button.evaluate(element => element.removeAttribute('data-click'))
      await label.click()
      await expect(button).toHaveAttribute('data-click', 'yes')
      await expect(surface).toHaveAttribute('data-tap', 'yes')
    })
  }

  test('keeps child taps ahead of parent taps on a direct button press', async ({
    page,
  }) => {
    const surface = page.locator('#nested')
    const button = surface.locator('button')

    await button.evaluate(element => element.replaceChildren('Press'))
    await button.click()
    await expect(surface).toHaveAttribute('data-order', 'child,parent')
  })

  test('ends a drag outside the surface after capture fails', async ({
    page,
  }) => {
    const surface = page.locator('#fallback')

    await surface.hover()
    await page.mouse.down()
    await page.mouse.move(350, 300, {
      steps: 4,
    })
    await page.mouse.up()
    await expect(surface).toHaveAttribute('data-failed', 'yes')
    await expect(surface).toHaveAttribute('data-pan', 'end')
    await surface.dispatchEvent('check')
    await expect(surface).toHaveAttribute('data-active', 'false')
  })

  test('ends the parent session when the button stops pointerup propagation', async ({
    page,
  }) => {
    const surface = page.locator('#parent')
    const button = surface.locator('button')

    await button.dispatchEvent('stop-release')
    await button.click()
    await surface.dispatchEvent('check')
    await expect(surface).toHaveAttribute('data-active', 'false')
    await expect(surface).toHaveAttribute('data-tap', 'yes')
    await expect(button).toHaveAttribute('data-click', 'yes')
  })

  for (const reject of [false, true]) {
    test(`finishes a descendant drag over an iframe with capture rejection ${reject}`, async ({
      page,
    }) => {
      const surface = page.locator('#parent')
      const button = surface.locator('button')

      await surface.evaluate((element, fail) => {
        const frame = document.createElement('iframe')

        frame.style.cssText =
          'position:fixed;right:0;top:0;width:100px;height:100px;z-index:100'
        document.body.append(frame)

        if (fail) {
          Object.assign(element, {
            setPointerCapture: () => undefined,
          })
        }
      }, reject)
      await button.hover()
      await page.mouse.down()
      await page.mouse.move(350, 50)
      await page.mouse.up()
      await surface.dispatchEvent('check')
      await expect(surface).toHaveAttribute('data-active', 'false')
      await expect(surface).toHaveAttribute(
        'data-phase',
        reject ? 'cancel' : 'end',
      )
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await expect(surface).toHaveAttribute('data-terminals', '1')
      await expect(button).not.toHaveAttribute('data-click', 'yes')
      await button.click()
      await expect(button).toHaveAttribute('data-click', 'yes')
      await expect(surface).toHaveAttribute('data-tap', 'yes')
    })
  }

  test('delivers one move inside a closed shadow root', async ({ page }) => {
    const host = page.locator('#closed')

    await host.hover({
      position: {
        x: 15,
        y: 15,
      },
    })
    await page.mouse.down()
    await host.hover({
      position: {
        x: 35,
        y: 25,
      },
    })
    await page.mouse.up()
    await host.dispatchEvent('check')
    await expect(host).toHaveAttribute('data-moves', '1')
  })

  test('tracks outside release when capture returns without taking effect', async ({
    page,
  }) => {
    const surface = page.locator('#fallback')

    await surface.evaluate(element => {
      Object.assign(element, {
        setPointerCapture: () => undefined,
      })
    })
    await surface.hover()
    await page.mouse.down()
    await page.mouse.move(350, 300)
    await page.mouse.up()
    await expect(surface).toHaveAttribute('data-phase', 'end')
  })

  for (const reason of ['blur', 'pagehide', 'visibilitychange']) {
    test(`cancels a pending touch hold on ${reason}`, async ({ page }) => {
      const surface = page.locator('#parent')
      const touch = {
        pointerId: 42,
        pointerType: 'touch',
        buttons: 1,
      }

      await page.clock.install()
      await surface.dispatchEvent('pointerdown', touch)
      await surface.dispatchEvent('check')
      await expect(surface).toHaveAttribute('data-active', 'true')
      await page.evaluate(event => {
        if (event === 'visibilitychange') {
          Object.defineProperty(document, 'hidden', {
            configurable: true,
            value: true,
          })
          document.dispatchEvent(new Event(event))
          Reflect.deleteProperty(document, 'hidden')
          document.dispatchEvent(new Event(event))
        } else if (event === 'pagehide') {
          window.dispatchEvent(
            new PageTransitionEvent(event, {
              persisted: true,
            }),
          )
        } else {
          window.dispatchEvent(new Event(event))
        }
      }, reason)
      await expect(surface).toHaveAttribute('data-phase', 'cancel')
      await page.clock.fastForward(1500)
      await surface.dispatchEvent('check')
      await expect(surface).toHaveAttribute('data-active', 'false')
      await expect(surface).not.toHaveAttribute('data-held', 'yes')
      await surface.dispatchEvent('pointerdown', touch)
      await expect(surface).toHaveAttribute('data-phase', 'start')
    })
  }
})
