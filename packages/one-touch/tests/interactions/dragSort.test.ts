import { createTestClock } from '@one-touch/test-utils'
import { expect, it, vi } from 'vitest'
import { createGestureFrame } from '../../../../tests/shared/gestureInput.ts'
import { createGestureProfiler, replay } from '../../src/devtools.ts'
import { createDragSortPreset } from '../../src/presets.ts'

it('previews held rows, commits only on release and replays a timed dispatch', async () => {
  const preview = vi.fn<() => void>()
  const commit = vi.fn<() => void>()
  const timer = createTestClock()
  const profile = createGestureProfiler({
    now: Date.now,
  })
  const options = {
    count: 4,
    rowHeight: 40,
    hold: {
      delay: 100,
    },
    preview,
    commit,
  }
  const gesture = createDragSortPreset(options, {
    clock: timer,
    trace: entry => profile.trace(entry),
    onInput: input => profile.onInput(input),
  })

  profile.start()
  gesture.feed(createGestureFrame('start', 0, [10, 50]))
  timer.advance(100)
  gesture.feed(createGestureFrame('move', 120, [10, 95]))
  expect(preview).toHaveBeenLastCalledWith({
    from: 1,
    to: 2,
    offset: 45,
  })
  gesture.feed(createGestureFrame('end', 140, [10, 210]))
  expect(commit).toHaveBeenCalledWith(1, 3)
  expect(preview).toHaveBeenLastCalledWith(null)
  const capture = profile.stop()

  expect(capture.metrics.events).toStrictEqual({
    longPressPanStart: 1,
    longPressPan: 1,
    longPressPanEnd: 1,
  })
  await replay(JSON.stringify(capture), clock =>
    createDragSortPreset(options, {
      clock,
    }),
  )
  gesture.feed(createGestureFrame('start', 200, [10, 50]))
  timer.advance(100)
  gesture.feed(createGestureFrame('move', 320, [10, 0]))
  gesture.cancel()
  expect(preview).toHaveBeenLastCalledWith(null)
  expect(commit).toHaveBeenCalledTimes(2)
  gesture.destroy()
})

it('updates held rows after scrolling with no pointer motion', () => {
  const clock = createTestClock()
  let top = 40
  const preview = vi.fn<() => void>()
  const commit = vi.fn<() => void>()
  const sort = createDragSortPreset(
    {
      count: 10,
      rowHeight: 40,
      getScrollTop: () => top,
      hold: {
        delay: 100,
      },
      preview,
      commit,
    },
    {
      clock,
    },
  )

  sort.feed(createGestureFrame('start', 0, [10, 10]))
  clock.advance(100)
  sort.feed(createGestureFrame('move', 110, [10, 20]))
  top = 120
  sort.refresh()
  expect(preview).toHaveBeenLastCalledWith({
    from: 1,
    to: 3,
    offset: 90,
  })
  top = 160
  sort.feed(createGestureFrame('end', 120, [10, 20]))
  expect(commit).toHaveBeenCalledWith(1, 4)
  sort.refresh()
  expect(preview).toHaveBeenLastCalledWith(null)
  sort.feed(createGestureFrame('start', 200, [10, 10]))
  clock.advance(100)
  sort.cancel()
  sort.refresh()
  expect(preview).toHaveBeenLastCalledWith(null)
  expect(commit).toHaveBeenCalledTimes(1)
  sort.destroy()
})
