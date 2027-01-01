import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mountPressButton(button: HTMLButtonElement) {
  const { dataset } = button
  const gesture = createGesture({
    onInput(frame) {
      if (frame.type === 'cancel') {
        dataset['press'] = 'cancel'
      }
    },
    onTap() {
      dataset['press'] = 'tap'
    },
    onLongPress() {
      dataset['press'] = 'hold'
    },
  })
  const detach = bindGesture(button, gesture)

  dataset['press'] = 'idle'

  return () => {
    detach()
    gesture.destroy()
  }
}

export { consumeScroll, bindWheel } from 'one-touch/dom'
