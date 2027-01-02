// @vitest-environment happy-dom
/// <reference lib="dom" />
import { expect, it, vi } from 'vitest'
import { createPlaywrightDriver } from '../src/playwright.ts'

function createPlaywrightFixture(browserName = 'chromium') {
  const session = {
    send: vi.fn<() => Promise<void>>(async () => {}),
    detach: vi.fn<() => Promise<void>>(async () => {}),
  }
  const context = {
    browser() {
      return {
        browserType() {
          return {
            name: () => browserName,
          }
        },
      }
    },
    newCDPSession: vi.fn<() => Promise<typeof session>>(async () => session),
  }
  const page = {
    context: () => context,
    evaluate: vi.fn<() => Promise<boolean>>(async () => true),
    isClosed: vi.fn<() => boolean>(() => false),
  }
  const element = {
    boundingBox: vi.fn<() => Promise<{ x: number; y: number } | null>>(
      async () => ({
        x: 20,
        y: 30,
      }),
    ),
    dispose: vi.fn<() => Promise<void>>(async () => {}),
    evaluate: vi.fn<() => Promise<boolean>>(async () => true),
  }
  const locator = {
    page: () => page,
    scrollIntoViewIfNeeded: async () => {},
    elementHandle: vi.fn<() => Promise<typeof element>>(async () => element),
  }

  function connect() {
    return createPlaywrightDriver(locator, {
      mode: 'cdp',
    })
  }

  return {
    page,
    context,
    session,
    element,
    locator,
    connect,
  }
}

it('checks touch support before opening CDP and propagates connection failure', async () => {
  const { page, context, locator, connect } = createPlaywrightFixture()
  const error = new Error('connection')

  page.evaluate.mockResolvedValueOnce(false)
  await expect(connect()).rejects.toThrow('hasTouch')
  expect(context.newCDPSession).not.toHaveBeenCalled()
  context.newCDPSession.mockRejectedValueOnce(error)
  await expect(connect()).rejects.toBe(error)
  expect(locator.elementHandle).not.toHaveBeenCalled()
})

it('releases page ownership after target resolution fails', async () => {
  const { element, connect } = createPlaywrightFixture()
  const first = await connect()
  const second = await connect()
  const error = new Error('measurement')

  element.boundingBox.mockRejectedValueOnce(error)
  element.dispose.mockRejectedValueOnce(new Error('dispose'))
  await expect(first.press()).rejects.toBe(error)
  expect(element.dispose).toHaveBeenCalledOnce()
  await second.press()
  await first.destroy()
  await second.destroy()
  expect(element.dispose).toHaveBeenCalledTimes(2)
})

it('retains the dispatch error through a failed abort and accepts a new press', async () => {
  const { session, element, connect } = createPlaywrightFixture()
  const driver = await connect()
  const error = new Error('dispatch')

  session.send
    .mockRejectedValueOnce(error)
    .mockRejectedValueOnce(new Error('cancel'))
  await expect(driver.press()).rejects.toBe(error)
  expect(session.send).toHaveBeenLastCalledWith('Input.dispatchTouchEvent', {
    type: 'touchCancel',
    touchPoints: [],
  })
  expect(driver.points).toStrictEqual([])
  expect(element.dispose).toHaveBeenCalledOnce()
  await driver.press()
  await driver.destroy()
  await driver.destroy()
  expect(session.send).toHaveBeenCalledTimes(4)
  expect(session.detach).toHaveBeenCalledOnce()
  expect(element.dispose).toHaveBeenCalledTimes(2)
  await expect(driver.press()).rejects.toThrow('Driver destroyed')
})

it('disposes a pinned target without contacting a closed page', async () => {
  const { session, element, page, connect } = createPlaywrightFixture()
  const driver = await connect()

  await driver.press()
  page.isClosed.mockReturnValue(true)
  await driver.destroy()
  expect(driver.points).toStrictEqual([])
  expect(session.send).toHaveBeenCalledOnce()
  expect(session.detach).not.toHaveBeenCalled()
  expect(element.dispose).toHaveBeenCalledOnce()
})

