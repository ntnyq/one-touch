import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
import { assert, expect, expectTypeOf, it } from 'vitest'
import { effectScope } from 'vue'
import { definePlugin } from '../../src/plugin.ts'
import { useGesture as useReactGesture } from '../../src/react.ts'
import type { GestureBinding as ReactBinding } from '../../src/react.ts'
import { useGesture, vGesture } from '../../src/vue.ts'
import type { GestureBinding as VueBinding } from '../../src/vue.ts'

declare module 'one-touch/plugin' {
  interface GestureEventMap<TRaw = unknown> {
    surfaceStart: { x: number; raw?: TRaw }
  }
}

const marker = definePlugin({
  name: 'marker',
  events: ['surfaceStart'],
  setup({ emit }) {
    return {
      onFrame(frame) {
        if (frame.isFirst) {
          emit('surfaceStart', {
            x: frame.center.x,
          })
        }
      },
    }
  },
})

it('exposes equivalent typed bindings through both framework entries', () => {
  expectTypeOf<ReactBinding<string>['handlers']>().toEqualTypeOf<
    VueBinding<string>['handlers']
  >()
  expect(useReactGesture).toBeTypeOf('function')
  expect(vGesture.mounted).toBeTypeOf('function')
  const scope = effectScope()
  const log: number[] = []
  const surface = scope.run(() =>
    useGesture({
      plugins: [marker],
      onSurfaceStart(event) {
        expectTypeOf(event.x).toEqualTypeOf<number>()
        log.push(event.x)
      },
    }),
  )

  assert.isDefined(surface)
  const driver = createMiniProgramDriver(surface.handlers)

  driver.press({
    x: 42,
    y: 10,
  })
  expect(log).toStrictEqual([42])
  scope.stop()
  expect(surface.gesture.getState()).toBeUndefined()
  driver.destroy()
})

it('preserves typed raw input and excludes unregistered gesture callbacks', () => {
  const scope = effectScope()

  const details: (string | undefined)[] = []

  scope.run(() => {
    const { handlers } = useGesture<{ detail: string }>({
      onTap(frame) {
        details.push(frame.rawEvent?.detail)
        expectTypeOf(frame.rawEvent?.detail).toEqualTypeOf<string | undefined>()
      },
    })
    const touch = {
      identifier: 1,
      clientX: 0,
      clientY: 0,
    }
    const start = {
      detail: 'start',
      timeStamp: 0,
      touches: [touch],
      changedTouches: [touch],
    }

    handlers.onTouchStart(start)
    handlers.onTouchEnd({
      ...start,
      touches: [],
      detail: 'release',
      timeStamp: 10,
    })
    useGesture({
      // @ts-expect-error Custom callbacks require the corresponding plugin.
      onSurfaceStart: () => {},
    })
  })
  expect(details).toStrictEqual(['release'])
  scope.stop()
})
