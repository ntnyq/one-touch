import { INPUT_TYPE } from '@one-touch/core'
import type { GestureInput, Point, TouchPoint } from '@one-touch/core'
import { PLAYWRIGHT_MODE, PLAYWRIGHT_COORDINATES } from './constants.ts'
import type { PlaywrightDriverOptions } from './types.ts'

/**
 * Data copied into the page by Playwright.
 */
type DispatchPayload = { frame: GestureInput; offset: Point }

/**
 * Structural handles keep browser and runner declarations out of consumer types.
 */
type ElementHandle = {
  boundingBox(): Promise<Point | null>
  dispose(): Promise<void>
  evaluate(fn: (element: unknown) => boolean): Promise<boolean>
  evaluate(
    fn: (element: unknown, data: DispatchPayload) => void,
    data: DispatchPayload,
  ): Promise<unknown>
}

/**
 * Protocol commands used by the touch transport.
 */
type CDPSession = {
  detach(): Promise<void>
  send(
    method: 'Input.dispatchTouchEvent',
    params: {
      type: (typeof CDP_TOUCH_EVENTS)[keyof typeof CDP_TOUCH_EVENTS]
      touchPoints: Array<Point & { id: number; force: number }>
    },
  ): Promise<unknown>
}

/**
 * The page owns browser input state independently of individual locators.
 */
export type Page<TPage> = {
  context(): {
    browser(): { browserType(): { name(): string } } | null
    newCDPSession(page: TPage): Promise<CDPSession>
  }
  evaluate(fn: () => boolean): Promise<boolean>
  isClosed(): boolean
}

/**
 * Minimal Playwright locator used by both delivery modes.
 */
export type Locator<TPage> = {
  page(): TPage
  scrollIntoViewIfNeeded(): Promise<void>
  elementHandle(): Promise<ElementHandle>
}

/**
 * Chromium shares touch state across sessions attached to the same page.
 */
const sessionByPage = new WeakMap<object, CDPSession>()

/**
 * Protocol event names for normalized input phases.
 */
const CDP_TOUCH_EVENTS = {
  /**
   * Add contacts.
   */
  start: 'touchStart',
  /**
   * Update active contacts.
   */
  move: 'touchMove',
  /**
   * Release contacts.
   */
  end: 'touchEnd',
  /**
   * Interrupt the entire sequence.
   */
  cancel: 'touchCancel',
} as const

/**
 * Translate a contact snapshot into a Chromium touch command.
 */
function dispatchCDP(session: CDPSession, input: GestureInput, origin: Point) {
  // An empty touchEnd releases every finger. A partial lift names the lifted IDs.
  const contacts =
    input.type === INPUT_TYPE.end && input.points.length
      ? input.changedPoints
      : input.points

  return session.send('Input.dispatchTouchEvent', {
    type: CDP_TOUCH_EVENTS[input.type],
    touchPoints: contacts.map(({ id, x, y, pressure }) => ({
      id,
      x: x + origin.x,
      y: y + origin.y,
      force: pressure ?? 0.5,
    })),
  })
}

/**
 * Keep all event construction inside the serialized browser callback.
 */
function dispatchSynthetic(node: unknown, { frame, offset }: DispatchPayload) {
  if (!(node instanceof Element)) {
    throw new Error('Expected an element')
  }

  const target = node
  const { type, timeStamp, points, changedPoints } = frame
  const init = {
    bubbles: true,
    cancelable: true,
    composed: true,
  }

  function dispatch(event: Event) {
    Object.defineProperty(event, 'timeStamp', {
      value: timeStamp,
    })
    target.dispatchEvent(event)
  }

  if ('onpointerdown' in target) {
    const name = {
      start: 'pointerdown',
      move: 'pointermove',
      end: 'pointerup',
      cancel: 'pointercancel',
    }[type]
    const isRelease = type === 'end' || type === 'cancel'

    for (const { id, x, y, pressure } of changedPoints) {
      dispatch(
        new PointerEvent(name, {
          ...init,
          pointerType: 'touch',
          pointerId: id,
          clientX: x + offset.x,
          clientY: y + offset.y,
          buttons: isRelease ? 0 : 1,
          button: type === 'move' ? -1 : 0,
          pressure: isRelease ? 0 : (pressure ?? 0.5),
        }),
      )
    }

    return
  }

  function createTouch(point: TouchPoint) {
    return {
      identifier: point.id,
      clientX: point.x + offset.x,
      clientY: point.y + offset.y,
      force: point.pressure,
    }
  }

  const event = new Event(`touch${type}`, init)

  Object.assign(event, {
    touches: points.map(createTouch),
    changedTouches: changedPoints.map(createTouch),
  })
  dispatch(event)
}