it('discards synthetic contacts after detachment and resolves a fresh target', async () => {
  const { locator, element } = createPlaywrightFixture()
  const driver = await createPlaywrightDriver(locator)

  await driver.press()
  element.evaluate.mockResolvedValueOnce(false)
  await expect(driver.release()).rejects.toThrow('Target detached')
  expect(driver.points).toStrictEqual([])
  expect(element.dispose).toHaveBeenCalledOnce()
  await driver.press()
  expect(locator.elementHandle).toHaveBeenCalledTimes(2)
  await driver.destroy()
})

it('preserves a failed cancellation when detaching also fails', async () => {
  const { connect, session, element } = createPlaywrightFixture()
  const driver = await connect()
  const error = new Error('cancel')

  await driver.press()
  session.send.mockRejectedValueOnce(error)
  session.detach.mockRejectedValueOnce(new Error('detach'))
  await expect(driver.destroy()).rejects.toBe(error)
  await driver.destroy()
  expect(session.detach).toHaveBeenCalledOnce()
  expect(element.dispose).toHaveBeenCalledOnce()
})

it('rejects overlong operations before dispatch or changes to held contacts', async () => {
  const { connect, session } = createPlaywrightFixture()
  const driver = await connect()
  const duration = 2147483648

  await expect(
    driver.tap({
      duration,
    }),
  ).rejects.toThrow(RangeError)
  await expect(
    driver.drag({
      from: {
        x: 0,
        y: 0,
      },
      to: {
        x: 1,
        y: 1,
      },
      duration,
      steps: 1,
    }),
  ).rejects.toThrow(RangeError)
  expect(session.send).not.toHaveBeenCalled()
  await driver.press()
  await expect(driver.advance(duration)).rejects.toThrow(RangeError)
  expect(driver.points).toHaveLength(1)
  await driver.destroy()
})

it('rejects non-Chromium CDP input before probing touch support', async () => {
  const { connect, page, context } = createPlaywrightFixture('webkit')

  await expect(connect()).rejects.toThrow('CDP requires Chromium')
  expect(page.evaluate).not.toHaveBeenCalled()
  expect(context.newCDPSession).not.toHaveBeenCalled()
})

it('keeps the page reserved until the last CDP contact lifts', async () => {
  const { connect, context, session } = createPlaywrightFixture()
  const first = await connect()
  const other = createPlaywrightFixture().session

  context.newCDPSession.mockResolvedValueOnce(other)
  const second = await connect()

  await first.press([
    {
      id: 1,
      x: 5,
      pressure: 0.4,
    },
    {
      id: 2,
      x: 20,
    },
  ])
  await expect(second.press()).rejects.toThrow('Concurrent CDP input')
  await first.release(1)
  expect(session.send).toHaveBeenLastCalledWith('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [
      {
        id: 1,
        x: 25,
        y: 30,
        force: 0.4,
      },
    ],
  })
  await expect(second.press()).rejects.toThrow('Concurrent CDP input')
  expect(other.send).not.toHaveBeenCalled()
  await first.release(2)
  await second.press()
  expect(other.send).toHaveBeenCalledOnce()
  await first.destroy()
  await second.destroy()
})

it('disposes an invisible target and allows retry after it becomes visible', async () => {
  const { connect, element, session } = createPlaywrightFixture()
  const driver = await connect()

  element.boundingBox.mockResolvedValueOnce(null)
  await expect(driver.press()).rejects.toThrow('Target not visible')
  expect(element.dispose).toHaveBeenCalledOnce()
  expect(session.send).not.toHaveBeenCalled()
  await driver.press()
  expect(driver.points).toHaveLength(1)
  await driver.destroy()
})

it('rejects overlapping actions and destruction without disturbing a pending press', async () => {
  const { connect } = createPlaywrightFixture()
  const driver = await connect()
  const press = driver.press()

  await Promise.all([
    expect(driver.release()).rejects.toThrow('Concurrent input'),
    expect(driver.destroy()).rejects.toThrow('Concurrent input'),
    press,
  ])
  expect(driver.points).toHaveLength(1)
  await driver.destroy()
})

function createSyntheticLocator(node: Element) {
  const { locator, element } = createPlaywrightFixture()

  return {
    ...locator,
    async elementHandle() {
      return {
        ...element,
        async evaluate<T, Args extends unknown[]>(
          fn: (target: unknown, ...args: Args) => T,
          ...args: Args
        ) {
          return fn(node, ...args)
        },
      }
    },
  }
}

