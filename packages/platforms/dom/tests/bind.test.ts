import type { Point } from '@one-touch/core'
import { createSession } from '@one-touch/core'
import { createGesture } from 'one-touch'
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
  const gesture = createSession()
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
    const gesture = createSession({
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
  const gesture = createSession()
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
  const gesture = createSession()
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
  const gesture = createSession({
    onInput: frame => phases.push(frame.type),
  })
  const unbind = bindGesture(withoutCapture, gesture)

  expect([...target.listeners.keys()].toSorted()).toStrictEqual([
    'blur',
    'contextmenu',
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
    const gesture = createSession({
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
  const gesture = createSession({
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
  const gesture = createSession()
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
  const gesture = createSession({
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
  const gesture = createSession()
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
  const gesture = createSession({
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
      ...createSession(),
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
  expect(detach).not.toThrow(RangeError)
})

it('captures pointer pressure and the final coordinates at equal timestamps', () => {
  const target = createElement()
  const frames: unknown[] = []
  const release = bindGesture(
    target,
    createSession({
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
  const gesture = createSession({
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
  const gesture = createSession({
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
  target.listeners.get('wheel')?.({
    ...event,
    deltaMode: 2,
    deltaX: Number.MAX_VALUE,
  })
  stop()
  expect(target.listeners.size).toBe(0)
  expect(listener).toHaveBeenCalledTimes(4)
})

it('releases before propagating a pan error and accepts the same id again', () => {
  const target = createElement()
  const error = new RangeError('application')
  const tap = vi.fn<() => void>()
  const cancel = vi.fn<() => void>()
  const gesture = createGesture({
    onPan() {
      throw error
    },
    onPanCancel: cancel,
    onTap: tap,
  })
  const unbind = bindGesture(target, gesture)

  target.emit('pointerdown')
  let thrown: unknown

  try {
    target.listeners.get('pointermove')?.({
      pointerId: 1,
      clientX: 30,
      clientY: 4,
      timeStamp: 10,
    })
  } catch (caught) {
    thrown = caught
  }

  expect(thrown).toBe(error)
  expect(target.releasePointerCapture).toHaveBeenCalledOnce()

  expect(gesture.getState()).toBeUndefined()
  target.emit('lostpointercapture')
  expect(cancel).not.toHaveBeenCalled()
  target.emit('pointerdown')
  target.emit('pointerup')
  expect(tap).toHaveBeenCalledOnce()
  unbind()
  gesture.destroy()
})

it.each([true, false])(
  'cancels malformed releases with pointer support %s',
  pointer => {
    const target = createElement(pointer)
    const phases: string[] = []
    const gesture = createSession({
      onInput: frame => phases.push(frame.type),
    })
    const unbind = bindGesture(target, gesture)

    dispatchMalformedRelease(target, pointer)
    expect(target.releasePointerCapture).toHaveBeenCalledTimes(Number(pointer))
    expect(phases).toStrictEqual(['start', 'cancel'])
    expect(gesture.getState()).toBeUndefined()
    unbind()
  },
)

function dispatchMalformedRelease(
  target: ReturnType<typeof createElement>,
  pointer: boolean,
) {
  if (pointer) {
    target.emit('pointerdown')
    target.listeners.get('pointerup')?.({
      pointerId: 1,
      clientX: NaN,
      clientY: 0,
      timeStamp: 10,
    })
  } else {
    const point = {
      identifier: 1,
      clientX: 0,
      clientY: 0,
    }

    target.listeners.get('touchstart')?.({
      touches: [point],
      changedTouches: [point],
      timeStamp: 0,
    })
    target.listeners.get('touchend')?.({
      touches: [],
      changedTouches: [
        {
          ...point,
          clientX: Infinity,
        },
      ],
      timeStamp: 10,
    })
  }
}

it.each([
  [0, 1, 'none'],
  [1, 0, 'pan-y'],
] as const)(
  'restores explicit policies when removing binding %i first',
  (first, last, expected) => {
    const target = createElement()
    const a = bindGesture(target, createSession(), {
      touchAction: 'pan-y',
    })
    const b = bindGesture(target, createSession(), {
      touchAction: 'none',
    })
    const implicit = bindGesture(target, createSession())
    const cleanup = [a, b] as const

    cleanup[first]()
    cleanup[first]()
    expect(target.style.touchAction).toBe(expected)
    cleanup[last]()
    expect(target.style.touchAction).toBe('auto')
    implicit()
    const remove = bindGesture(target, createSession(), {
      touchAction: 'none',
    })

    target.style.touchAction = 'pan-x'
    remove()
    expect(target.style.touchAction).toBe('pan-x')
  },
)

it.each(['destroy', 'reset', 'disable'] as const)(
  'releases immediately on synchronous %s',
  operation => {
    const target = createElement()
    const onInput = vi.fn<() => void>()
    const gesture = createSession({
      onInput,
    })

    onInput.mockImplementationOnce(() => gesture[operation]())
    const unbind = bindGesture(target, gesture)

    target.emit('pointerdown')
    expect(target.releasePointerCapture).toHaveBeenCalledOnce()
    target.emit('lostpointercapture')
    unbind()
    expect(target.releasePointerCapture).toHaveBeenCalledOnce()
  },
)

it('retains a bare session and its capture after an input callback fails', () => {
  const target = createElement()
  const onInput = vi.fn<() => void>().mockImplementationOnce(() => {
    throw new Error('input')
  })
  const gesture = createSession({
    onInput,
  })
  const unbind = bindGesture(target, gesture)

  expect(() => target.emit('pointerdown')).toThrow('input')
  expect(gesture.getState()?.points[0]?.id).toBe(1)
  expect(target.releasePointerCapture).not.toHaveBeenCalled()
  target.emit('pointerup')
  expect(target.releasePointerCapture).toHaveBeenCalledOnce()
  unbind()
})

it('cancels a pinch once on a single pointer interruption', () => {
  const target = createElement()
  const onPinchCancel = vi.fn<() => void>()
  const onPinchEnd = vi.fn<() => void>()
  const onTap = vi.fn<() => void>()
  const gesture = createGesture({
    onPinchCancel,
    onPinchEnd,
    onTap,
  })
  const unbind = bindGesture(target, gesture)

  target.emit('pointerdown')
  target.listeners.get('pointerdown')?.({
    pointerId: 2,
    clientX: 30,
    clientY: 4,
    timeStamp: 10,
  })
  target.listeners.get('pointermove')?.({
    pointerId: 2,
    clientX: 60,
    clientY: 4,
    timeStamp: 20,
  })
  target.emit('pointercancel')
  target.emit('lostpointercapture', 2)
  target.emit('pointerup', 2)
  expect(target.releasePointerCapture).toHaveBeenCalledTimes(2)
  expect(onPinchCancel).toHaveBeenCalledOnce()
  expect(onPinchEnd).not.toHaveBeenCalled()
  expect(onTap).not.toHaveBeenCalled()
  target.emit('pointerdown', 2)
  target.emit('pointerup', 2)
  expect(onTap).toHaveBeenCalledOnce()
  unbind()
  gesture.destroy()
})

it.each(['blur', 'contextmenu', 'window', 'buttons'] as const)(
  'interrupts a mouse drag on %s only once',
  reason => {
    const host = createElement()
    const target = {
      ...createElement(),
      ownerDocument: {
        defaultView: host,
      },
    }
    const frames: string[] = []
    const gesture = createSession({
      onInput: frame => frames.push(frame.type),
    })
    const stop = bindGesture(target, gesture)

    target.emit('pointerdown')
    target.emit('pointermove')

    const interrupt = {
      window: () => host.emit('blur'),
      blur: () => target.emit('blur'),
      contextmenu: () => target.emit('contextmenu'),
      buttons() {
        return target.listeners.get('pointermove')?.({
          pointerId: 1,
          pointerType: 'mouse',
          buttons: 2,
        })
      },
    }

    interrupt[reason]()
    target.emit('pointerup')
    target.emit('lostpointercapture')
    expect(frames).toStrictEqual(['start', 'move', 'cancel'])
    expect(target.releasePointerCapture).toHaveBeenCalledOnce()
    stop()
    expect(host.listeners.size).toBe(0)
  },
)

it.each([
  ['pen', 0],
  ['touch', 0],
  ['mouse', 3],
] as const)('keeps %s input with buttons %i', (pointerType, buttons) => {
  const target = createElement()
  const gesture = createSession()
  const stop = bindGesture(target, gesture)
  const event = {
    pointerType,
    buttons,
    button: 0,
    pointerId: 1,
    clientX: 0,
    clientY: 0,
    timeStamp: 0,
  }

  target.listeners.get('pointerdown')?.(event)
  target.listeners.get('pointermove')?.({
    ...event,
    clientX: 12,
  })
  expect(gesture.getState()?.center.x).toBe(12)
  stop()
})

it.each([
  [undefined, true],
  [
    {
      passive: false,
    },
    false,
  ],
] as const)('forwards wheel options %j', (options, passive) => {
  const target = createElement()
  const add = vi.spyOn(target, 'addEventListener')
  const seen: (boolean | undefined)[] = []
  const stop = bindTrackpad(
    target,
    (_, event) => seen.push(event.cancelable),
    options,
  )

  expect(add.mock.calls[0]?.slice(2)).toStrictEqual([
    {
      passive,
    },
  ])

  for (const cancelable of [false, true]) {
    target.listeners.get('wheel')?.({
      clientX: 0,
      clientY: 0,
      deltaMode: 0,
      deltaX: 1,
      deltaY: 2,
      cancelable,
    })
  }

  expect(seen).toStrictEqual([false, true])
  stop()
  expect(target.listeners.size).toBe(0)
})

function verifyRejectedRelease(name: string) {
  const pointer = name.startsWith('pointer')
  const target = createElement(pointer)
  const failure = new RangeError('projection failed')
  const mapPoint = vi.fn<(point: Point) => Point>(point => point)
  const gesture = createSession({
    mapPoint,
  })
  const detach = bindGesture(target, gesture)
  const point = {
    identifier: 1,
    clientX: 3,
    clientY: 4,
  }

  function dispatchInputPhase(phase: string) {
    if (pointer) {
      target.emit(phase)
    } else {
      target.listeners.get(phase)?.({
        timeStamp: 10,
        touches: phase === 'touchstart' ? [point] : [],
        changedTouches: [point],
      })
    }
  }

  const start = pointer ? 'pointerdown' : 'touchstart'

  return {
    dispatchInputPhase,
    start,
    target,
    gesture,
    failure,
    detach,
    releases: pointer ? 1 : 0,
    mapPoint,
  }
}

it.each(['pointerup', 'pointercancel', 'touchend', 'touchcancel'])(
  'discards a rejected %s without losing the mapping error',
  name => {
    const {
      dispatchInputPhase,
      start,
      target,
      gesture,
      failure,
      detach,
      releases,
      mapPoint,
    } = verifyRejectedRelease(name)

    dispatchInputPhase(start)
    expect(gesture.getState()).toBeDefined()
    mapPoint.mockImplementationOnce(() => {
      throw failure
    })
    expect(() => dispatchInputPhase(name)).toThrow(
      expect.toSatisfy(error => error === failure),
    )
    expect(gesture.getState()).toBeUndefined()
    expect(target.releasePointerCapture).toHaveBeenCalledTimes(releases)
    dispatchInputPhase(start)
    expect(gesture.getState()?.isFirst).toBe(true)
    detach()
  },
)

it('keeps the surviving pointer when a partial release callback throws', () => {
  const target = createElement()
  const onInput = vi.fn<() => void>()
  const gesture = createSession({
    onInput,
  })
  const detach = bindGesture(target, gesture)

  target.emit('pointerdown', 1)
  target.emit('pointerdown', 2)
  onInput.mockImplementationOnce(() => {
    throw new Error('accepted release')
  })
  expect(() => target.emit('pointerup', 1)).toThrow('accepted release')
  expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([2])
  expect(target.releasePointerCapture).toHaveBeenCalledTimes(1)
  target.emit('pointerup', 2)
  expect(gesture.getState()).toBeUndefined()
  expect(target.releasePointerCapture).toHaveBeenCalledTimes(2)
  detach()
})

function throwOnMatchingEvent(name: string, expected: string, error: Error) {
  if (name === expected) {
    throw error
  }
}

it('rolls back element and window registrations without resetting the caller', () => {
  const host = createElement()
  const target = Object.assign(createElement(), {
    ownerDocument: {
      defaultView: host,
    },
  })
  const session = createSession()
  const reset = vi.spyOn(session, 'reset')
  const failure = new Error('add')
  const add = target.addEventListener

  vi.spyOn(target, 'addEventListener').mockImplementation((name, listener) => {
    const value = add(name, listener)

    throwOnMatchingEvent(name, 'pointermove', failure)

    return value
  })
  expect(() =>
    bindGesture(target, session, {
      touchAction: 'none',
    }),
  ).toThrow(expect.toSatisfy(error => error === failure))
  expect(host.listeners.size).toBe(0)
  expect(target.listeners.size).toBe(0)
  expect(target.style.touchAction).toBe('auto')
  expect(reset).not.toHaveBeenCalled()
})

it('finishes unbinding after a removal fails and ignores stale input', () => {
  const target = createElement()
  const session = createSession()
  const reset = vi.spyOn(session, 'reset')
  const stop = bindGesture(target, session, {
    touchAction: 'none',
  })

  target.emit('pointerdown')
  const remove = target.removeEventListener.bind(target)

  vi.spyOn(target, 'removeEventListener').mockImplementation(
    (name, listener) => {
      throwOnMatchingEvent(name, 'pointerdown', new Error('remove'))

      remove(name, listener)
    },
  )
  expect(stop).toThrow('remove')
  expect(target.releasePointerCapture).toHaveBeenCalledWith(1)
  expect(target.style.touchAction).toBe('auto')
  expect([...target.listeners.keys()]).toStrictEqual(['pointerdown'])
  target.emit('pointerdown')
  expect(session.getState()).toBeUndefined()
  stop()
  expect(reset).toHaveBeenCalledOnce()
})

it('preserves registration errors during hover rollback and disables retained listeners', () => {
  const target = createElement()
  const listener = vi.fn<() => void>()
  const add = target.addEventListener

  vi.spyOn(target, 'addEventListener').mockImplementation((name, handler) => {
    throwOnMatchingEvent(name, 'pointerleave', new Error('add'))

    return add(name, handler)
  })
  vi.spyOn(target, 'removeEventListener').mockImplementation(() => {
    throw new Error('remove')
  })
  expect(() => bindHover(target, listener)).toThrow('add')
  target.listeners.get('pointerenter')?.({
    type: 'pointerenter',
    clientX: 1,
    clientY: 2,
  })
  expect(listener).not.toHaveBeenCalled()
})

it('filters malformed wheel and hover fields before dispatch', () => {
  const target = createElement()
  const listener = vi.fn<() => void>()
  const wheel = bindWheel(target, listener)
  const hover = bindHover(target, listener)

  for (const patch of [
    {
      deltaX: '1',
    },
    {
      deltaY: NaN,
    },
    {
      deltaMode: '0',
    },
    {
      ctrlKey: 1,
    },
    {
      clientX: Infinity,
    },
    {
      preventDefault: true,
    },
  ]) {
    target.listeners.get('wheel')?.({
      deltaX: 1,
      deltaY: 2,
      deltaMode: 0,
      ...patch,
    })
  }

  for (const patch of [
    {
      type: 1,
    },
    {
      clientX: NaN,
    },
    {
      clientY: '2',
    },
    {
      pointerType: 1,
    },
  ]) {
    target.listeners.get('pointerenter')?.({
      type: 'pointerenter',
      clientX: 1,
      clientY: 2,
      ...patch,
    })
  }

  expect(listener).not.toHaveBeenCalled()
  wheel()
  hover()
})

it.each(['pressure', 'tiltX', 'tiltY', 'twist', 'tangentialPressure'])(
  'ignores invalid pen %s until release',
  field => {
    const target = createElement()
    const gesture = createSession()
    const stop = bindGesture(target, gesture)
    const point = {
      pointerId: 1,
      pointerType: 'pen',
      clientX: 1,
      clientY: 2,
      timeStamp: 1,
      pressure: 0,
    }
    const invalid = {
      ...point,
      [field]: NaN,
    }

    target.listeners.get('pointerdown')?.(invalid)
    expect(gesture.getState()).toBeUndefined()
    target.listeners.get('pointerdown')?.(point)
    const first = gesture.getState()

    expect(first?.isFirst).toBe(true)
    target.listeners.get('pointermove')?.(invalid)
    expect(gesture.getState()).toBe(first)
    target.listeners.get('pointerup')?.(invalid)
    expect(gesture.getState()).toBeUndefined()
    stop()
  },
)

it('ignores broken touch lists until a terminal sample', () => {
  const target = createElement(false)
  const session = createSession()
  const stop = bindGesture(target, session)
  const touches = [
    {
      identifier: 1,
      clientX: 2,
      clientY: 0,
    },
  ]

  target.listeners.get('touchstart')?.({
    touches,
    changedTouches: touches,
    timeStamp: 0,
  })
  const first = session.getState()

  expect(first?.isFirst).toBe(true)
  const invalid = {
    touches: null,
    changedTouches: touches,
    timeStamp: 1,
  }

  for (const raw of [null, {}, invalid]) {
    target.listeners.get('touchmove')?.(raw)
    expect(session.getState()).toBe(first)
  }

  target.listeners.get('touchend')?.(invalid)
  expect(session.getState()).toBeUndefined()
  stop()
})

it('rejects duplicate pairs before changing listeners or touch action and permits rebinding', () => {
  const target = createElement()
  const session = createSession()
  const stop = bindGesture(target, session, {
    touchAction: 'none',
  })
  const listener = target.listeners.get('pointerdown')

  target.emit('pointerdown')
  expect(() =>
    bindGesture(target, session, {
      touchAction: 'pan-x',
    }),
  ).toThrow('already bound')
  expect(target.style.touchAction).toBe('none')
  expect(target.listeners.get('pointerdown')).toBe(listener)
  expect(session.getState()?.points).toHaveLength(1)
  stop()
  const release = bindGesture(target, session)

  stop()
  expect(() => bindGesture(target, session)).toThrow('already bound')
  release()
})

it('releases the binding reservation after registration or teardown fails', () => {
  const target = createElement()
  const session = createSession()
  const error = new Error('host')

  vi.spyOn(target, 'addEventListener').mockImplementationOnce(() => {
    throw error
  })
  expect(() => bindGesture(target, session)).toThrow(error)
  const stop = bindGesture(target, session)

  vi.spyOn(session, 'reset').mockImplementationOnce(() => {
    throw error
  })
  expect(stop).toThrow(error)
  bindGesture(target, session)()
})

it('filters starts, suppresses only a pointer click after pan and detaches on abort', () => {
  const target = createElement()
  const gesture = createGesture()
  const controller = new AbortController()
  const unbind = bindGesture(target, gesture, {
    pointerTypes: ['pen'],
    preventClick: true,
    preventContextMenu: true,
    signal: controller.signal,
  })

  target.emit('pointerdown')
  expect(gesture.getState()).toBeUndefined()

  for (const [name, x] of [
    ['pointerdown', 0],
    ['pointermove', 10],
    ['pointerup', 20],
  ] as const) {
    target.listeners.get(name)?.({
      pointerId: 1,
      pointerType: 'pen',
      clientX: x,
      clientY: 0,
      timeStamp: x,
    })
  }

  const preventDefault = vi.fn<() => void>()
  const stopImmediatePropagation = vi.fn<() => void>()

  for (const detail of [0, 1, 1]) {
    target.listeners.get('click')?.({
      detail,
      preventDefault,
      stopImmediatePropagation,
    })
  }

  expect(stopImmediatePropagation).toHaveBeenCalledTimes(1)
  target.listeners.get('contextmenu')?.({
    preventDefault,
  })
  expect(preventDefault).toHaveBeenCalledTimes(2)
  controller.abort()
  unbind()
  bindGesture(target, gesture, {
    signal: controller.signal,
  })
  expect(target.listeners.size).toBe(0)
  gesture.destroy()
})

it('honors touch filters in the fallback and rolls back invalid pan subscriptions', () => {
  const target = createElement(false)
  const gesture = createSession()
  const stop = bindGesture(target, gesture, {
    pointerTypes: ['pen'],
  })

  expect(target.listeners.has('touchstart')).toBe(false)
  stop()
  expect(() =>
    bindGesture(target, gesture, {
      preventClick: true,
      touchAction: 'none',
    }),
  ).toThrow(TypeError)
  expect(target.style.touchAction).toBe('auto')
  expect(target.listeners.size).toBe(0)
})

it('admits secondary mouse presses and cancels on loss of the selected button', () => {
  const target = createElement()
  const gesture = createSession()
  const stop = bindGesture(target, gesture, {
    buttons: 2,
  })

  target.emit('pointerdown')
  expect(gesture.getState()).toBeUndefined()
  target.emit('pointerdown', 1, 2)
  const dispatchMouseMove = (buttons: number) =>
    target.listeners.get('pointermove')?.({
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 4,
      clientY: 5,
      timeStamp: 10,
      buttons,
    })

  dispatchMouseMove(2)
  expect(gesture.getState()?.center.x).toBe(4)
  dispatchMouseMove(1)
  expect(gesture.getState()).toBeUndefined()
  expect(target.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(1)
  stop()
})

it('ignores nested controls only at press and cancels a captured drag beyond the rectangle', () => {
  const target = {
    ...createElement(),
    getBoundingClientRect() {
      return {
        left: 0,
        right: 100,
        top: 0,
        bottom: 50,
      }
    },
  }
  const onPanCancel = vi.fn<() => void>()
  const gesture = createGesture({
    onPanCancel,
  })
  const stop = bindGesture(target, gesture, {
    ignore: 'button',
    cancelOnLeave: true,
  })
  const child = {
    matches: () => false,
    parentElement: {
      matches: (selector: string) => selector === 'button',
      parentElement: target,
    },
  }
  const dispatchPointerEvent = (name: string, x: number, source: unknown) =>
    target.listeners.get(name)?.({
      target: source,
      pointerId: 1,
      pointerType: 'touch',
      clientX: x,
      clientY: 10,
      timeStamp: x,
    })

  dispatchPointerEvent('pointerdown', 1, child)
  expect(gesture.getState()).toBeUndefined()
  dispatchPointerEvent('pointerdown', 2, target)
  dispatchPointerEvent('pointermove', 100, child)
  expect(gesture.getState()?.center.x).toBe(100)
  dispatchPointerEvent('pointermove', 101, child)
  expect(onPanCancel).toHaveBeenCalledOnce()
  expect(gesture.getState()).toBeUndefined()
  stop()
  gesture.destroy()
})

it('filters touch starts and checks the final client coordinates before mapping', () => {
  const target = {
    ...createElement(false),
    getBoundingClientRect() {
      return {
        left: 0,
        right: 100,
        top: 0,
        bottom: 50,
      }
    },
  }
  const onTap = vi.fn<() => void>()
  const gesture = createGesture({
    mapPoint() {
      return {
        x: 1,
        y: 1,
      }
    },
    onTap,
  })
  const point = {
    identifier: 1,
    clientX: 40,
    clientY: 10,
  }
  const start = {
    touches: [point],
    changedTouches: [point],
    timeStamp: 0,
  }
  const stop = bindGesture(target, gesture, {
    ignore: event => event === start,
    cancelOnLeave: true,
  })

  target.listeners.get('touchstart')?.(start)
  expect(gesture.getState()).toBeUndefined()
  target.listeners.get('touchstart')?.({
    ...start,
  })
  expect(gesture.getState()).toBeDefined()
  target.listeners.get('touchend')?.({
    touches: [],
    changedTouches: [
      {
        ...point,
        clientX: 101,
      },
    ],
    timeStamp: 50,
  })
  expect(onTap).not.toHaveBeenCalled()
  expect(gesture.getState()).toBeUndefined()
  stop()
  gesture.destroy()
})

it('rejects invalid filters before acquiring a binding', () => {
  const target = createElement()
  const gesture = createSession()

  expect(() =>
    bindGesture(target, gesture, {
      buttons: 32,
    }),
  ).toThrow(RangeError)
  expect(() =>
    bindGesture(target, gesture, {
      cancelOnLeave: true,
    }),
  ).toThrow(TypeError)
  expect(target.listeners.size).toBe(0)
})

it('ignores changes to excluded contacts during a valid touch session', () => {
  const target = createElement(false)
  const tap = vi.fn<() => void>()
  const changes: number[][] = []
  const gesture = createGesture({
    onTap: tap,
    onInput: frame => changes.push(frame.changedPoints.map(point => point.id)),
  })
  const active = {
    identifier: 1,
    clientX: 2,
    clientY: 4,
  }
  const ignored = {
    ...active,
    identifier: 2,
  }
  const foreign = {
    timeStamp: 10,
    touches: [active, ignored],
    changedTouches: [ignored],
  }
  const unbind = bindGesture(target, gesture, {
    ignore: event => event === foreign,
  })

  target.listeners.get('touchstart')?.({
    timeStamp: 0,
    touches: [active],
    changedTouches: [active],
  })
  target.listeners.get('touchstart')?.(foreign)
  target.listeners.get('touchmove')?.(foreign)
  target.listeners.get('touchmove')?.({
    ...foreign,
    changedTouches: [active, ignored],
  })
  target.listeners.get('touchcancel')?.({
    ...foreign,
    touches: [active],
  })
  target.listeners.get('touchend')?.({
    timeStamp: 30,
    touches: [],
    changedTouches: [active],
  })
  expect(changes).toStrictEqual([[1], [1], [1]])
  expect(tap).toHaveBeenCalledOnce()
  unbind()
  gesture.destroy()
})

it('tracks only uncaptured contacts outside and removes temporary listeners', () => {
  const host = createElement()
  const target = Object.assign(createElement(), {
    ownerDocument: {
      defaultView: host,
    },
  })
  const frames: string[] = []
  const session = createSession({
    onInput: frame => frames.push(frame.type),
  })
  const stop = bindGesture(target, session)

  target.setPointerCapture.mockImplementation(() => {
    throw new Error('Capture rejected')
  })
  target.emit('pointerdown', 1)
  target.emit('pointerdown', 2)
  host.emit('pointerup', 3)
  host.emit('pointermove', 1)
  host.emit('pointerup', 1)
  expect(session.getState()?.points.map(point => point.id)).toStrictEqual([2])
  host.emit('pointercancel', 2)
  expect(frames).toStrictEqual(['start', 'start', 'move', 'end', 'cancel'])
  expect([...host.listeners.keys()]).toStrictEqual(['blur', 'pagehide'])
  expect(target.releasePointerCapture).not.toHaveBeenCalled()

  target.emit('pointerdown', 1)
  const late = host.listeners.get('pointerup')

  expect(late).toBeDefined()
  stop()
  expect(host.listeners.size).toBe(0)
  late?.({
    pointerId: 1,
  })
  expect(frames.at(-1)).toBe('start')
})

for (const family of ['pointer', 'touch'] as const) {
  it.each(['blur', 'pagehide', 'visibilitychange'] as const)(
    `cancels ${family} input once on %s and accepts the same contact after recovery`,
    reason => {
      const host = createElement()
      const ownerDocument = Object.assign(createElement(), {
        defaultView: host,
        hidden: false,
      })
      const target = Object.assign(createElement(family === 'pointer'), {
        ownerDocument,
      })
      const frames: string[] = []
      const session = createSession({
        onInput: frame => frames.push(frame.type),
      })
      const stop = bindGesture(target, session)
      const point = {
        identifier: 1,
        clientX: 1,
        clientY: 2,
      }
      const start = {
        pointer: () => target.emit('pointerdown', 1),
        touch() {
          return target.listeners.get('touchstart')?.({
            touches: [point],
            changedTouches: [point],
            timeStamp: 1,
          })
        },
      }[family]
      const interrupt = {
        blur: () => host.emit('blur'),
        pagehide: () => host.emit('pagehide'),
        visibilitychange() {
          ownerDocument.hidden = true
          ownerDocument.emit('visibilitychange')
        },
      }

      start()
      ownerDocument.emit('visibilitychange')
      expect(session.getState()).toBeDefined()
      interrupt[reason]()
      expect(session.getState()).toBeUndefined()
      host.emit('blur')
      host.emit('pagehide')
      expect(frames).toStrictEqual(['start', 'cancel'])
      expect(target.releasePointerCapture.mock.calls).toStrictEqual(
        {
          pointer: [[1]],
          touch: [],
        }[family],
      )

      ownerDocument.hidden = false
      ownerDocument.emit('visibilitychange')
      start()
      expect(session.getState()?.points[0]?.id).toBe(1)
      stop()
      expect(host.listeners.size).toBe(0)
      expect(ownerDocument.listeners.size).toBe(0)
    },
  )
}

it('does not recapture a reset contact when it crosses into an iframe', () => {
  const host = createElement()
  const target = Object.assign(createElement(), {
    ownerDocument: {
      defaultView: host,
    },
    hasPointerCapture: () => false,
  })
  const gesture = createSession()
  const stop = bindGesture(target, gesture)

  target.emit('pointerdown')
  expect(host.listeners.has('pointerout')).toBe(true)
  gesture.reset()
  host.listeners.get('pointerout')?.({
    pointerId: 1,
    relatedTarget: {
      localName: 'iframe',
    },
  })
  expect(target.setPointerCapture).toHaveBeenCalledOnce()
  expect([...host.listeners.keys()]).toStrictEqual(['blur', 'pagehide'])
  stop()
})

it('forwards the same window and element event once per binding', () => {
  const host = createElement()
  const target = Object.assign(createElement(), {
    ownerDocument: {
      defaultView: host,
    },
    hasPointerCapture: () => false,
  })
  const frames: string[] = []
  const session = createSession({
    onInput: frame => frames.push(frame.type),
  })
  const stop = bindGesture(target, session)
  const update = {
    pointerId: 1,
    pointerType: 'mouse',
    clientX: 10,
    clientY: 12,
    timeStamp: 10,
    composedPath: () => [host],
  }

  target.emit('pointerdown')
  host.listeners.get('pointermove')?.(update)
  target.listeners.get('pointermove')?.(update)
  host.listeners.get('pointerup')?.({
    ...update,
    composedPath: () => [target, host],
  })
  expect(frames).toStrictEqual(['start', 'move', 'end'])
  expect(target.releasePointerCapture).not.toHaveBeenCalled()
  expect([...host.listeners.keys()]).toStrictEqual(['blur', 'pagehide'])
  stop()
})

it('filters retargeted presses along the composed path only below the surface', () => {
  const control = {
    matches: (selector: string) => selector === 'button',
  }
  const target = {
    ...createElement(),
    ...control,
  }
  const session = createSession()
  const stop = bindGesture(target, session, {
    ignore: 'button',
  })
  const shadowHost = {
    matches: () => false,
  }

  function press(path: unknown[]) {
    target.listeners.get('pointerdown')?.({
      pointerId: 1,
      pointerType: 'touch',
      clientX: 10,
      clientY: 12,
      timeStamp: 5,
      target: shadowHost,
      composedPath: () => path,
    })
  }

  press([{}, control, shadowHost, target])
  expect(session.getState()).toBeUndefined()
  press([{}, shadowHost, target, control])
  expect(session.getState()?.center.x).toBe(10)
  expect(target.setPointerCapture).not.toHaveBeenCalled()
  stop()
})

it.each([
  [true, 'end', 1],
  [false, 'cancel', 0],
] as const)(
  'handles iframe entry when deferred capture succeeds: %s',
  (accepted, terminal, releases) => {
    const host = createElement()
    const target = {
      ...createElement(),
      ownerDocument: {
        defaultView: host,
      },
      hasPointerCapture: () => accepted,
    }
    const frames: string[] = []
    const session = createSession({
      onInput: frame => frames.push(frame.type),
    })
    const stop = bindGesture(target, session)
    const pointer = {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 10,
      clientY: 12,
      timeStamp: 5,
    }

    target.listeners.get('pointerdown')?.({
      ...pointer,
      target: {},
    })
    expect(target.setPointerCapture).not.toHaveBeenCalled()
    const crossing = {
      ...pointer,
      timeStamp: 6,
      relatedTarget: {
        localName: 'iframe',
      },
    }

    host.listeners.get('pointerout')?.(crossing)
    host.listeners.get('pointerout')?.(crossing)
    expect(target.setPointerCapture).toHaveBeenCalledOnce()
    host.listeners.get('pointerup')?.({
      ...pointer,
      timeStamp: 7,
    })
    expect(frames).toStrictEqual(['start', terminal])
    expect(target.releasePointerCapture).toHaveBeenCalledTimes(releases)
    expect([...host.listeners.keys()]).toStrictEqual(['blur', 'pagehide'])
    stop()
  },
)

it.each(['pointercancel', 'lostpointercapture'])(
  'releases only the interrupted capture on scoped %s',
  name => {
    const target = createElement()
    const phases: string[] = []
    const gesture = createGesture({
      pointerCancel: 'contact',
      pan: {
        resumeAfterMultiTouch: true,
      },
      onInput: frame => phases.push(frame.type),
      onPan: event => phases.push(String(event.movement.x)),
    })
    const unbind = bindGesture(target, gesture)

    target.emit('pointerdown', 1)
    target.emit('pointerdown', 2)
    target.emit(name, 1)
    target.emit('lostpointercapture', 1)
    expect(target.releasePointerCapture.mock.calls).toStrictEqual([[1]])
    expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([2])
    target.listeners.get('pointermove')?.({
      pointerId: 2,
      clientX: 23,
      clientY: 4,
      timeStamp: 30,
    })
    target.emit('pointerup', 2)
    expect(phases).toStrictEqual([
      'start',
      'start',
      'cancel',
      '20',
      'move',
      'end',
    ])
    expect(target.releasePointerCapture.mock.calls).toStrictEqual([[1], [2]])
    unbind()
    gesture.destroy()
  },
)

it('retains native pointer capture until the last binding releases the contact', () => {
  const surface = Object.assign(new EventTarget(), {
    style: {
      touchAction: 'auto',
    },
    onpointerdown: null,
    setPointerCapture: vi.fn<(id: number) => void>(),
    releasePointerCapture: vi.fn<(id: number) => void>(),
  })
  const first = createSession()
  const second = createSession()
  const detachFirst = bindGesture(surface, first)
  const detachSecond = bindGesture(surface, second)
  const pointer = {
    pointerId: 7,
    pointerType: 'touch',
    clientX: 10,
    clientY: 12,
    button: 0,
    pressure: 0.5,
  }

  surface.dispatchEvent(Object.assign(new Event('pointerdown'), pointer))
  expect(surface.setPointerCapture).toHaveBeenCalledExactlyOnceWith(7)
  detachFirst()
  expect(surface.releasePointerCapture).not.toHaveBeenCalled()
  surface.dispatchEvent(
    Object.assign(new Event('pointermove'), {
      ...pointer,
      clientX: 30,
    }),
  )
  expect(second.getState()?.center.x).toBe(30)
  surface.dispatchEvent(Object.assign(new Event('pointerup'), pointer))
  detachSecond()
  expect(surface.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(7)
})

it('keeps the surviving touch in the fallback and clears all contacts on window blur', () => {
  const host = createElement()
  const target = {
    ...createElement(false),
    ownerDocument: {
      defaultView: host,
    },
  }
  const gesture = createGesture({
    pointerCancel: 'contact',
  })
  const unbind = bindGesture(target, gesture)
  const first = {
    identifier: 1,
    clientX: 10,
    clientY: 20,
  }
  const second = {
    ...first,
    identifier: 2,
  }

  target.listeners.get('touchstart')?.({
    timeStamp: 0,
    touches: [first, second],
    changedTouches: [first, second],
  })
  target.listeners.get('touchcancel')?.({
    timeStamp: 10,
    touches: [second],
    changedTouches: [first],
  })
  expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([2])
  target.listeners.get('touchstart')?.({
    timeStamp: 20,
    touches: [first, second],
    changedTouches: [first],
  })
  expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([
    2, 1,
  ])
  host.emit('blur')
  expect(gesture.getState()).toBeUndefined()
  unbind()
  gesture.destroy()
})

it('rolls back a binding if the signal aborts before its listener is installed', () => {
  const controller = new AbortController()
  const target = createElement()
  const session = createSession()
  const register = target.addEventListener

  target.addEventListener = (name, listener) => {
    controller.abort()

    return register(name, listener)
  }
  const stop = bindGesture(target, session, {
    signal: controller.signal,
    touchAction: 'none',
  })

  expect(target.listeners.size).toBe(0)
  expect(target.style.touchAction).toBe('auto')
  const detach = bindGesture(target, session)

  stop()
  target.emit('pointerdown')
  expect(session.getState()).toBeDefined()
  detach()
})

it('restores the external touch action when a later binding supersedes the original policy', () => {
  const target = createElement()
  const first = bindGesture(target, createSession(), {
    touchAction: 'none',
  })

  target.style.touchAction = 'pan-y'
  const second = bindGesture(target, createSession(), {
    touchAction: 'pan-x',
  })

  first()
  expect(target.style.touchAction).toBe('pan-x')
  second()
  expect(target.style.touchAction).toBe('pan-y')
})

it('prevents the context menu on touch-only hosts and tolerates events without preventDefault', () => {
  const target = createElement(false)
  const stop = bindGesture(target, createSession(), {
    preventContextMenu: true,
  })
  const preventDefault = vi.fn<() => void>()

  target.listeners.get('contextmenu')?.({})
  target.listeners.get('contextmenu')?.({
    preventDefault,
  })
  expect(preventDefault).toHaveBeenCalledOnce()
  stop()
  expect(target.listeners.has('contextmenu')).toBe(false)
})

it('keeps secondary mouse drags active when the host opens its menu on press', () => {
  const target = createElement()
  const session = createSession()
  const stop = bindGesture(target, session, {
    preventContextMenu: true,
    buttons: 2,
  })

  target.emit('pointerdown', 1, 2)
  const preventDefault = vi.fn<() => void>()

  target.listeners.get('contextmenu')?.({
    preventDefault,
  })
  expect(preventDefault).toHaveBeenCalledOnce()
  expect(session.getState()?.points).toHaveLength(1)
  target.emit('pointerup', 1, 2)
  expect(session.getState()).toBeUndefined()
  stop()
})

it.each(['touchend', 'touchcancel'])(
  'clears a touch session when %s lacks the changed contact list',
  name => {
    const target = createElement(false)
    const phases: string[] = []
    const session = createSession({
      onInput: frame => phases.push(frame.type),
    })
    const stop = bindGesture(target, session)
    const touches = [
      {
        identifier: 0,
        clientX: 8,
        clientY: 10,
      },
    ]
    const start = {
      touches,
      changedTouches: touches,
      timeStamp: 0,
    }

    target.listeners.get('touchstart')?.(start)
    target.listeners.get(name)?.({
      touches: [],
      timeStamp: 1,
    })
    expect(session.getState()).toBeUndefined()
    target.listeners.get('touchstart')?.({
      ...start,
      timeStamp: 2,
    })
    expect(phases).toStrictEqual(['start', 'cancel', 'start'])
    stop()
  },
)

it('ignores ordinary window exits and retries capture only on entry into a frame', () => {
  const host = createElement()
  const target = {
    ...createElement(),
    ownerDocument: {
      defaultView: host,
    },
  }
  const session = createSession()
  const stop = bindGesture(target, session)
  const pointer = {
    pointerId: 4,
    pointerType: 'touch',
    clientX: 1,
    clientY: 2,
    timeStamp: 1,
  }

  target.listeners.get('pointerdown')?.({
    ...pointer,
    target: {},
  })
  const leave = host.listeners.get('pointerout')

  leave?.(pointer)
  leave?.({
    ...pointer,
    relatedTarget: {
      localName: 'div',
    },
  })
  leave?.({
    ...pointer,
    pointerId: 5,
    relatedTarget: {
      localName: 'frame',
    },
  })
  expect(target.setPointerCapture).not.toHaveBeenCalled()
  leave?.({
    ...pointer,
    relatedTarget: {
      localName: 'frame',
    },
  })
  expect(target.setPointerCapture).toHaveBeenCalledExactlyOnceWith(4)
  stop()
  expect(target.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(4)
  expect(host.listeners.size).toBe(0)
})

it('suppresses a drag click once even without stopImmediatePropagation', () => {
  const target = createElement()
  const gesture = createGesture()
  const stop = bindGesture(target, gesture, {
    preventClick: true,
  })

  target.emit('pointerdown')
  target.listeners.get('pointermove')?.({
    pointerId: 1,
    pointerType: 'mouse',
    buttons: 1,
    clientX: 50,
    clientY: 4,
    timeStamp: 10,
  })
  target.listeners.get('pointerup')?.({
    pointerId: 1,
    pointerType: 'mouse',
    buttons: 0,
    clientX: 50,
    clientY: 4,
    timeStamp: 12,
  })
  const preventDefault = vi.fn<() => void>()
  const click = {
    detail: 1,
    preventDefault,
  }

  target.listeners.get('click')?.(click)
  target.listeners.get('click')?.(click)
  expect(preventDefault).toHaveBeenCalledOnce()
  stop()
  gesture.destroy()
})

it.each(['pointerout', 'pointermove'] as const)(
  'cancels a pen once on %s with no buttons and accepts the same id again',
  name => {
    const host = createElement()
    const target = {
      ...createElement(),
      ownerDocument: {
        defaultView: host,
      },
    }
    const phases: string[] = []
    const gesture = createGesture({
      onInput: frame => phases.push(frame.type),
      onPanCancel: () => phases.push('panCancel'),
    })
    const stop = bindGesture(target, gesture)
    const pen = {
      pointerId: 1,
      pointerType: 'pen',
      buttons: 1,
      clientX: 0,
      clientY: 0,
      timeStamp: 0,
    }
    const move = {
      ...pen,
      clientX: 20,
      timeStamp: 10,
    }

    target.listeners.get('pointerdown')?.(pen)
    host.listeners.get('pointerout')?.({
      ...pen,
      relatedTarget: null,
    })
    host.listeners.get('pointerout')?.({
      ...pen,
      buttons: 0,
      relatedTarget: target,
    })
    host.listeners.get('pointermove')?.(move)
    host.listeners.get(name)?.({
      ...move,
      buttons: 0,
      relatedTarget: null,
      timeStamp: 20,
    })
    expect([...host.listeners.keys()]).toStrictEqual(['blur', 'pagehide'])
    expect(target.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(1)
    target.emit('lostpointercapture')
    host.emit('blur')
    target.emit('pointerup')
    expect(phases).toStrictEqual(['start', 'move', 'panCancel', 'cancel'])
    target.listeners.get('pointerdown')?.({
      ...pen,
      timeStamp: 30,
    })
    expect(phases.at(-1)).toBe('start')
    expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([1])
    host.emit('blur')
    target.listeners.get('pointerdown')?.({
      ...pen,
      pointerId: 2,
      timeStamp: 40,
    })
    expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([2])
    stop()
    gesture.destroy()
  },
)

it.each(['pointerout', 'pointermove'] as const)(
  'keeps the other contact after scoped pen cancellation on %s',
  name => {
    const host = createElement()
    const target = {
      ...createElement(),
      ownerDocument: {
        defaultView: host,
      },
    }
    const gesture = createSession({
      pointerCancel: 'contact',
    })
    const stop = bindGesture(target, gesture)
    const pen = {
      pointerId: 2,
      pointerType: 'pen',
      buttons: 32,
      clientX: 0,
      clientY: 0,
      timeStamp: 10,
    }

    target.emit('pointerdown')
    target.listeners.get('pointerdown')?.(pen)
    host.listeners.get(name)?.({
      ...pen,
      buttons: 0,
      timeStamp: 20,
    })
    expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([1])
    expect(target.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(2)
    host.emit('blur')
    expect(target.releasePointerCapture.mock.calls).toStrictEqual([[2], [1]])
    stop()
  },
)

it('derives CSS from enabled recognizers and committed settings before contact', () => {
  const target = createElement()
  const gesture = createGesture({
    pan: {
      axis: 'x',
    },
  })
  const stop = bindGesture(target, gesture, {
    touchAction: 'compute',
  })

  expect(target.style.touchAction).toBe('none')

  for (const name of [
    'pinch',
    'rotate',
    'transform',
    'twoFingerPan',
  ] as const) {
    gesture.disable(name)
  }

  expect(target.style.touchAction).toBe('pinch-zoom')
  gesture.updateOptions({
    swipe: {
      direction: 'left',
    },
  })
  expect(target.style.touchAction).toBe('pan-y pinch-zoom')
  gesture.disable('swipe')
  gesture.updateOptions({
    pan: {
      axis: 'y',
    },
  })
  expect(target.style.touchAction).toBe('pan-x pinch-zoom')
  expect(() =>
    gesture.updateOptions({
      pan: {
        threshold: -1,
      },
    }),
  ).toThrow(RangeError)
  expect(target.style.touchAction).toBe('pan-x pinch-zoom')
  gesture.disable()
  expect(target.style.touchAction).toBe('auto')
  gesture.enable()
  expect(target.style.touchAction).toBe('pan-x pinch-zoom')
  gesture.disable('pan')
  expect(target.style.touchAction).toBe('manipulation')
  gesture.disable('tap')
  expect(target.style.touchAction).toBe('auto')
  gesture.enable('rotate')
  expect(target.style.touchAction).toBe('none')
  stop()
  gesture.enable('pan')
  expect(target.style.touchAction).toBe('auto')
  gesture.destroy()
})

it('combines computed bindings behind explicit values and respects external edits', () => {
  const target = createElement(false)
  const first = createGesture({
    only: ['pan'],
    pan: {
      axis: 'x',
    },
  })
  const second = createGesture({
    only: ['swipe'],
    swipe: {
      direction: 'down',
    },
  })
  const third = createSession()
  const stop = bindGesture(target, first, {
    touchAction: 'compute',
  })
  const override = bindGesture(target, third, {
    touchAction: 'pan-y',
  })
  const remove = bindGesture(target, second, {
    touchAction: 'compute',
  })

  expect(target.style.touchAction).toBe('pan-y')
  override()
  expect(target.style.touchAction).toBe('pinch-zoom')
  first.updateOptions({
    pan: {
      maxPointers: 2,
    },
  })
  expect(target.style.touchAction).toBe('none')
  remove()
  expect(target.style.touchAction).toBe('pan-y')
  target.style.touchAction = 'manipulation'
  first.disable()
  stop()
  expect(target.style.touchAction).toBe('manipulation')
  first.destroy()
  second.destroy()
  third.destroy()
})

it('rolls back unsupported sessions and detaches computed policies on abort', () => {
  const target = createElement()
  const session = createSession()

  expect(() =>
    bindGesture(target, session, {
      touchAction: 'compute',
    }),
  ).toThrow(/manager/)
  bindGesture(target, session)()
  session.destroy()
  const gesture = createGesture({
    only: ['tap'],
  })
  const abort = new AbortController()
  const stop = bindGesture(target, gesture, {
    touchAction: 'compute',
    signal: abort.signal,
  })

  expect(target.style.touchAction).toBe('manipulation')
  abort.abort()
  gesture.disable()
  gesture.enable()
  stop()
  expect(target.style.touchAction).toBe('auto')
  gesture.destroy()
})

it('tracks pen exits directly on a surface without a hosting window', () => {
  const target = createElement()
  const gesture = createSession({
    pointerCancel: 'contact',
  })
  const stop = bindGesture(target, gesture)
  const pen = {
    pointerType: 'pen',
    pointerId: 2,
    buttons: 0,
    clientX: 3,
    clientY: 4,
    timeStamp: 10,
    relatedTarget: null,
  }

  target.emit('pointerdown')
  target.listeners.get('pointerdown')?.(pen)
  target.listeners.get('pointermove')?.({
    ...pen,
    timeStamp: 11,
  })
  expect(gesture.getState()?.points).toHaveLength(2)
  target.listeners.get('pointerout')?.({
    ...pen,
    timeStamp: 12,
  })
  expect(gesture.getState()?.points.map(point => point.id)).toStrictEqual([1])
  expect(target.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(2)
  target.listeners.get('pointerdown')?.({
    ...pen,
    timeStamp: 13,
  })
  expect(gesture.getState()?.points).toHaveLength(2)
  stop()
  expect(target.listeners.size).toBe(0)
  gesture.destroy()
})
