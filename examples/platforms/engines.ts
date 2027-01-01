import type {
  GestureInstance,
  InputType,
  Point,
  TouchPoint,
} from 'one-touch/core'
import { INPUT_TYPE } from 'one-touch/core'

export { createGesture } from 'one-touch'

type Session = Pick<GestureInstance, 'feed' | 'cancel'>
type Listener<T> = (event: T) => void

interface EventSource<T, K extends string = string> {
  on(name: K, listener: Listener<T>): void
  off(name: K, listener: Listener<T>): void
}

interface PhaserPointer extends TouchPoint {
  wasCanceled: boolean
  isDown: boolean
}

interface CocosEvent {
  touch: {
    getID(): number
    getUILocation(): Point
  } | null
}

interface CocosEvents<K extends string> {
  TOUCH_START: K
  TOUCH_MOVE: K
  TOUCH_END: K
  TOUCH_CANCEL: K
}

interface Binding {
  send: (type: InputType, point: TouchPoint) => void
  cancel: () => void
  dispose: () => void
  listen: <T, K extends string>(
    source: EventSource<T, K>,
    name: K,
    listener: Listener<T>,
  ) => void
}

function createTracker(session: Session, now: () => number) {
  const active = new Map<number, TouchPoint>()

  function cancel() {
    active.clear()
    session.cancel()
  }

  function send(type: InputType, point: TouchPoint) {
    const { id } = point
    const tracked = active.has(id)

    // Ignore hover, late releases and extra mouse buttons on an active pointer.
    if (type === INPUT_TYPE.start ? tracked : !tracked) {
      return
    }

    if (type === INPUT_TYPE.cancel) {
      active.clear()
    } else if (type === INPUT_TYPE.end) {
      active.delete(id)
    } else {
      active.set(id, point)
    }

    session.feed({
      type,
      points: [...active.values()],
      changedPoints: [point],
      timeStamp: now(),
    })
  }

  return {
    send,
    cancel,
  }
}

function detachListeners(remove: (() => void)[], errors: unknown[]) {
  for (const detach of remove) {
    try {
      detach()
    } catch (error) {
      errors.push(error)
    }
  }

  if (errors.length) {
    throw errors[0]
  }
}

function bindContacts(
  session: Session,
  now: () => number,
  install: (binding: Binding) => void,
) {
  const tracker = createTracker(session, now)
  const remove: (() => void)[] = []
  let disposed = false

  function cancel() {
    if (!disposed) {
      tracker.cancel()
    }
  }

  function dispose() {
    releaseListeners([])
  }

  function releaseListeners(errors: unknown[]) {
    if (disposed) {
      return
    }

    disposed = true

    remove.push(tracker.cancel)

    detachListeners(remove.splice(0), errors)
  }

  try {
    install({
      send: tracker.send,
      cancel,
      dispose,
      listen<T, K extends string>(
        source: EventSource<T, K>,
        name: K,
        listener: Listener<T>,
      ) {
        const handle = (event: T) => {
          if (!disposed) {
            listener(event)
          }
        }

        remove.push(() => source.off(name, handle))
        source.on(name, handle)
      },
    })
  } catch (error) {
    releaseListeners([error])

    throw error
  }

  return {
    cancel,
    dispose,
  }
}

export function bindPhaserScene(
  scene: {
    input: EventSource<PhaserPointer>
    events: EventSource<unknown>
    game: { events: EventSource<unknown> }
  },
  session: Session,
  now: () => number = Date.now,
) {
  return bindContacts(session, now, ({ send, listen, cancel, dispose }) => {
    function forward(type: InputType) {
      return ({ id, x, y, wasCanceled, isDown }: PhaserPointer) => {
        if (type === INPUT_TYPE.end && isDown) {
          return
        }

        send(wasCanceled ? INPUT_TYPE.cancel : type, {
          id,
          x,
          y,
        })
      }
    }

    const end = forward(INPUT_TYPE.end)

    listen(scene.input, 'pointerdown', forward(INPUT_TYPE.start))
    listen(scene.input, 'pointermove', forward(INPUT_TYPE.move))
    listen(scene.input, 'pointerup', end)
    listen(scene.input, 'pointerupoutside', end)
    listen(scene.events, 'pause', cancel)
    listen(scene.events, 'sleep', cancel)
    listen(scene.game.events, 'blur', cancel)
    listen(scene.events, 'shutdown', dispose)
    listen(scene.events, 'destroy', dispose)
  })
}

export function bindCocosNode<K extends string>(
  node: EventSource<CocosEvent, K>,
  events: CocosEvents<K>,
  session: Session,
  getHeight: () => number,
) {
  return bindContacts(session, Date.now, ({ send, listen, cancel }) => {
    function forward(type: InputType) {
      return ({ touch }: CocosEvent) => {
        if (!touch) {
          cancel()

          return
        }

        const { x, y } = touch.getUILocation()

        send(type, {
          id: touch.getID(),
          x,
          y: getHeight() - y,
        })
      }
    }

    listen(node, events.TOUCH_START, forward(INPUT_TYPE.start))
    listen(node, events.TOUCH_MOVE, forward(INPUT_TYPE.move))
    listen(node, events.TOUCH_END, forward(INPUT_TYPE.end))
    listen(node, events.TOUCH_CANCEL, forward(INPUT_TYPE.cancel))
  })
}
