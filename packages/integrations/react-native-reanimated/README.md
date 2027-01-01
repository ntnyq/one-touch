<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/react-native-reanimated</h1>

<p align="center">Pan, pinch and rotate on the React Native UI thread.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/react-native-reanimated"><img src="https://img.shields.io/npm/v/@one-touch/react-native-reanimated.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/react-native-reanimated"><img src="https://img.shields.io/npm/dy/@one-touch/react-native-reanimated.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/react-native-reanimated">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/react-native-reanimated
```

## Usage

Use a New Architecture app. The [Expo SDK 55 example](https://github.com/ntnyq/one-touch/tree/main/examples/react-native) uses Gesture Handler 2, Reanimated 4 and Worklets. Install compatible versions in the app and rebuild the native development client when native dependencies change.

[Expo SDK 55](https://docs.expo.dev/versions/v55.0.0/sdk/reanimated/) configures the Babel plugin through its preset. With manual Babel configuration, put `react-native-worklets/plugin` last. Compile both `@one-touch/react-native-reanimated` and `@one-touch/physics`. If the adapter reports a missing worklet, check Babel exclusions and restart Metro with a clean cache.

```ts
import { createReanimatedAdapter } from '@one-touch/react-native-reanimated'
import type { NativeSharedValue } from '@one-touch/react-native-reanimated'

export function createDrag(
  runtime: Parameters<typeof createReanimatedAdapter>[0],
  position: NativeSharedValue,
) {
  return createReanimatedAdapter(runtime).pan({
    x: { position, min: -96, max: 96, snapPoints: [-96, 0, 96] },
  })
}
```

## Motion and lifecycle

- `pan({ x, y })` needs at least one axis. Use distinct shared values in layout points. `pinch(options)` multiplies the starting scale by the gesture scale and scales the release velocity by the same starting value. `rotation(options)` adds radians. Combine builders with `Gesture.Simultaneous`.
- Give each property finite `min <= max` and an initial shared value in range. `overscroll` defaults to zero for hard bounds. For pinch, keep `0 <= overscroll < min`. Supply finite `snapPoints` within bounds. Rebuild the gesture when limits or targets change.
- Activation interrupts the current animation. Cancellation restores the bounded starting value. Failure before activation leaves the animation running. On release, the nearest snap point takes priority, then overscroll springs back. With no targets, `decay: true` enables bounded inertia for in-range releases. Velocities use units per second.
- Keep `onStart`, `onUpdate`, `onFinalize` and `runOnJS(false)` intact. Attach a worklet to `onEnd` and use [scheduleOnRN](https://docs.swmansion.com/react-native-worklets/docs/threading/scheduleOnRN/) for a successful release notification. Read position in `useAnimatedStyle`. Keep the shared values and detector in the same mounted component.

Use the [Expo performance example](https://github.com/ntnyq/one-touch/blob/main/examples/react-native/README.md) to compare baseline and stalled JS frame cadence, exercise pan versus hold arbitration and animation interruption, and export repeated rounds as JSON. Run `pnpm run bench:native reference.json current.json` from the repository root to check for regressions.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
