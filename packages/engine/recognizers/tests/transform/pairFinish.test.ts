import { createGestureDriver } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import { createBasicGesture } from '../../src/index.ts'

it.each(['end', 'cancel'] as const)(
  'retains the last pair measurements on %s',
  type => {
    const end = vi.fn<(event: unknown) => void>()
    const cancel = vi.fn<(event: unknown) => void>()
    const [finish, unexpected] = {
      end: [end, cancel],
      cancel: [cancel, end],
    }[type]
    const driver = createGestureDriver(clock =>
      createBasicGesture({
        clock,
        pinch: {
          maxScale: 1.5,
        },
        onPinchEnd: end,
        onPinchCancel: cancel,
        onRotateEnd: end,
        onRotateCancel: cancel,
        onTwoFingerPanEnd: end,
        onTwoFingerPanCancel: cancel,
      }),
    )

    driver.press([
      {
        id: 1,
      },
      {
        id: 2,
        x: 10,
      },
    ])
    driver.advance(10)
    driver.move([
      {
        id: 1,
        x: 15,
        y: -10,
      },
      {
        id: 2,
        x: 15,
        y: 10,
      },
    ])
    driver.advance(10)
    const finishInput = {
      end: () => driver.release([1, 2]),
      cancel: driver.cancel,
    }

    finishInput[type]()

    expect(unexpected).not.toHaveBeenCalled()
    expect(finish).toHaveBeenCalledTimes(3)
    expect(finish).toHaveBeenCalledWith(
      expect.objectContaining({
        scale: 1.5,
        deltaScale: 1,
      }),
    )
    expect(finish).toHaveBeenCalledWith(
      expect.objectContaining({
        rotation: 90,
        deltaRotation: 0,
      }),
    )
    expect(finish).toHaveBeenCalledWith(
      expect.objectContaining({
        movement: {
          x: 10,
          y: 0,
        },
        delta: {
          x: 0,
          y: 0,
        },
      }),
    )
    driver.destroy()
  },
)
