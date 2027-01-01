import { INPUT_TYPE } from '@one-touch/core'
import type { GestureInput, Point, TouchPoint } from '@one-touch/core'
import { DEFAULT_PRESSURE, POINTER_EVENTS } from '../constants.ts'
import { PLAYWRIGHT_MODE, PLAYWRIGHT_COORDINATES } from './constants.ts'
import type { PlaywrightDriverOptions } from './types.ts'

/**
 * DevTools Protocol method used to send and cancel touch sequences.
 */
const CDP_DISPATCH_TOUCH_EVENT = 'Input.dispatchTouchEvent'

/**
 * Playwright browser engine that supports the CDP touch transport.
 */
const CDP_BROWSER_NAME = 'chromium'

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
 * Data copied into the page by Playwright.
 */
type DispatchPayload = {
  /**
   * Input snapshot to dispatch.
   */
  frame: GestureInput
  /**
   * Viewport offset in CSS pixels.
   */
  offset: Point
  /**
   * Pass the fallback explicitly because browser callbacks cannot access module bindings.
   */
  defaultPressure: number
  /**
   * Native pointer event resolved before the callback crosses into the page.
   */
  name: (typeof POINTER_EVENTS)[keyof typeof POINTER_EVENTS]
  /**
   * Released contacts have no pressed buttons or pressure.
   */
  isRelease: boolean
  /**
   * Movement leaves the current button unchanged.
   */
  isMove: boolean
}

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
    method: typeof CDP_DISPATCH_TOUCH_EVENT,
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
 * Translate a contact snapshot into a Chromium touch command.
 * @param session - Chromium protocol session reserved for this page.
 * @param input - Normalized frame to dispatch.
 * @param origin - Coordinate origin in viewport pixels.
 * @returns The protocol request for this touch transition.
 */
function dispatchCDP(session: CDPSession, input: GestureInput, origin: Point) {
  // An empty touchEnd releases every finger. A partial lift names the lifted IDs.
  const contacts =
    input.type === INPUT_TYPE.end && input.points.length
      ? input.changedPoints
      : input.points

  return session.send(CDP_DISPATCH_TOUCH_EVENT, {
    type: CDP_TOUCH_EVENTS[input.type],
    touchPoints: contacts.map(({ id, x, y, pressure }) => ({
      id,
      x: x + origin.x,
      y: y + origin.y,
      force: pressure ?? DEFAULT_PRESSURE,
    })),
  })
}

/**
 * Keep all event construction inside the serialized browser callback.
 * @param node - Resolved browser element receiving the synthetic event.
 * @param sample - Normalized frame, viewport offset in pixels and fallback pointer pressure.
 */
function dispatchSynthetic(
  node: unknown,
  { frame, offset, defaultPressure, name, isRelease, isMove }: DispatchPayload,
) {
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

  /**
   * Apply the simulated timestamp before dispatching a touch event.
   */
  function dispatchTouchEvent(event: Event) {
    Object.defineProperty(event, 'timeStamp', {
      value: timeStamp,
    })
    target.dispatchEvent(event)
  }

  if ('onpointerdown' in target) {
    for (const { id, x, y, pressure } of changedPoints) {
      dispatchTouchEvent(
        new PointerEvent(name, {
          ...init,
          pointerType: 'touch',
          pointerId: id,
          clientX: x + offset.x,
          clientY: y + offset.y,
          buttons: isRelease ? 0 : 1,
          button: isMove ? -1 : 0,
          pressure: isRelease ? 0 : (pressure ?? defaultPressure),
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
  dispatchTouchEvent(event)
}

/**
 * Reject unsupported contexts before opening a debugging session.
 * @param page - Playwright page hosting the target.
 * @returns A Chromium DevTools Protocol session for the target page.
 */
async function openCdpSession<TPage extends Page<TPage>>(page: TPage) {
  const context = page.context()

  if (context.browser()?.browserType().name() !== CDP_BROWSER_NAME) {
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
 * @param locator - Playwright locator for the interaction surface.
 * @param isElementRelative - Whether coordinates start at the target’s top-left corner.
 * @returns The retained element handle and viewport offset for this gesture.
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
 * @param page - Playwright page hosting the target.
 * @param session - Protocol session claiming exclusive touch input on this page.
 */
function reservePageInput(page: object, session: CDPSession) {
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
 * @param target - Element and coordinate origin retained at gesture start.
 * @param input - Normalized frame to dispatch.
 * @param session - Optional protocol session for native Chromium input.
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
      defaultPressure: DEFAULT_PRESSURE,
      name: POINTER_EVENTS[input.type],
      isRelease:
        input.type === INPUT_TYPE.end || input.type === INPUT_TYPE.cancel,
      isMove: input.type === INPUT_TYPE.move,
    })
  }
}

/**
 * Resolve one target per gesture and release page ownership on every exit.
 * @param locator - Playwright locator for the interaction surface.
 * @param mode - Synthetic events or Chromium protocol input.
 * @param coordinates - Element-relative or viewport-relative positions.
 * @returns A transport for frame delivery, interruption and resource cleanup.
 */
export async function createTransport<TPage extends Page<TPage>>(
  locator: Locator<TPage>,
  mode: NonNullable<PlaywrightDriverOptions['mode']>,
  coordinates: NonNullable<PlaywrightDriverOptions['coordinates']>,
) {
  const page = locator.page()
  const session =
    mode === PLAYWRIGHT_MODE.cdp ? await openCdpSession(page) : undefined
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
        reservePageInput(page, session)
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
        await session.send(CDP_DISPATCH_TOUCH_EVENT, {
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
