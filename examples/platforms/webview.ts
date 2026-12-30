import { createGesture } from 'one-touch'
import type { InputType, TouchEventLike } from 'one-touch'
import { createTouchHandlers } from 'one-touch/miniprogram'

declare const document: { body: { textContent: string } }

const gesture = createGesture({
  onInput(frame) {
    document.body.textContent = JSON.stringify([frame.type, frame.center])
  },
  onPan(frame) {
    document.body.textContent = JSON.stringify(frame.movement)
  },
})
const handlers = createTouchHandlers(gesture)
const phases = {
  start: handlers.onTouchStart,
  move: handlers.onTouchMove,
  end: handlers.onTouchEnd,
  cancel: handlers.onTouchCancel,
}

Object.assign(globalThis, {
  receive(event: TouchEventLike & { phase: InputType }) {
    return phases[event.phase](event)
  },
  hideSurface: () => gesture.cancel(),
  disposeSurface: () => gesture.destroy(),
})
