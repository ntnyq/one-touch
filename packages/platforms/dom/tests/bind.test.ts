import { createGesture } from '@one-touch/core'
import { expect, it, vi } from 'vitest'
import {
  bindTrackpad,
  bindGesture,
  bindWheel,
  bindHover,
} from '../src/index.ts'

function createElement(supportsPointerEvents = true) {
  const listeners = new Map<string, (event: unknown) => void>()

  return {
    ...(supportsPointerEvents
      ? {
          onpointerdown: null,
        }
      : {}),
    style: {
      touchAction: 'auto',
    },
    setPointerCapture: vi.fn<(id: number) => void>(),
    releasePointerCapture: vi.fn<(id: number) => void>(),
    addEventListener: listeners.set.bind(listeners),
    removeEventListener(name: string, listener: (event: unknown) => void) {
      if (listeners.get(name) === listener) {
        listeners.delete(name)
      }
    },
    listeners,
    emit(name: string, pointerId = 1, button = 0) {
      listeners.get(name)?.({
        pointerId,
        button,
        pointerType: 'mouse',
        clientX: 3,
        clientY: 4,
        pressure: 0,
        timeStamp: 5,
      })
    },
  }
}

it('uses one input family, ignores hover and secondary buttons and restores CSS once', () => {
  const target = createElement()
  const gesture = createGesture()
  const unbind = bindGesture(target, gesture, {
    touchAction: 'none',
  })

  expect(target.style.touchAction).toBe('none')
  expect(target.listeners.has('touchstart')).toBe(false)
  target.emit('pointermove')
  target.emit('pointerdown', 1, 2)
  expect(gesture.getState()).toBeUndefined()
  target.emit('pointerdown')
  expect(target.setPointerCapture).toHaveBeenCalledWith(1)
  expect(gesture.getState()?.points[0]?.pressure).toBe(0)
  unbind()
  expect(target.releasePointerCapture).toHaveBeenCalledWith(1)
  expect(target.listeners.size).toBe(0)
  expect(target.style.touchAction).toBe('auto')
  expect(gesture.getState()).toBeUndefined()
  target.style.touchAction = 'pan-y'
  unbind()
  expect(target.style.touchAction).toBe('pan-y')
})

it.each(['pointercancel', 'lostpointercapture'])(
  'ends all contacts on %s',
  name => {
    const target = createElement()
    const frames: string[] = []
    const gesture = createGesture({
      onInput: frame => frames.push(frame.type),
    })
    const unbind = bindGesture(target, gesture)

    target.emit('pointerdown')
    target.emit('pointerdown', 2)
    target.emit('pointerup')
    target.emit('lostpointercapture')
    expect(gesture.getState()?.points[0]?.id).toBe(2)
    target.emit(name, 2)
    target.emit('pointerup', 2)
    expect(frames).toStrictEqual(['start', 'start', 'end', 'cancel'])
    expect(gesture.getState()).toBeUndefined()
    unbind()
  },
)

it('survives capture errors and drops stale pointers after disable or reset', () => {
  const target = createElement()

  target.setPointerCapture.mockImplementationOnce(() => {
    throw new Error('inactive')
  })
  target.releasePointerCapture.mockImplementation(() => {
    throw new Error('retired')
  })
  const gesture = createGesture()
  const unbind = bindGesture(target, gesture)

  target.emit('pointerdown')
  expect(gesture.getState()?.isFirst).toBe(true)
  gesture.disable()
  target.emit('pointerdown', 2)
  gesture.enable()
  target.emit('pointerdown', 3)
  expect(gesture.getState()?.points).toHaveLength(1)
  gesture.reset()
  target.emit('pointerdown', 4)
  expect(gesture.getState()?.points[0]?.id).toBe(4)
  unbind()
})

it('accepts TouchList objects and releases touch listeners', () => {
  const target = createElement(false)
  const gesture = createGesture()
  const unbind = bindGesture(target, gesture)
  const touch = {
    identifier: 1,
    clientX: 1,
    clientY: 3,
  }
  const list = {
    0: touch,
    length: 1,
  }
  const raw = {
    touches: list,
    changedTouches: list,
    timeStamp: 0,
  }

  expect(target.listeners.has('pointerdown')).toBe(false)
  target.listeners.get('touchstart')?.(raw)
  expect(gesture.getState()?.rawEvent).toBe(raw)
  target.listeners.get('touchcancel')?.({
    ...raw,
    touches: [],
    changedTouches: [],
  })
  expect(gesture.getState()).toBeUndefined()
  unbind()
  expect(target.listeners.size).toBe(0)
})