it('dispatches only changed pointers with element offsets and release pressure', async () => {
  const node = document.body.appendChild(document.createElement('div'))
  const events: Event[] = []

  for (const name of [
    'pointerdown',
    'pointermove',
    'pointerup',
    'pointercancel',
  ]) {
    node.addEventListener(name, event => events.push(event))
  }

  const driver = await createPlaywrightDriver(createSyntheticLocator(node))

  try {
    await driver.press([
      {
        id: 1,
        x: 5,
      },
      {
        id: 2,
        y: 8,
      },
    ])
    await driver.move({
      id: 2,
      x: 10,
      pressure: 0.3,
    })
    await driver.release(1)
    await driver.reset()
    expect(events).toMatchObject([
      {
        type: 'pointerdown',
        pointerId: 1,
        clientX: 25,
        clientY: 30,
        pressure: 0.5,
        buttons: 1,
        timeStamp: 0,
      },
      {
        type: 'pointerdown',
        pointerId: 2,
        clientY: 38,
      },
      {
        type: 'pointermove',
        pointerId: 2,
        clientX: 30,
        pressure: 0.3,
        button: -1,
      },
      {
        type: 'pointerup',
        pointerId: 1,
        buttons: 0,
        pressure: 0,
      },
      {
        type: 'pointercancel',
        pointerId: 2,
        buttons: 0,
        pressure: 0,
      },
    ])
  } finally {
    node.remove()
    await driver.destroy()
  }
})

it('keeps remaining and lifted touches separate in viewport coordinates', async () => {
  const node = document.body.appendChild(
    document.createElementNS('urn:test', 'surface'),
  )
  const events: Event[] = []

  node.addEventListener('touchend', event => events.push(event))
  const locator = createSyntheticLocator(node)
  const scroll = vi.spyOn(locator, 'scrollIntoViewIfNeeded')
  const driver = await createPlaywrightDriver(locator, {
    coordinates: 'viewport',
  })

  try {
    await driver.press([
      {
        id: 1,
        x: 5,
      },
      {
        id: 2,
        y: 8,
        pressure: 0.4,
      },
    ])
    await driver.release(1)
    expect(scroll).not.toHaveBeenCalled()
    expect(events).toMatchObject([
      {
        touches: [
          {
            identifier: 2,
            clientX: 0,
            clientY: 8,
            force: 0.4,
          },
        ],
        changedTouches: [
          {
            identifier: 1,
            clientX: 5,
            clientY: 0,
          },
        ],
      },
    ])
  } finally {
    await driver.destroy()
    node.remove()
  }
})

it('starts the hold after target resolution and keeps advance free of input events', async () => {
  vi.useFakeTimers()

  try {
    const { connect, session, element } = createPlaywrightFixture()

    element.boundingBox.mockImplementationOnce(async () => {
      await new Promise<void>(resolve => {
        setTimeout(resolve, 40)
      })

      return {
        x: 0,
        y: 0,
      }
    })
    const driver = await connect()
    const tap = driver.tap({
      duration: 20,
    })

    await vi.advanceTimersByTimeAsync(59)
    expect(session.send).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(1)
    await tap
    expect(session.send).toHaveBeenCalledTimes(2)
    const advance = driver.advance(25)

    await vi.advanceTimersByTimeAsync(24)
    await expect(driver.press()).rejects.toThrow('Concurrent input')
    await vi.advanceTimersByTimeAsync(1)
    await advance
    expect(session.send).toHaveBeenCalledTimes(2)
    await driver.destroy()
  } finally {
    vi.useRealTimers()
  }
})

it('rejects empty contact batches without releasing an active pointer', async () => {
  const { connect, session } = createPlaywrightFixture()
  const driver = await connect()

  await expect(driver.press([])).rejects.toThrow('Empty contact list')
  await driver.press()
  await expect(driver.move([])).rejects.toThrow('Empty contact list')
  await expect(driver.release([])).rejects.toThrow('Empty contact list')
  expect(driver.points).toHaveLength(1)
  expect(session.send).toHaveBeenCalledOnce()
  await driver.release()
  await driver.destroy()
})
