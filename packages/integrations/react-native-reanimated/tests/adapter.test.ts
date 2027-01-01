import { expect, test, vi } from 'vitest'
import { createReanimatedAdapter } from '../src/index.ts'
import type { NativeAnimationRuntime } from '../src/index.ts'
import type { PanSample, PinchSample, RotationSample } from '../src/types.ts'

class Driver<E> {
  start!: () => void
  update!: (event: E) => void
  finish!: (event: E, success: boolean) => void
  runOnJS = vi.fn<(enabled: boolean) => void>()
  onStart(fn: () => void) {
    this.start = fn
  }
  onUpdate(fn: (event: E) => void) {
    this.update = fn
  }
  onFinalize(fn: (event: E, success: boolean) => void) {
    this.finish = fn
  }
}

function setup() {
  const runtime = {
    Gesture: {
      Pan: () => new Driver<PanSample>(),
      Pinch: () => new Driver<PinchSample>(),
      Rotation: () => new Driver<RotationSample>(),
    },
    makeMutable(value: number) {
      return {
        value,
      }
    },
    cancelAnimation: vi.fn<NativeAnimationRuntime['cancelAnimation']>(),
    withSpring: vi.fn<NativeAnimationRuntime['withSpring']>(target => target),
    withDecay: vi.fn<NativeAnimationRuntime['withDecay']>(() => 42),
    isWorkletFunction: vi.fn<NativeAnimationRuntime['isWorkletFunction']>(
      () => true,
    ),
  }
  const position = {
    value: 2,
  }
  const limits = {
    position,
    min: 1,
    max: 100,
  }

  return {
    runtime,
    native: createReanimatedAdapter(runtime),
    limits,
    position,
  }
}

const sample = {
  translationX: 13,
  translationY: -23,
  velocityX: 40,
  velocityY: -60,
}

test('pan uses cumulative native samples, freezes targets and settles each axis independently', () => {
  const { native, limits, position, runtime } = setup()
  const y = {
    value: 50,
  }
  const snapPoints = [1, 20, 60]
  const pan = native.pan({
    x: {
      ...limits,
      snapPoints,
      decay: true,
    },
    y: {
      ...limits,
      position: y,
      decay: true,
    },
  })

  expect(pan.runOnJS).toHaveBeenCalledWith(false)
  snapPoints.length = 0
  pan.start()
  expect(runtime.cancelAnimation).toHaveBeenCalledTimes(2)
  pan.update(sample)
  pan.update(sample)
  expect([position.value, y.value]).toStrictEqual([15, 27])
  pan.finish(
    {
      ...sample,
      translationX: 49,
    },
    true,
  )
  expect(runtime.withSpring).toHaveBeenCalledWith(60, {
    velocity: 40,
    overshootClamping: true,
  })
  expect(runtime.withDecay).toHaveBeenCalledWith({
    velocity: -60,
    clamp: [1, 100],
  })
  expect([position.value, y.value]).toStrictEqual([60, 42])
})

test('failure before activation and duplicate finalization leave current animations alone', () => {
  const { native, limits, position, runtime } = setup()
  const pan = native.pan({
    x: limits,
  })

  pan.finish(sample, false)
  expect(runtime.cancelAnimation).not.toHaveBeenCalled()
  position.value = 30
  pan.start()
  pan.update({
    ...sample,
    translationX: 300,
  })
  expect(position.value).toBe(100)
  pan.finish(sample, false)
  expect(position.value).toBe(30)
  position.value = 40
  pan.finish(sample, true)
  pan.update(sample)
  expect(position.value).toBe(40)
  pan.start()
  pan.finish(sample, true)
  expect(position.value).toBe(53)
})

test('resisted overscroll returns to the boundary before decay', () => {
  const { native, limits, position, runtime } = setup()
  const pan = native.pan({
    y: {
      ...limits,
      overscroll: 10,
      decay: true,
    },
  })

  pan.start()
  pan.update(sample)
  expect(position.value).toBeLessThan(1)
  expect(position.value).toBeGreaterThan(-9)
  pan.finish(sample, true)
  expect(position.value).toBe(1)
  expect(runtime.withDecay).not.toHaveBeenCalled()
})

