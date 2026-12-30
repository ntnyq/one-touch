import type { GestureFrame } from 'one-touch'
import { createExclusiveRule, createManager } from 'one-touch/manager'
import { defineRecognizer } from 'one-touch/plugin'
import { createPan } from 'one-touch/recognizers'

declare module 'one-touch/plugin' {
  interface GestureEventMap<TRaw = unknown> {
    edgeDrag: { dx: number; frame: GestureFrame<TRaw> }
  }
}

const edge = defineRecognizer({
  name: 'edgeDrag',
  events: ['edgeDrag'],
  setup({ emit, fail }) {
    let start: number | undefined

    return {
      onFrame(frame) {
        if (frame.isFirst) {
          if (frame.isHandoff === true) {
            start = undefined
            fail()

            return
          }

          start = frame.center.x
        }

        if (start === undefined) {
          return
        }

        if (
          start < 0
          || start > 24
          || frame.points.length !== 1
          || frame.isLast
        ) {
          start = undefined
          fail()

          return
        }

        const dx = frame.center.x - start

        if (frame.type === 'move' && dx >= 60) {
          start = undefined
          emit('edgeDrag', {
            dx,
            frame,
          })
        }
      },
      reset() {
        start = undefined
      },
    }
  },
})

export function createEdgeManager(
  back: () => void,
  drag: (dx: number) => void,
) {
  return createManager({
    plugins: [edge, createPan()],
    rules: [createExclusiveRule('edgeDrag', 'pan')],
    onEdgeDrag: back,
    onPan: ({ movement }) => drag(movement.x),
  })
}
