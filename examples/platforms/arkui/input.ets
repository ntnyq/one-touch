import type { Contact, Surface } from './gesture.js'

function snapshot(point: TouchObject): Contact {
  return { id: point.id, x: point.x, y: point.y }
}

export function forwardTouch(surface: Surface, event: TouchEvent): void {
  let phase: string
  switch (event.type) {
    case TouchType.Down:
      phase = 'start'
      break
    case TouchType.Move:
      phase = 'move'
      break
    case TouchType.Up:
      phase = 'end'
      break
    case TouchType.Cancel:
    default:
      surface.cancel()
      return
  }
  surface.feed(phase, event.timestamp, event.touches.map(snapshot), event.changedTouches.map(snapshot))
}
