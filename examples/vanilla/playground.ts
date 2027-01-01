import { createGesture } from 'one-touch'
import type { GestureInstance, Point, TransformEvent } from 'one-touch'
import type { GestureClock } from 'one-touch/manager'
import { getCenter } from 'one-touch/math'
import { createViewport, clamp } from 'one-touch/physics'

export { mountSurface } from './mountSurface.ts'

export function createTrack(options: {
  axis: 'x' | 'y'
  extent: () => number
  last: number
  render: (position: number, dragging: boolean) => void
}) {
  const { axis, extent, last, render } = options
  let index = 0

  function commitTrackIndex(value: number) {
    index = clamp(value, 0, last)
    render(index, false)
  }

  const gesture = createGesture({
    pan: {
      axis,
      shouldLockAxis: true,
    },
    onPan({ movement }) {
      const offset = clamp(-movement[axis] / Math.max(1, extent()), -1, 1)

      render(clamp(index + offset, 0, last), true)
    },
    onPanEnd({ movement, releaseVelocity }) {
      const distance = movement[axis]
      const velocity = releaseVelocity[axis]
      // A short flick must still point in the direction of the drag (px/ms).
      const flick = Math.abs(velocity) >= 0.5 && distance * velocity > 0
      const crossed = Math.abs(distance) >= extent() / 3

      commitTrackIndex(index - (crossed || flick ? Math.sign(distance) : 0))
    },
    onPanCancel() {
      commitTrackIndex(index)
    },
  })

  return {
    gesture,
    select(value: number) {
      gesture.cancel()
      commitTrackIndex(value)
    },
  }
}

interface View {
  x: number
  y: number
  scale: number
}

export const initialView = {
  x: 0,
  y: 0,
  scale: 1,
}

type Bounds = { left: number; top: number; width: number; height: number }

export function createPreview(
  bounds: () => Bounds,
  render: (view: View) => void,
  clock?: GestureClock,
) {
  const viewport = createViewport(bounds, 4)
  let start = viewport.getState()
  const { startInertia, stopInertia } = createReleaseAnimation(viewport, render)

  const applyTransformDelta = createPreviewTransform(viewport, bounds, render)

  const gesture = createGesture({
    ...(clock && {
      clock,
    }),
    onTransformEnd(event) {
      applyTransformDelta(event)

      if (shouldAnimateRelease(event, viewport.getState())) {
        startInertia(event.releaseVelocity)
      }
    },
    onTransformStart() {
      stopInertia()
      start = viewport.getState()
    },
    onTransform: applyTransformDelta,
    onTransformCancel() {
      render(viewport.restore(start))
    },
    onDoubleTap({ center }) {
      const scale = viewport.getState().scale === 1 ? 2 : 1

      render(
        viewport.zoom(scale, {
          pivot: getCenterOffset(center, bounds()),
        }),
      )
    },
  })

  return {
    gesture: withAnimationCleanup(gesture, stopInertia),
    commit() {
      start = viewport.getState()
    },
    translate(delta: Point) {
      render(
        viewport.zoom(viewport.getState().scale, {
          delta,
        }),
      )
    },
    resize(scale: number) {
      stopInertia()
      gesture.cancel()
      render(viewport.zoom(scale))
    },
  }
}

function createPreviewTransform(
  viewport: ReturnType<typeof createViewport>,
  bounds: () => Bounds,
  render: (view: View) => void,
) {
  return (event: TransformEvent) => {
    const { delta, deltaScale } = event

    if (delta.x || delta.y || deltaScale !== 1) {
      render(
        viewport.zoom(viewport.getState().scale * deltaScale, {
          pivot: getCenterOffset(getTransformPivot(event), bounds()),
          delta,
        }),
      )
    }
  }
}

function createReleaseAnimation(
  viewport: ReturnType<typeof createViewport>,
  render: (view: View) => void,
) {
  let frame: number | undefined

  function stopInertia() {
    viewport.interrupt()

    if (frame !== undefined) {
      cancelAnimationFrame(frame)
    }

    frame = undefined
  }

  function startInertia(velocity: Point) {
    const sample = viewport.release(velocity)
    const time = performance.now()

    function renderAnimationFrame(now: number) {
      const result = sample(Math.max(0, now - time))

      frame = result.isDone
        ? undefined
        : requestAnimationFrame(renderAnimationFrame)
      render(result.view)
    }

    frame = requestAnimationFrame(renderAnimationFrame)
  }

  return {
    stopInertia,
    startInertia,
  }
}

function withAnimationCleanup(
  gesture: GestureInstance,
  stopInertia: () => void,
) {
  function stopInertiaBefore(run: () => void) {
    return () => {
      stopInertia()
      run()
    }
  }

  return {
    ...gesture,
    cancel: stopInertiaBefore(() => gesture.cancel()),
    reset: stopInertiaBefore(() => gesture.reset()),
    destroy: stopInertiaBefore(() => gesture.destroy()),
  }
}

function getCenterOffset(center: Point, { left, top, width, height }: Bounds) {
  return {
    x: center.x - left - width / 2,
    y: center.y - top - height / 2,
  }
}

function getTransformPivot(event: TransformEvent) {
  return event.type === 'end'
    ? (getCenter([...event.points, ...event.changedPoints]) ?? event.center)
    : event.center
}

function shouldAnimateRelease(
  { isLast, releaseVelocity }: TransformEvent,
  view: View,
) {
  return (
    isLast
    && view.scale > 1
    && (releaseVelocity.x !== 0 || releaseVelocity.y !== 0)
  )
}
