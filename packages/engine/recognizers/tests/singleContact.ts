import type { InputType } from '@one-touch/core'
import { createInput } from '@one-touch/test-utils'

export function createSingleContact(
  type: InputType,
  timeStamp: number,
  x = 0,
  y = 0,
) {
  const point = {
    id: 1,
    x,
    y,
  }

  return createInput(type, {
    timeStamp,
    points: type === 'end' || type === 'cancel' ? [] : [point],
    changedPoints: [point],
  })
}
