import { createGesture } from 'one-touch'
import { createTouchHandlers } from 'one-touch/miniprogram'

export function createSurface(report: (action: 'tap' | 'hold') => void) {
  const gesture = createGesture({
    longPress: {
      delay: 500,
    },
    onTap: () => report('tap'),
    onLongPress: () => report('hold'),
  })

  return {
    ...createTouchHandlers(gesture),
    onHide: () => gesture.cancel(),
    onUnload: () => gesture.destroy(),
  }
}
