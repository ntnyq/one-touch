import { createGesture } from 'one-touch'
import { createGesture as legacySession, createSession } from 'one-touch/core'
import type { CoreGestureOptions } from 'one-touch/core'
import { createManager } from 'one-touch/manager'
import type { Matrix } from 'one-touch/math'
import { createPan } from 'one-touch/recognizers'

const options: CoreGestureOptions = {}
const session: ReturnType<typeof legacySession> = createSession(options)

legacySession(options).destroy()

// @ts-expect-error Core sessions have no recognizer subscriptions.
export type SessionListener = typeof session.subscribe

const gesture = createGesture<{ source: string }>({
  onTransform(event) {
    const matrix: Matrix = event.matrix
    const source: string | undefined = event.rawEvent?.source

    return {
      matrix,
      source,
    }
  },
})

const manager = createManager({
  plugins: [createPan()],
})

const unsubscribe: () => void = manager.subscribe('pan', event => {
  const isIntentional: true = event.isIntentional

  return [isIntentional, event.delta.x]
})

unsubscribe()
manager.updateOptions({
  pan: {
    shouldLockAxis: true,
  },
})
manager.updateOptions({
  pan: {
    // @ts-expect-error Axis locking requires a boolean.
    shouldLockAxis: 'x',
  },
})
// @ts-expect-error Only events from registered recognizers are available.
manager.subscribe('pinch', () => {})
// @ts-expect-error Advanced recognizers require explicit registration.
gesture.subscribe('pressRepeat', () => {})
