import { createGesture } from 'one-touch'
import type { TouchEventLike } from 'one-touch'
import { createTouchHandlers } from 'one-touch/miniprogram'

function createPageGestures() {
  const gesture = createGesture({
    onPan: event => console.log(event.movement),
  })

  return {
    gesture,
    ...createTouchHandlers(gesture),
  }
}

const surfaces = new WeakMap<object, ReturnType<typeof createPageGestures>>()

export const page = {
  onLoad(this: object) {
    surfaces.set(this, createPageGestures())
  },
  start(this: object, event: TouchEventLike) {
    return surfaces.get(this)?.onTouchStart(event)
  },
  move(this: object, event: TouchEventLike) {
    return surfaces.get(this)?.onTouchMove(event)
  },
  end(this: object, event: TouchEventLike) {
    return surfaces.get(this)?.onTouchEnd(event)
  },
  cancel(this: object, event: TouchEventLike) {
    return surfaces.get(this)?.onTouchCancel(event)
  },
  onHide(this: object) {
    surfaces.get(this)?.gesture.cancel()
  },
  onUnload(this: object) {
    surfaces.get(this)?.gesture.destroy()
    surfaces.delete(this)
  },
}
