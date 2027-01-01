import { createSession } from '@one-touch/core'
import { bindMiniGame, createTouchHandlers } from '@one-touch/miniprogram'
import { createBasicGesture } from '@one-touch/recognizers'
import { expect, it, vi } from 'vitest'
import { createTestClock } from '../src/index.ts'
import {
  createMiniGameDriver,
  createMiniProgramDriver,
} from '../src/miniprogram.ts'

it('delivers touch lists, timestamps, force and cancellation through component handlers', () => {
  const gesture = createSession()
  const driver = createMiniProgramDriver(createTouchHandlers(gesture))

  driver.press([
    {
      id: 0,
      x: 8,
      pressure: 0,
    },
    {
      id: 2,
    },
  ])
  driver.advance(16)
  driver.move({
    id: 2,
    x: 12,
  })
  driver.release(2)
  expect(gesture.getState()?.rawEvent).toMatchObject({
    type: 'touchend',
    timeStamp: 16,
    touches: [
      {
        identifier: 0,
        clientX: 8,
        force: 0,
      },
    ],
    changedTouches: [
      {
        identifier: 2,
        clientX: 12,
      },
    ],
  })
  driver.destroy()
  expect(gesture.getState()).toBeUndefined()
  gesture.destroy()
})

it('shares time with the manager and detaches mini game listeners', () => {
  const clock = createTestClock()
  const onLongPress = vi.fn<() => void>()
  const gesture = createBasicGesture({
    clock,
    onLongPress,
    longPress: {
      delay: 20,
    },
  })
  const driver = createMiniGameDriver(clock)
  const unbind = bindMiniGame(driver.target, gesture)

  driver.press()
  driver.advance(20)
  expect(onLongPress).toHaveBeenCalledOnce()
  driver.cancel()
  unbind()
  driver.tap({
    duration: 30,
  })
  expect(onLongPress).toHaveBeenCalledOnce()
  driver.destroy()
  gesture.destroy()
})
