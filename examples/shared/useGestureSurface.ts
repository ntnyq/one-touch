import type { GestureBinding } from 'one-touch/vue'
import { useGesture } from 'one-touch/vue'
import type { ShallowRef } from 'vue'
import { shallowRef } from 'vue'
import { formatTransformMatrix } from './formatTransformMatrix.ts'

export function useGestureSurface(): Pick<
  GestureBinding,
  'gesture' | 'handlers'
> & {
  taps: ShallowRef<number>
  holds: ShallowRef<number>
  result: ShallowRef<string>
} {
  const taps = shallowRef(0)
  const holds = shallowRef(0)
  const result = shallowRef('Ready')
  const { handlers, gesture } = useGesture({
    onTap() {
      taps.value++
      result.value = 'tap'
    },
    onLongPress() {
      holds.value++
      result.value = 'longPress'
    },
    onTransform({ matrix }) {
      result.value = formatTransformMatrix(matrix)
    },
  })

  return {
    taps,
    holds,
    result,
    gesture,
    handlers,
  }
}
