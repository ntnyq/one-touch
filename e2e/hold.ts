import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

const element = document.createElement('div')

element.id = 'hold'
element.style.height = '180px'
document.body.prepend(element)
const gesture = createGesture({
  longPress: {
    delay: 250,
  },
  onLongPress: () => element.setAttribute('data-held', 'yes'),
})
const detach = bindGesture(element, gesture, {
  touchAction: 'none',
})

window.addEventListener(
  'pagehide',
  () => {
    detach()
    gesture.destroy()
  },
  {
    once: true,
  },
)
