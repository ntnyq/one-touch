import { createGesture } from 'one-touch'
import type { GestureInstance, Point, TransformEvent } from 'one-touch'
import { bindGesture } from 'one-touch/dom'
import type { GestureTarget } from 'one-touch/dom'
import type { GestureClock } from 'one-touch/manager'
import { getCenter } from 'one-touch/math'
import { createViewport, clamp } from 'one-touch/physics'

export function mountSurface(
  target: GestureTarget,
  gesture: GestureInstance,
  touchAction: string,
) {
  const unbind = bindGesture(target, gesture, {
    touchAction,
  })

  return () => {
    unbind()
    gesture.destroy()
  }
}

export function createTrack(options: {
  axis: 'x' | 'y'
  extent: () => number
  last: number
  render: (position: number, dragging: boolean) => void
}) {
  const { axis, extent, last, render } = options
  let index = 0

  function settle(value: number) {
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

      settle(index - (crossed || flick ? Math.sign(distance) : 0))
    },
    onPanCancel() {
      settle(index)
    },
  })

  return {
    gesture,
    select(value: number) {
      gesture.cancel()
      settle(value)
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
  const { interrupt, animate } = createAnimation(viewport, render)

  function zoom(scale: number, center?: Point, delta?: Point) {
    render(viewport.zoom(scale, center && localCenter(center, bounds()), delta))
  }

  function update(event: TransformEvent) {
    const { delta, deltaScale } = event

    if (delta.x || delta.y || deltaScale !== 1) {
      zoom(viewport.getState().scale * deltaScale, pivotOf(event), delta)
    }
  }

  const gesture = createGesture({
    ...(clock && {
      clock,
    }),
    onTransformEnd(event) {
      update(event)

      if (shouldAnimate(event, viewport.getState())) {
        animate(event.releaseVelocity)
      }
    },
    onTransformStart() {
      interrupt()
      start = viewport.getState()
    },
    onTransform: update,
    onTransformCancel() {
      render(viewport.restore(start))
    },
    onDoubleTap({ center }) {
      zoom(viewport.getState().scale === 1 ? 2 : 1, center)
    },
  })

  return {
    gesture: withInterruption(gesture, interrupt),
    commit() {
      start = viewport.getState()
    },
    translate(delta: Point) {
      zoom(viewport.getState().scale, undefined, delta)
    },
    resize(scale: number) {
      interrupt()
      gesture.cancel()
      zoom(scale)
    },
  }
}

function createAnimation(
  viewport: ReturnType<typeof createViewport>,
  render: (view: View) => void,
) {
  let frame: number | undefined

  function interrupt() {
    viewport.interrupt()

    if (frame !== undefined) {
      cancelAnimationFrame(frame)
    }

    frame = undefined
  }

  function animate(velocity: Point) {
    const sample = viewport.release(velocity)
    const time = performance.now()

    function tick(now: number) {
      const result = sample(Math.max(0, now - time))

      frame = result.isDone ? undefined : requestAnimationFrame(tick)
      render(result.view)
    }

    frame = requestAnimationFrame(tick)
  }

  return {
    interrupt,
    animate,
  }
}

function withInterruption(gesture: GestureInstance, interrupt: () => void) {
  function wrap(run: () => void) {
    return () => {
      interrupt()
      run()
    }
  }

  return {
    ...gesture,
    cancel: wrap(() => gesture.cancel()),
    reset: wrap(() => gesture.reset()),
    destroy: wrap(() => gesture.destroy()),
  }
}

function localCenter(center: Point, { left, top, width, height }: Bounds) {
  return {
    x: center.x - left - width / 2,
    y: center.y - top - height / 2,
  }
}

function pivotOf(event: TransformEvent) {
  return event.type === 'end'
    ? (getCenter([...event.points, ...event.changedPoints]) ?? event.center)
    : event.center
}

function shouldAnimate(
  { isLast, releaseVelocity }: TransformEvent,
  view: View,
) {
  return (
    isLast
    && view.scale > 1
    && (releaseVelocity.x !== 0 || releaseVelocity.y !== 0)
  )
}