it('tracks only active pointers without capture support and ignores duplicate downs', () => {
  const target = createElement()
  const {
    setPointerCapture: _capture,
    releasePointerCapture: _release,
    ...withoutCapture
  } = target
  const phases: string[] = []
  const gesture = createGesture({
    onInput: frame => phases.push(frame.type),
  })
  const unbind = bindGesture(withoutCapture, gesture)

  expect([...target.listeners.keys()].toSorted()).toStrictEqual([
    'lostpointercapture',
    'pointercancel',
    'pointerdown',
    'pointermove',
    'pointerup',
  ])

  for (const invalid of [null, 0, {}]) {
    target.listeners.get('pointerdown')?.(invalid)
  }

  target.emit('pointerdown', 0)
  target.emit('pointerdown', 0)
  target.emit('pointerdown', 2)
  target.emit('pointercancel', 99)
  target.emit('pointerup', 99)
  const move = {
    pointerId: 2,
    pointerType: 'pen',
    clientX: 15,
    clientY: 8,
    pressure: 0.6,
    timeStamp: 9,
  }

  target.listeners.get('pointermove')?.(move)
  expect(gesture.getState()?.rawEvent).toBe(move)
  expect(gesture.getState()?.points).toStrictEqual([
    {
      id: 0,
      x: 3,
      y: 4,
      pressure: 0,
    },
    {
      id: 2,
      x: 15,
      y: 8,
      pressure: 0.6,
      pen: {
        tiltX: 0,
        tiltY: 0,
        twist: 0,
        tangentialPressure: 0,
      },
    },
  ])
  target.emit('pointerup', 0)
  target.emit('pointermove', 0)
  expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([2])
  target.emit('pointerup', 2)
  expect(phases).toStrictEqual(['start', 'start', 'move', 'end', 'end'])
  expect(gesture.getState()).toBeUndefined()
  unbind()
  expect(target.listeners.size).toBe(0)
})

it.each(['pointercancel', 'lostpointercapture'])(
  'releases both captures exactly once on %s and accepts reused ids',
  name => {
    const target = createElement()
    const phases: string[] = []
    const gesture = createGesture({
      onInput: frame => phases.push(frame.type),
    })
    const unbind = bindGesture(target, gesture)

    target.emit('pointerdown', 1)
    target.emit('pointerdown', 2)
    target.emit(name, 1)
    target.emit('lostpointercapture', 2)
    target.emit('pointerup', 1)
    target.emit('pointermove', 2)
    expect(phases).toStrictEqual(['start', 'start', 'cancel'])
    expect(
      target.releasePointerCapture.mock.calls.flat().toSorted(),
    ).toStrictEqual([1, 2])
    target.emit('pointerdown', 2)
    expect(gesture.getState()?.isFirst).toBe(true)
    unbind()
    expect(target.releasePointerCapture).toHaveBeenCalledTimes(3)
  },
)

it('unbinds silently and leaves a later binding intact when old cleanup runs again', () => {
  const target = createElement()
  const phases: string[] = []
  const gesture = createGesture({
    onInput: frame => phases.push(frame.type),
  })
  const first = bindGesture(target, gesture)

  target.emit('pointerdown')
  target.emit('pointerdown', 2)
  target.style.touchAction = 'pan-x'
  first()
  expect(target.style.touchAction).toBe('pan-x')
  expect(target.listeners.size).toBe(0)
  expect(target.releasePointerCapture).toHaveBeenCalledTimes(2)
  target.emit('pointerdown', 3)
  expect(gesture.getState()).toBeUndefined()
  const second = bindGesture(target, gesture, {
    touchAction: 'none',
  })

  target.emit('pointerdown', 4)
  first()
  target.emit('pointermove', 4)
  expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([4])
  expect(target.style.touchAction).toBe('none')
  second()
  expect(phases).toStrictEqual(['start', 'start', 'start', 'move'])
  expect(target.style.touchAction).toBe('pan-x')
  expect(target.listeners.size).toBe(0)
})