/**
 * Reject unsupported contexts before opening a debugging session.
 */
async function openSession<TPage extends Page<TPage>>(page: TPage) {
  const context = page.context()

  if (context.browser()?.browserType().name() !== 'chromium') {
    throw new Error('CDP requires Chromium')
  }

  if (!(await page.evaluate(() => navigator.maxTouchPoints > 0))) {
    throw new Error('CDP requires hasTouch')
  }

  return context.newCDPSession(page)
}

/**
 * Finish asynchronous cleanup while preserving the original failure.
 * @param cleanup - Resource release to attempt before rejecting.
 */
export async function cleanupAfterFailure(cleanup: () => Promise<void>) {
  try {
    await cleanup()
  } catch {
    /* Preserve the first error. */
  }
}

/**
 * Keep the initial coordinate origin stable across scrolling and layout shifts.
 */
async function resolveTarget<TPage>(
  locator: Locator<TPage>,
  isElementRelative: boolean,
) {
  if (isElementRelative) {
    await locator.scrollIntoViewIfNeeded()
  }

  const element = await locator.elementHandle()

  try {
    const box = await element.boundingBox()

    if (!box) {
      throw new Error('Target not visible')
    }

    return {
      element,
      origin: {
        x: isElementRelative ? box.x : 0,
        y: isElementRelative ? box.y : 0,
      },
    }
  } catch (error) {
    await cleanupAfterFailure(() => element.dispose())

    throw error
  }
}

/**
 * Reserve before the first await so simultaneous presses cannot race.
 */
function reserve(page: object, session: CDPSession) {
  if (sessionByPage.has(page)) {
    throw new Error('Concurrent CDP input on the same page')
  }

  sessionByPage.set(page, session)
}

/**
 * Hold the resolved node for the gesture so a replacement cannot inherit input.
 */
type ResolvedTarget = Awaited<ReturnType<typeof resolveTarget>>

/**
 * Check the pinned node before dispatching to the element or the browser.
 */
async function dispatchFrame(
  target: ResolvedTarget,
  input: GestureInput,
  session?: CDPSession,
) {
  if (
    !(await target.element.evaluate(
      node => node instanceof Element && node.isConnected,
    ))
  ) {
    throw new Error('Target detached')
  }

  if (session) {
    await dispatchCDP(session, input, target.origin)
  } else {
    await target.element.evaluate(dispatchSynthetic, {
      frame: input,
      offset: target.origin,
    })
  }
}

/**
 * Resolve one target per gesture and release page ownership on every exit.
 */
export async function createTransport<TPage extends Page<TPage>>(
  locator: Locator<TPage>,
  mode: NonNullable<PlaywrightDriverOptions['mode']>,
  coordinates: NonNullable<PlaywrightDriverOptions['coordinates']>,
) {
  const page = locator.page()
  const session =
    mode === PLAYWRIGHT_MODE.cdp ? await openSession(page) : undefined
  let target: ResolvedTarget | undefined

  async function release() {
    const previous = target

    target = undefined

    if (session && sessionByPage.get(page) === session) {
      sessionByPage.delete(page)
    }

    await previous?.element.dispose()
  }

  async function send(input: GestureInput) {
    if (!target) {
      if (session) {
        reserve(page, session)
      }

      target = await resolveTarget(
        locator,
        coordinates === PLAYWRIGHT_COORDINATES.element,
      )
    }

    await dispatchFrame(target, input, session)

    if (!input.points.length) {
      await release()
    }
  }

  async function abort() {
    try {
      if (session && target && !page.isClosed()) {
        await session.send('Input.dispatchTouchEvent', {
          type: CDP_TOUCH_EVENTS.cancel,
          touchPoints: [],
        })
      }
    } finally {
      await release()
    }
  }

  async function close() {
    try {
      await release()
    } finally {
      if (!page.isClosed()) {
        await session?.detach()
      }
    }
  }

  return {
    isPageClosed: () => page.isClosed(),
    send,
    abort,
    close,
  }
}