test('pinch multiplies the activation scale and scales release velocity', () => {
  const { native, limits, position, runtime } = setup()
  const pinch = native.pinch({
    ...limits,
    decay: true,
  })
  const event = {
    scale: 1.5,
    velocity: 3,
  }

  expect(pinch.runOnJS).toHaveBeenCalledWith(false)
  pinch.start()
  pinch.update(event)
  expect(position.value).toBe(3)
  pinch.finish(event, true)
  expect(runtime.withDecay).toHaveBeenCalledWith({
    velocity: 6,
    clamp: [1, 100],
  })
})

test('rotation uses radians and discards nonfinite samples', () => {
  const { native, limits, position, runtime } = setup()
  const rotation = native.rotation({
    ...limits,
    decay: true,
  })
  const event = {
    rotation: Math.PI,
    velocity: Number.NaN,
  }

  expect(rotation.runOnJS).toHaveBeenCalledWith(false)
  rotation.start()
  rotation.update(event)
  rotation.update({
    ...event,
    rotation: Infinity,
  })
  expect(position.value).toBe(2 + Math.PI)
  rotation.finish(
    {
      ...event,
      rotation: Infinity,
    },
    true,
  )
  expect(position.value).toBe(2)
  rotation.start()
  rotation.finish(event, true)
  expect(position.value).toBe(2 + Math.PI)
  expect(runtime.withDecay).not.toHaveBeenCalled()
})

test('rejects conflicting axes, invalid limits and missing compiler transformations', () => {
  const { native, limits, runtime } = setup()

  expect(() => native.pan({})).toThrow(RangeError)
  expect(() =>
    native.pan({
      x: limits,
      y: limits,
    }),
  ).toThrow(RangeError)
  expect(() =>
    native.pinch({
      ...limits,
      overscroll: 1,
    }),
  ).toThrow(RangeError)

  for (const options of [
    {
      min: 101,
    },
    {
      max: Infinity,
    },
    {
      snapPoints: [0],
    },
    {
      overscroll: -1,
    },
  ]) {
    expect(() =>
      native.rotation({
        ...limits,
        ...options,
      }),
    ).toThrow(RangeError)
  }

  runtime.isWorkletFunction.mockReturnValue(false)
  expect(() => native.pinch(limits)).toThrow(/react-native-reanimated/)
  expect(() => createReanimatedAdapter(runtime)).toThrow(/physics/)
})

test('losing the native race leaves a running spring untouched until another pan activates', () => {
  const { native, limits, position, runtime } = setup()
  const pan = native.pan({
    x: {
      ...limits,
      snapPoints: [1, 100],
    },
  })
  let active = true

  runtime.cancelAnimation.mockImplementation(() => {
    active = false
  })
  pan.finish(sample, false)
  expect(active).toBe(true)
  position.value = 58
  pan.start()
  expect(active).toBe(false)
  pan.update(sample)
  expect(position.value).toBe(71)
  pan.finish(sample, false)
  expect(position.value).toBe(58)
  expect(runtime.withSpring).not.toHaveBeenCalled()
  pan.start()
  pan.finish(sample, true)
  expect(runtime.withSpring).toHaveBeenCalledTimes(1)
  expect(position.value).toBe(100)
})

test('a pan interrupting decay reads the current position and leaves concurrent pinch active', () => {
  const { native, limits, position, runtime } = setup()
  const scale = {
    value: 2,
  }
  const pan = native.pan({
    x: {
      ...limits,
      decay: true,
    },
  })
  const pinch = native.pinch({
    ...limits,
    position: scale,
  })

  pan.start()
  pan.finish(sample, true)
  expect(runtime.withDecay).toHaveBeenCalledTimes(1)
  pinch.start()
  position.value = 33
  pan.start()
  expect(runtime.cancelAnimation).toHaveBeenLastCalledWith(position)
  pan.update(sample)
  pinch.update({
    scale: 2,
    velocity: 1,
  })
  expect(position.value).toBe(46)
  pan.finish(sample, false)
  expect(position.value).toBe(33)
  expect(scale.value).toBe(4)
  pinch.finish(
    {
      scale: 3,
      velocity: 0,
    },
    true,
  )
  expect(scale.value).toBe(6)
})
