import assert from 'node:assert/strict'
import { createGesture, normalizeTouch } from 'one-touch'
import { createSession } from 'one-touch/core'
import { getDistance } from 'one-touch/math'

for (const session of [createGesture(), createSession()]) {
  const point = {
    id: 1,
    x: 0,
    y: 0,
  }
  const input = {
    type: 'start' as const,
    timeStamp: 0,
    points: [point],
    changedPoints: [point],
  }

  assert.equal(session.feed(input)?.isFirst, true)
  session.cancel()
  assert.equal(session.getState(), undefined)
  session.destroy()
  assert.equal(session.feed(input), undefined)
}

const gesture = createGesture({
  doubleTap: {
    interval: 200,
  },
})

gesture.updateOptions({
  tap: {
    doubleTap: {
      distance: 16,
    },
  },
})
assert.deepEqual(gesture.getPluginOptions('tap').resolved.doubleTap, {
  interval: 200,
  distance: 16,
})

const first = {
  identifier: 1,
  clientX: 10,
  clientY: 20,
}
const second = {
  identifier: 2,
  clientX: 40,
  clientY: 60,
}
const start = gesture.feed(
  normalizeTouch('start', {
    timeStamp: 0,
    touches: [first, second],
    changedTouches: [first, second],
  }),
)

assert.ok(start?.points[0] && start.points[1])
assert.deepEqual(start.center, {
  x: 25,
  y: 40,
})
assert.equal(getDistance(start.points[0], start.points[1]), 50)

const end = gesture.feed(
  normalizeTouch('end', {
    timeStamp: 80,
    touches: [],
    changedTouches: [second, first],
  }),
)

assert.ok(end)
assert.equal(end.duration, 80)
assert.equal(end.isLast, true)
gesture.destroy()
