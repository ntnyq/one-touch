import type { InputType } from 'one-touch/core'

export function createGestureFrame(
  type: InputType,
  timeStamp: number,
  ...positions: [x: number, y: number, id?: number][]
) {
  const changedPoints = positions.map(([x, y, id], index) => ({
    x,
    y,
    id: id ?? index,
  }))

  return {
    type,
    timeStamp,
    changedPoints,
    points: type === 'end' ? [] : changedPoints,
  }
}