it('filters page-wide touches and ignores incomplete fallback events', () => {
  const target = createElement(false)
  const gesture = createGesture()
  const unbind = bindGesture(target, gesture)
  const local = {
    identifier: 0,
    clientX: 4,
    clientY: 5,
  }
  const other = {
    ...local,
    identifier: 8,
  }
  const raw = {
    touches: [other, local],
    changedTouches: [local],
    timeStamp: 1,
  }

  expect([...target.listeners.keys()].toSorted()).toStrictEqual([
    'touchcancel',
    'touchend',
    'touchmove',
    'touchstart',
  ])

  for (const value of [
    null,
    false,
    {
      touches: [local],
    },
    {
      changedTouches: [local],
    },
  ]) {
    target.listeners.get('touchstart')?.(value)
  }

  expect(gesture.getState()).toBeUndefined()
  target.listeners.get('touchstart')?.(raw)
  expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([0])
  const moved = {
    ...local,
    clientX: 10,
  }

  target.listeners.get('touchmove')?.({
    touches: [moved, other],
    changedTouches: [moved],
    timeStamp: 2,
  })
  expect(gesture.getState()?.center.x).toBe(10)
  target.listeners.get('touchend')?.({
    touches: [other],
    changedTouches: [moved],
    timeStamp: 3,
  })
  expect(gesture.getState()).toBeUndefined()
  unbind()
  expect(target.listeners.size).toBe(0)
})

