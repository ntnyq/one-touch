import { expect, it, vi } from 'vitest'
import { createPlaywrightDriver } from '../src/playwright.ts'

function createPlaywrightFixture() {
  const session = {
    send: vi.fn<() => Promise<void>>(async () => {}),
    detach: vi.fn<() => Promise<void>>(async () => {}),
  }
  const context = {
    browser() {
      return {
        browserType() {
          return {
            name: () => 'chromium',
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
    boundingBox: vi.fn<() => Promise<{ x: number; y: number }>>(async () => ({
      x: 20,
      y: 30,
    })),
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
