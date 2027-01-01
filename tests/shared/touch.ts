export function createTouchPoint(
  identifier: number,
  clientX: number,
  clientY = 0,
) {
  return {
    identifier,
    clientX,
    clientY,
  }
}