it('can unbind synchronously from a start callback without delivering further input', () => {
  const target = createElement()
  const phases: string[] = []
  const gesture = createGesture({
    onInput(frame) {
      phases.push(frame.type)
      unbind()
    },
  })
  const unbind = bindGesture(target, gesture, {
    touchAction: 'none',
  })

  target.emit('pointerdown', 7)
  target.emit('pointermove', 7)
  target.emit('pointerup', 7)
  expect(phases).toStrictEqual(['start'])
  expect(gesture.getState()).toBeUndefined()
  expect(target.listeners.size).toBe(0)
  expect(target.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(7)
  expect(target.style.touchAction).toBe('auto')
})

it('removes only the listeners installed by the binding', () => {
  const target = new EventTarget()
  const unrelated = vi.fn<(event: Event) => void>()
  const gesture = createGesture()
  const surface = Object.assign(target, {
    onpointerdown: null,
    style: {
      touchAction: 'auto',
    },
  })
  const down = Object.assign(new Event('pointerdown'), {
    pointerId: 1,
    pointerType: 'touch',
    button: 0,
    clientX: 1,
    clientY: 2,
    pressure: 0.5,
  })

  target.addEventListener('pointerdown', unrelated)
  const unbind = bindGesture(surface, gesture)

  target.dispatchEvent(down)
  expect(gesture.getState()?.rawEvent).toBe(down)
  unbind()
  target.dispatchEvent(down)
  expect(gesture.getState()).toBeUndefined()
  expect(unrelated).toHaveBeenCalledTimes(2)
  target.removeEventListener('pointerdown', unrelated)
})

it('allows a new binding after an interrupted drag without replaying the old release', () => {
  const target = createElement()
  const log: string[] = []
  const gesture = createGesture({
    onInput: frame => log.push(frame.type),
  })
  const detach = bindGesture(target, gesture)

  target.emit('pointerdown', 1)
  detach()
  const unbind = bindGesture(target, gesture)

  target.emit('pointerup', 1)
  target.emit('pointerdown', 2)
  target.emit('pointerup', 2)
  unbind()
  expect(log).toStrictEqual(['start', 'start', 'end'])
})

it('restores browser state even if a plugin reset fails during unmount', () => {
  const target = createElement()
  const error = new Error('reset')
  const detach = bindGesture(
    target,
    {
      ...createGesture(),
      reset() {
        throw error
      },
    },
    {
      touchAction: 'none',
    },
  )

  expect(detach).toThrow(error)
  expect(target.style.touchAction).toBe('auto')
  expect(target.listeners.size).toBe(0)
  expect(detach).not.toThrow()
})

it('captures pointer pressure and the final coordinates at equal timestamps', () => {
  const target = createElement()
  const frames: unknown[] = []
  const release = bindGesture(
    target,
    createGesture({
      onInput({ timeStamp, changedPoints }) {
        return frames.push([timeStamp, changedPoints])
      },
    }),
  )

  target.emit('pointerdown')
  target.emit('pointerup')
  release()
  const sample = [
    5,
    [
      {
        id: 1,
        x: 3,
        y: 4,
        pressure: 0,
      },
    ],
  ]

  expect(frames).toStrictEqual([sample, sample])
})

it.each([
  [true, 'pointer'],
  [false, 'mouse'],
] as const)(
  'isolates hover and native wheel units with pointer support %s',
  (supportsPointerEvents, prefix) => {
    const target = createElement(supportsPointerEvents)
    const changes: boolean[] = []
    const deltas: number[] = []
    const stopHover = bindHover(target, isInside => changes.push(isInside))
    const stopWheel = bindWheel(target, event =>
      deltas.push(event.deltaMode, event.deltaY),
    )

    for (const type of [`${prefix}enter`, `${prefix}leave`]) {
      for (const pointerType of ['touch', 'mouse']) {
        target.listeners.get(type)?.({
          type,
          pointerType,
          clientX: 0,
          clientY: 0,
        })
      }
    }

    target.listeners.get('wheel')?.({
      deltaMode: 1,
      deltaX: 0,
      deltaY: -3,
    })
    stopHover()
    stopHover()
    stopWheel()
    expect(changes).toStrictEqual([true, false])
    expect(deltas).toStrictEqual([1, -3])
    expect(target.listeners.size).toBe(0)
  },
)

it('keeps stationary pointers in viewport units until each feed', () => {
  const target = createElement()
  const gesture = createGesture({
    mapPoint({ x, y }) {
      return {
        x: x * 2,
        y: y - 1,
      }
    },
  })
  const stop = bindGesture(target, gesture)

  target.emit('pointerdown', 1)
  target.emit('pointerdown', 2)
  target.emit('pointermove', 2)
  expect(gesture.getState()?.center).toStrictEqual({
    x: 6,
    y: 3,
  })
  target.emit('pointerup', 2)
  expect(gesture.getState()?.center).toStrictEqual({
    x: 6,
    y: 3,
  })
  gesture.reset()
  target.emit('pointerdown', 3)
  expect(gesture.getState()?.points).toHaveLength(1)
  stop()
})

it('retains pen orientation through mapping and release without tagging other pointers', () => {
  const target = createElement()
  const pen = {
    tiltX: -25,
    tiltY: 12,
    twist: 130,
    tangentialPressure: 0,
  }
  const sample = {
    pointerId: 5,
    pointerType: 'pen',
    clientX: 4,
    clientY: 6,
    pressure: 0.5,
    timeStamp: 1,
    ...pen,
  }
  const input = vi.fn<(event: unknown) => void>()
  const gesture = createGesture({
    onInput: input,
    mapPoint(point) {
      return {
        x: point.x * 2,
        y: point.y,
      }
    },
  })
  const stop = bindGesture(target, gesture)

  target.listeners.get('pointerdown')?.(sample)
  target.emit('pointerdown')
  expect(gesture.getState()?.points).toStrictEqual([
    {
      id: 5,
      x: 8,
      y: 6,
      pressure: 0.5,
      pen,
    },
    {
      id: 1,
      x: 6,
      y: 4,
      pressure: 0,
    },
  ])
  target.listeners.get('pointerup')?.({
    ...sample,
    timeStamp: 8,
    pressure: 0,
  })
  expect(input).toHaveBeenLastCalledWith(
    expect.objectContaining({
      changedPoints: [
        {
          id: 5,
          x: 8,
          y: 6,
          pressure: 0,
          pen,
        },
      ],
    }),
  )
  stop()
})

it('converts scrolling and anchored pinch, ignores malformed input and detaches', () => {
  const target = createElement()
  const listener = vi.fn<(sample: unknown, event: unknown) => void>()
  const stop = bindTrackpad(target, listener)
  const event = {
    clientX: 30,
    clientY: 70,
    deltaX: 1,
    deltaY: -2,
    ctrlKey: false,
    deltaMode: 0,
  }

  for (const [mode, unit] of [1, 16, 800].entries()) {
    const raw = {
      ...event,
      deltaMode: mode,
    }

    target.listeners.get('wheel')?.(raw)
    expect(listener).toHaveBeenLastCalledWith(
      {
        clientX: 30,
        clientY: 70,
        deltaX: unit,
        deltaY: -2 * unit,
        scale: 1,
      },
      raw,
    )
  }

  const pinch = {
    ...event,
    ctrlKey: true,
  }

  target.listeners.get('wheel')?.(pinch)
  expect(listener).toHaveBeenLastCalledWith(
    {
      clientX: 30,
      clientY: 70,
      deltaX: 0,
      deltaY: 0,
      scale: Math.exp(0.02),
    },
    pinch,
  )
  target.listeners.get('wheel')?.({
    ...event,
    deltaY: Number.NaN,
  })
  target.listeners.get('wheel')?.({
    ...event,
    deltaMode: 3,
  })
  stop()
  expect(target.listeners.size).toBe(0)
  expect(listener).toHaveBeenCalledTimes(4)
})
