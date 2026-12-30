import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'
import { clamp } from 'one-touch/physics'

export function mountCarousel(
  frame: HTMLElement,
  count: number,
  render: (index: number) => void,
) {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError('Expected at least one slide')
  }

  let index = 0
  const width = () => Math.max(1, frame.clientWidth)
  const gesture = createGesture({
    pan: {
      axis: 'x',
      shouldLockAxis: true,
    },
    onPan({ movement }) {
      const offset = clamp(-movement.x / width(), -1, 1)

      render(clamp(index + offset, 0, count - 1))
    },
    onPanEnd({ movement, releaseVelocity }) {
      const dx = movement.x
      const vx = releaseVelocity.x
      const flick = Math.abs(vx) >= 0.5 && dx * vx > 0

      if (flick || Math.abs(dx) >= width() / 3) {
        index = clamp(index - Math.sign(dx), 0, count - 1)
      }

      render(index)
    },
    onPanCancel: () => render(index),
  })

  render(index)
  const unbind = bindGesture(frame, gesture, {
    touchAction: 'pan-y',
  })

  return () => {
    unbind()
    gesture.destroy()
  }
}
