import { createGestureDriver } from '@one-touch/test-utils'
import { createGesture } from 'one-touch'
import { expect, it } from 'vitest'

it('suppresses tap after a hold and clears a cancelled hold', () => {
  const events: string[] = []
  const driver = createGestureDriver(clock =>
    createGesture({
      clock,
      longPress: {
        delay: 500,
      },
      onLongPress: () => events.push('hold'),
      onTap: () => events.push('tap'),
    }),
  )

  try {
    driver.press()
    driver.advance(499)
    expect(events).toStrictEqual([])
    driver.advance(1)
    driver.release()
    expect(events).toStrictEqual(['hold'])

    driver.press()
    driver.advance(250)
    driver.cancel()
    driver.advance(500)
    expect(events).toStrictEqual(['hold'])
    driver.press()
    driver.advance(20)
    driver.release()
    expect(events).toStrictEqual(['hold', 'tap'])
  } finally {
    driver.destroy()
  }
})
