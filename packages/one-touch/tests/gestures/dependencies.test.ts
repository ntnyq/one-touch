import { createGestureDriver } from '@one-touch/test-utils'
import { expect, expectTypeOf, it } from 'vitest'
import { createManager } from '../../src/manager.ts'
import { definePlugin } from '../../src/plugin.ts'
import {
  createTap,
  createLongPress,
  createSwipe,
} from '../../src/recognizers.ts'

it('observes delayed recognizers without application listeners', () => {
  const tap = createTap({
    doubleTap: {
      interval: 150,
    },
  })
  const hold = createLongPress({
    delay: 300,
  })
  const swipe = createSwipe()
  const calls: string[] = []
  const observer = definePlugin({
    name: 'observer',
    requires: [tap, hold, swipe],
    events: [],
    setup({ getExtension, subscribe }) {
      const taps = getExtension('tap')
      const holds = getExtension('longPress')

      subscribe('singleTap', frame => {
        expectTypeOf(frame.center.x).toEqualTypeOf<number>()
        expect(taps.hasPendingTap()).toBe(false)
        calls.push('singleTap')
      })
      subscribe('longPress', () => {
        expect(holds.isPending()).toBe(false)
        calls.push('longPress')
      })

      return {}
    },
  })
  const driver = createGestureDriver(clock =>
    createManager({
      plugins: [tap, hold, swipe, observer],
      clock,
    }),
  )
  const { extensions } = driver.gesture

  driver.press()
  expect(extensions.longPress.isPending()).toBe(true)
  driver.release()
  expect(extensions.longPress.isPending()).toBe(false)
  expect(extensions.tap.hasPendingTap()).toBe(true)
  driver.advance(150)
  driver.press()
  driver.advance(300)
  driver.release()
  expect(calls).toStrictEqual(['singleTap', 'longPress'])
  driver.destroy()

  function invalid(ctx: Parameters<typeof observer.setup>[0]) {
    // @ts-expect-error Swipe provides events only.
    ctx.getExtension('swipe')
    // @ts-expect-error Only direct dependencies may be observed.
    ctx.subscribe('pan', () => {})
  }

  expectTypeOf(invalid).toBeFunction()
})
