import type { TouchEventLike } from 'one-touch'
import { createTouchHandlers } from 'one-touch/miniprogram'
import { createPressSurface } from '../shared/pressSurface.ts'

interface PageHost {
  setData(data: { result: string }): void
}

function createPageGestures(host: PageHost) {
  const gesture = createPressSurface(result => {
    host.setData({
      result,
    })
  })

  return {
    gesture,
    ...createTouchHandlers(gesture),
  }
}

const surfaces = new WeakMap<object, ReturnType<typeof createPageGestures>>()

export const page = {
  data: {
    result: 'Ready',
  },
  onLoad(this: PageHost) {
    surfaces.get(this)?.gesture.destroy()
    surfaces.set(this, createPageGestures(this))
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
