import { clamp, rubberband, snap } from '@one-touch/physics'
import { createMotion } from './motion.ts'
import type {
  NativeAnimationRuntime,
  NativeBuilder,
  NativeMotion,
  NativePanOptions,
  PanSample,
  PinchSample,
  RotationSample,
} from './types.ts'

/**
 * Bind independent pan axes to one native gesture lifecycle.
 * @param runtime - Native animation primitives.
 * @param gesture - Concrete Gesture Handler pan builder.
 * @param options - Shared values for the active axes.
 * @returns The configured pan builder.
 */
function bindPan<Pan extends NativeBuilder<PanSample>>(
  runtime: NativeAnimationRuntime,
  gesture: Pan,
  options: NativePanOptions,
): Pan {
  const { x, y } = options

  if (!x && !y) {
    throw new RangeError('A native pan needs an axis')
  }

  if (x && y && x.position === y.position) {
    throw new RangeError('Pan axes require distinct shared values')
  }

  const horizontal = x && createMotion(runtime, x)
  const vertical = y && createMotion(runtime, y)

  gesture.runOnJS(false)
  gesture.onStart(() => {
    'worklet'
    horizontal?.start()
    vertical?.start()
  })
  gesture.onUpdate(event => {
    'worklet'
    horizontal?.update(event.translationX)
    vertical?.update(event.translationY)
  })
  gesture.onFinalize((event, success) => {
    'worklet'
    horizontal?.finish(event.translationX, event.velocityX, success)
    vertical?.finish(event.translationY, event.velocityY, success)
  })

  return gesture
}

/**
 * Build native recognizers without routing per-frame updates through React.
 * @param runtime - Gesture Handler builders, Reanimated primitives and Worklets guard.
 * @returns Factories preserving the concrete native gesture types for composition.
 * @example
 * ```typescript
 * import { createReanimatedAdapter } from 'one-touch/react-native-reanimated'
 * import { Gesture } from 'react-native-gesture-handler'
 * import { makeMutable, cancelAnimation, withSpring, withDecay } from 'react-native-reanimated'
 * import { isWorkletFunction } from 'react-native-worklets'
 * const native = createReanimatedAdapter({ Gesture, makeMutable, cancelAnimation, withSpring, withDecay, isWorkletFunction })
 * const x = makeMutable(0)
 * const drag = native.pan({ x: { position: x, min: -100, max: 100 } })
 * ```
 */
export function createReanimatedAdapter<
  Pan extends NativeBuilder<PanSample>,
  Pinch extends NativeBuilder<PinchSample>,
  Rotation extends NativeBuilder<RotationSample>,
>(
  runtime: NativeAnimationRuntime & {
    /**
     * Native Gesture Handler constructors from the application.
     */
    Gesture: { Pan: () => Pan; Pinch: () => Pinch; Rotation: () => Rotation }
  },
) {
  const { Gesture } = runtime

  if (![clamp, rubberband, snap].every(fn => runtime.isWorkletFunction(fn))) {
    throw new Error(
      'Compile @one-touch/physics with react-native-worklets/plugin',
    )
  }

  return {
    /**
     * Drag on one or both axes. Bind the returned gesture to GestureDetector.
     * @param options - Independent horizontal and vertical motion.
     * @returns A native pan builder.
     * @example
     * ```typescript
     * import type { createReanimatedAdapter } from 'one-touch/react-native-reanimated'
     * import { makeMutable } from 'react-native-reanimated'
     * declare const native: ReturnType<typeof createReanimatedAdapter>
     * const x = makeMutable(0)
     * const drag = native.pan({ x: { position: x, min: 0, max: 200, decay: true } })
     * ```
     */
    pan(options: NativePanOptions): Pan {
      return bindPan(runtime, Gesture.Pan(), options)
    },
    /**
     * Multiply the activation scale by the native pinch factor.
     * @param options - Positive scale limits and optional targets.
     * @returns A native pinch builder.
     * @example
     * ```typescript
     * import type { createReanimatedAdapter } from 'one-touch/react-native-reanimated'
     * import { makeMutable } from 'react-native-reanimated'
     * declare const native: ReturnType<typeof createReanimatedAdapter>
     * const scale = makeMutable(1)
     * const zoom = native.pinch({position:scale,min:0.5,max:4})
     * ```
     */
    pinch(options: NativeMotion): Pinch {
      const motion = createMotion(runtime, options, true)
      const gesture = Gesture.Pinch()

      gesture.runOnJS(false)
      gesture.onStart(motion.start)
      gesture.onUpdate(event => {
        'worklet'
        motion.update(event.scale)
      })
      gesture.onFinalize((event, success) => {
        'worklet'
        motion.finish(event.scale, event.velocity, success)
      })

      return gesture
    },
    /**
     * Accumulate native rotation in radians.
     * @param options - Angular limits, targets and settling behavior.
     * @returns A native rotation builder.
     * @example
     * ```typescript
     * import type { createReanimatedAdapter } from 'one-touch/react-native-reanimated'
     * import { makeMutable } from 'react-native-reanimated'
     * declare const native: ReturnType<typeof createReanimatedAdapter>
     * const angle = makeMutable(0)
     * const turn = native.rotation({position:angle,min:-Math.PI,max:Math.PI})
     * ```
     */
    rotation(options: NativeMotion): Rotation {
      const motion = createMotion(runtime, options)
      const gesture = Gesture.Rotation()

      gesture.runOnJS(false)
      gesture.onStart(motion.start)
      gesture.onUpdate(event => {
        'worklet'
        motion.update(event.rotation)
      })
      gesture.onFinalize((event, success) => {
        'worklet'
        motion.finish(event.rotation, event.velocity, success)
      })

      return gesture
    },
  }
}
