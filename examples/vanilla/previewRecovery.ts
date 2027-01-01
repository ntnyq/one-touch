import type { GestureInput, TouchPoint, Point } from 'one-touch/core'
import { createManager } from 'one-touch/manager'
import { createPan } from 'one-touch/recognizers'
import type { createPreview } from './playground.ts'

type Preview = ReturnType<typeof createPreview>

function findRetainedTouch(
  active: readonly TouchPoint[],
  input: GestureInput,
  capturedId?: number,
) {
  const previous = active.find(point => point.id === capturedId)
  const [changed] = input.changedPoints

  if (
    previous
    && active.length === 2
    && input.points.length === 1
    && input.points[0]?.id === previous.id
    && input.changedPoints.length === 1
    && changed?.id !== previous.id
    && active.some(point => point.id === changed?.id)
  ) {
    return previous
  }

  return undefined
}

function createRecoveryPan(preview: Preview) {
  let offset: Point = {
    x: 0,
    y: 0,
  }

  function applyPanDelta({ movement }: { movement: Point }) {
    preview.translate({
      x: movement.x - offset.x,
      y: movement.y - offset.y,
    })
    offset = movement
  }

  const pan = createManager({
    plugins: [createPan()],
    onPan: applyPanDelta,
    onPanEnd: applyPanDelta,
  })

  function resume(origin: TouchPoint, input: GestureInput) {
    const { timeStamp, points, changedPoints } = input

    if (
      !Number.isFinite(timeStamp)
      || ![...points, ...changedPoints].every(
        p => Number.isFinite(p.x) && Number.isFinite(p.y),
      )
    ) {
      return undefined
    }

    if (!pan.getState()) {
      if (input.type === 'end') {
        return undefined
      }

      // A fresh clock at this sample discards all pre-cancel momentum.
      offset = {
        x: 0,
        y: 0,
      }
      pan.feed({
        type: 'start',
        isHandoff: true,
        timeStamp,
        points: [origin],
        changedPoints: [origin],
      })
    }

    return pan.feed(input)
  }

  return {
    resume,
    cancel: () => pan.cancel(),
    destroy: () => pan.destroy(),
  }
}

function matchesRetainedTouch(
  input: GestureInput,
  id: number,
  capturedId?: number,
) {
  if (input.changedPoints.length !== 1 || input.changedPoints[0]?.id !== id) {
    return false
  }

  if (input.type === 'end') {
    return !input.points.length
  }

  return (
    input.type === 'move'
    && input.points.length === 1
    && input.points[0]?.id === id
    && capturedId === id
  )
}

function mapGestureInput(
  input: GestureInput,
  mapPoint: (point: Point) => Point,
) {
  function mapTouchPoint(point: TouchPoint) {
    const { x, y } = mapPoint(point)

    return {
      ...point,
      x,
      y,
    }
  }

  return {
    type: input.type,
    timeStamp: input.timeStamp,
    points: input.points.map(mapTouchPoint),
    changedPoints: input.changedPoints.map(mapTouchPoint),
  }
}

// Replay complete snapshots from a single surface. Only the host can confirm
// continued ownership, e.g. via hasPointerCapture after a pointercancel.
export function createPreviewRecovery(
  preview: Preview,
  mapPoint: (point: Point) => Point = point => point,
) {
  const { gesture } = preview
  let survivor: TouchPoint | undefined
  const pan = createRecoveryPan(preview)

  function cancel() {
    survivor = undefined
    pan.cancel()
    gesture.cancel()
  }

  function feed(input: GestureInput, capturedId?: number) {
    if (survivor) {
      if (!matchesRetainedTouch(input, survivor.id, capturedId)) {
        cancel()

        return undefined
      }

      try {
        return pan.resume(survivor, mapGestureInput(input, mapPoint))
      } finally {
        if (input.type === 'end') {
          cancel()
        }
      }
    }

    const snapshot = mapGestureInput(input, mapPoint)

    if (input.type === 'cancel') {
      survivor = findRetainedTouch(
        gesture.getState()?.points ?? [],
        input,
        capturedId,
      )

      if (survivor) {
        preview.commit()
      }

      // The original manager always receives a whole-session cancellation.
      snapshot.points = []
    }

    return gesture.feed(snapshot)
  }

  return {
    feed,
    cancel,
    destroy() {
      survivor = undefined
      pan.destroy()
      gesture.destroy()
    },
  }
}
