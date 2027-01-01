import { createTestClock } from '@one-touch/test-utils'
import { createMiniProgramDriver } from '@one-touch/test-utils/miniprogram'
import { expect, it } from 'vitest'
import { createRecorder, replay as playRecording } from '../../src/devtools.ts'
import { bindGesture } from '../../src/dom.ts'
import { createGesture } from '../../src/index.ts'
import { createManager, createRaceRule } from '../../src/manager.ts'
import { createTouchHandlers } from '../../src/miniprogram.ts'
import { createTap, createLongPress } from '../../src/recognizers.ts'

function replayPlatformInput(
  source: 'pointer' | 'touch' | 'component',
  recorder?: ReturnType<typeof createRecorder>,
) {
  const events: unknown[] = []
  const gesture = createGesture({
    onInput(frame) {
      recorder?.onInput(frame)
      events.push([frame.type, frame.center, frame.duration])
    },
    onTransform: frame => events.push(frame.matrix),
    onPinch: frame => events.push(frame.scale),
  })
  const handlers = createTouchHandlers(gesture)
  const listeners = new Map<string, (event: unknown) => void>()
  const unbind =
    source === 'component'
      ? undefined
      : bindGesture(
          {
            ...(source === 'pointer'
              ? {
                  onpointerdown: null,
                }
              : {}),
            style: {
              touchAction: '',
            },
            addEventListener: listeners.set.bind(listeners),
            removeEventListener: listeners.delete.bind(listeners),
          },
          gesture,
        )

  const contacts = new Map<number, number>()

  function sendPlatformInput(
    phase: 'Start' | 'Move' | 'End' | 'Cancel',
    pointerId: number,
    clientX: number,
    timeStamp: number,
  ) {
    const names = {
      Start: 'down',
      Move: 'move',
      End: 'up',
      Cancel: 'cancel',
    }

    if (phase === 'End' || phase === 'Cancel') {
      contacts.delete(pointerId)
    } else {
      contacts.set(pointerId, clientX)
    }

    const raw = {
      timeStamp,
      touches: [...contacts].toReversed().map(([identifier, x]) => ({
        identifier,
        clientX: x,
        clientY: 0,
      })),
      changedTouches: [
        {
          identifier: pointerId,
          clientX,
          clientY: 0,
        },
      ],
    }

    if (source === 'component') {
      handlers[`onTouch${phase}`](raw)
    } else if (source === 'pointer') {
      listeners.get(`pointer${names[phase]}`)?.({
        pointerId,
        clientX,
        clientY: 0,
        timeStamp,
        pressure: 0,
      })
    } else {
      listeners.get(`touch${phase.toLowerCase()}`)?.(raw)
    }
  }

  sendPlatformInput('Start', 0, 0, 0)
  sendPlatformInput('Start', 1, 10, 10)
  sendPlatformInput('Move', 1, 20, 20)
  sendPlatformInput('End', 1, 20, 30)
  sendPlatformInput('Move', 0, 5, 40)
  sendPlatformInput('Start', 2, 45, 50)
  sendPlatformInput('Move', 2, 65, 60)
  sendPlatformInput('End', 2, 65, 70)
  sendPlatformInput('Cancel', 0, 5, 80)
  unbind?.()
  gesture.destroy()

  return events
}

it('matches component, browser touch and pointer traces through a partial lift and cancellation', () => {
  const expected = replayPlatformInput('component')

  expect(expected).toContain(2)
  expect(expected).toContainEqual([2, 0, 0, 2, 5, 0])
  expect(expected).toContainEqual([3, 0, 0, 3, 5, 0])
  expect(expected.at(-1)).toStrictEqual([
    'cancel',
    {
      x: 5,
      y: 0,
    },
    80,
  ])
  expect(replayPlatformInput('touch')).toStrictEqual(expected)
  expect(replayPlatformInput('pointer')).toStrictEqual(expected)
})

it('silently clears pending taps and holds on unbind without destroying the session', () => {
  const events: string[] = []
  const clock = createTestClock()
  const gesture = createGesture({
    clock,
    onSingleTap: () => events.push('tap'),
    onLongPress: () => events.push('hold'),
  })
  const listeners = new Map<string, (event: unknown) => void>()
  const target = {
    style: {
      touchAction: '',
    },
    addEventListener: listeners.set.bind(listeners),
    removeEventListener: listeners.delete.bind(listeners),
  }
  const unbind = bindGesture(target, gesture)
  const point = {
    identifier: 1,
    clientX: 0,
    clientY: 2,
  }
  const start = {
    timeStamp: 0,
    touches: [point],
    changedTouches: [point],
  }

  listeners.get('touchstart')?.(start)
  listeners.get('touchend')?.({
    ...start,
    touches: [],
  })
  listeners.get('touchstart')?.(start)
  expect(clock.getPendingCount()).toBe(2)
  unbind()
  expect(clock.getPendingCount()).toBe(0)
  clock.advance(500)
  expect(events).toStrictEqual([])
  const cleanup = bindGesture(target, gesture)

  listeners.get('touchstart')?.({
    ...start,
    timeStamp: clock.getTime(),
  })
  clock.advance(500)
  expect(events).toStrictEqual(['hold'])
  cleanup()
  gesture.destroy()
})

it('applies public rules to mini program events and drops delayed work on cancellation', () => {
  const log: string[] = []
  const clock = createTestClock()
  const gesture = createManager({
    clock,
    plugins: [createTap(), createLongPress()],
    rules: [createRaceRule('longPress', 'tap')],
  })
  const driver = createMiniProgramDriver(createTouchHandlers(gesture), clock)

  gesture.subscribe('longPress', () => log.push('hold'))
  gesture.subscribe('tap', () => log.push('tap'))
  gesture.subscribe('singleTap', () => log.push('single'))
  driver.tap({
    duration: 510,
  })
  driver.advance(90)
  driver.tap({
    duration: 60,
  })
  expect(clock.getPendingCount()).toBe(1)
  gesture.cancel()
  expect(clock.getPendingCount()).toBe(0)
  driver.advance(300)
  expect(log).toStrictEqual(['hold', 'tap'])
  driver.destroy()
  gesture.destroy()
})

it.each(['pointer', 'touch', 'component'] as const)(
  'replays %s geometry across a partial lift and cancellation',
  async source => {
    const recorder = createRecorder()

    recorder.start()
    const expected = replayPlatformInput(source, recorder)
    const events: unknown[] = []

    await playRecording(JSON.stringify(recorder.stop()), clock =>
      createGesture({
        clock,
        onInput(frame) {
          return events.push([frame.type, frame.center, frame.duration])
        },
        onTransform: frame => events.push(frame.matrix),
        onPinch: frame => events.push(frame.scale),
      }),
    )
    expect(events).toStrictEqual(expected)
  },
)
