import type { GestureInstance } from 'one-touch'
import { createGesture } from 'one-touch'

export function createPressSurface(
  report: (result: string) => void,
): GestureInstance {
  return createGesture({
    only: ['tap', 'longPress', 'pan'],
    onTap: () => report('Tap'),
    onLongPress: () => report('Long press'),
    onPan({ movement }) {
      report(`Pan (${Math.round(movement.x)}, ${Math.round(movement.y)})`)
    },
    onPanCancel: () => report('Cancelled'),
  })
}
