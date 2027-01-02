// @vitest-environment happy-dom
/// <reference lib="dom" />
import { createTestClock } from '@one-touch/test-utils'
import { createGesture } from 'one-touch'
import { createLongPressZoom } from 'one-touch/recognizers'
import { createElement, StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { createNativeTouchHandlers, useNativeGesture } from '../src/index.ts'

const touch = {
  identifier: '0',
  pageX: 7,
  pageY: 12,
  force: 0,
}

function createNativeTouchEvent(
  timestamp: number,
  touches = [touch],
  changedTouches = [touch],
) {
  return {
    nativeEvent: {
      timestamp,
      touches,
      changedTouches,
    },
  }
}

it('scopes root coordinates, copies pressure and retains the native wrapper', () => {
  const gesture = createGesture()
  const handlers = createNativeTouchHandlers(gesture)
  const event = createNativeTouchEvent(12, [
    touch,
    {
      ...touch,
      identifier: '2',
    },
  ])
  const frame = handlers.onTouchStart(event)

  expect(frame?.points).toStrictEqual([
    {
      id: 0,
      x: 7,
      y: 12,
      pressure: 0,
    },
  ])
  expect(frame?.rawEvent).toBe(event)
  expect(frame?.timeStamp).toBe(12)
  const second = {
    ...touch,
    identifier: '1',
    pageX: 17,
  }

  handlers.onTouchStart(createNativeTouchEvent(15, [touch, second], [second]))
  expect(
    handlers.onTouchMove(createNativeTouchEvent(20, [second, touch]))?.center.x,
  ).toBe(12)
  expect(
    handlers.onTouchEnd(createNativeTouchEvent(25, [touch], [second]))?.points,
  ).toHaveLength(1)
  expect(handlers.onTouchCancel(createNativeTouchEvent(30, []))?.type).toBe(
    'cancel',
  )
  gesture.destroy()
})

it('updates callbacks through a hold and disposes timers across remounts', () => {
  const clock = createTestClock()
  const plugins = [createLongPressZoom()] as const
  const root = createRoot(document.createElement('div'))
  const log = vi.fn<(label: string, y: number) => void>()
  let binding: ReturnType<typeof useNativeGesture> | undefined

  function Surface({ label }: { label: string }) {
    binding = useNativeGesture({
      clock,
      plugins,
      options: {
        longPressZoom: {
          delay: 450,
        },
      },
      onLongPressZoomStart: e => log(label, e.origin.y),
    })

    return null
  }

  function renderSurface(label: string) {
    flushSync(() =>
      root.render(
        createElement(
          StrictMode,
          null,
          createElement(Surface, {
            label,
          }),
        ),
      ),
    )

    return binding!
  }

  const first = renderSurface('first')

  expect(first.gesture.getDependencyGraph()?.nodes).toContain('longPressZoom')
  first.handlers.onTouchStart(createNativeTouchEvent(0))
  expect(renderSurface('updated')).toBe(first)
  clock.advance(450)
  expect(log).toHaveBeenCalledExactlyOnceWith('updated', 12)
  first.handlers.onTouchEnd(createNativeTouchEvent(510, []))
  first.handlers.onTouchStart(createNativeTouchEvent(540))
  flushSync(() => root.render(null))
  expect(first.gesture.getPlugins()).toBeUndefined()
  expect(clock.getPendingCount()).toBe(0)
  expect(
    first.handlers.onTouchStart(createNativeTouchEvent(600)),
  ).toBeUndefined()
  const second = renderSurface('new')

  expect(second.gesture.getPluginOptions('pan')).toBeDefined()
  second.handlers.onTouchStart(createNativeTouchEvent(700))
  clock.advance(500)
  expect(log).toHaveBeenLastCalledWith('new', 12)
  root.unmount()
})

it.each(['onTouchEnd', 'onTouchCancel'] as const)(
  'clears a rejected %s before the same identifier is reused',
  phase => {
    const gesture = createGesture()
    const handlers = createNativeTouchHandlers(gesture)
    const error = new Error('rejected input')

    handlers.onTouchStart(createNativeTouchEvent(1))
    vi.spyOn(gesture, 'feed').mockImplementationOnce(() => {
      throw error
    })
    expect(() => handlers[phase](createNativeTouchEvent(2, []))).toThrow(error)
    expect(gesture.getState()).toBeUndefined()
    expect(handlers.onTouchStart(createNativeTouchEvent(3))?.isFirst).toBe(true)
    gesture.destroy()
  },
)

it('preserves the active native contact when a move is rejected', () => {
  const gesture = createGesture()
  const handlers = createNativeTouchHandlers(gesture)

  handlers.onTouchStart(createNativeTouchEvent(1))
  const before = gesture.getState()

  vi.spyOn(gesture, 'feed').mockImplementationOnce(() => {
    throw new Error('move')
  })
  expect(() => handlers.onTouchMove(createNativeTouchEvent(2))).toThrow('move')
  expect(gesture.getState()).toBe(before)
  expect(handlers.onTouchEnd(createNativeTouchEvent(3, []))?.isLast).toBe(true)
  gesture.destroy()
})

it('distinguishes blank identifiers from contact zero and preserves missing force', () => {
  const gesture = createGesture()
  const handlers = createNativeTouchHandlers(gesture)
  const blank = {
    ...touch,
    identifier: '  ',
  }

  expect(
    handlers.onTouchStart(createNativeTouchEvent(1, [blank], [blank])),
  ).toBeUndefined()
  const contact = {
    identifier: 0,
    pageX: 4,
    pageY: 9,
  }
  const frame = handlers.onTouchStart({
    nativeEvent: {
      timestamp: 2,
      touches: [contact],
      changedTouches: [contact],
    },
  })

  expect(frame?.points).toStrictEqual([
    {
      id: 0,
      x: 4,
      y: 9,
    },
  ])
  expect(
    handlers.onTouchEnd(createNativeTouchEvent(3, [], [blank]))?.type,
  ).toBe('cancel')
  expect(gesture.getState()).toBeUndefined()
  gesture.destroy()
})

it('drops a stale release after an optionless native hook unmounts', () => {
  const root = createRoot(document.createElement('div'))
  const bindings: ReturnType<typeof useNativeGesture>[] = []

  function Surface() {
    bindings.push(useNativeGesture())

    return null
  }

  flushSync(() => root.render(createElement(Surface)))
  const binding = bindings.at(-1)

  expect(
    binding?.handlers.onTouchStart(createNativeTouchEvent(1))?.isFirst,
  ).toBe(true)
  root.unmount()
  expect(
    binding?.handlers.onTouchEnd(createNativeTouchEvent(2, [])),
  ).toBeUndefined()
  expect(binding?.gesture.getState()).toBeUndefined()
  expect(binding?.gesture.getPlugins()).toBeUndefined()
})
