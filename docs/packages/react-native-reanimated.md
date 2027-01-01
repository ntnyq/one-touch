# React Native Reanimated

Use `@one-touch/react-native-reanimated` or `one-touch/react-native-reanimated` for UI-thread pan, pinch and rotation. For JavaScript touch handlers, see [React Native](react-native.md).

## Exports

- **Functions** [`createReanimatedAdapter`](../api/react-native-reanimated.md#create-reanimated-adapter)
- **Types** [`NativeSharedValue`](../api/react-native-reanimated.md#native-shared-value), [`NativeMotion`](../api/react-native-reanimated.md#native-motion), [`NativePanOptions`](../api/react-native-reanimated.md#native-pan-options), [`NativeAnimationRuntime`](../api/react-native-reanimated.md#native-animation-runtime)

## Setup

Use a New Architecture app. The [Expo SDK 55 example](https://github.com/ntnyq/one-touch/tree/main/examples/react-native) uses Gesture Handler 2, Reanimated 4 and Worklets. Install compatible versions in the app and rebuild the native development client when native dependencies change.

[Expo SDK 55](https://docs.expo.dev/versions/v55.0.0/sdk/reanimated/) configures the Babel plugin through its preset. With manual Babel configuration, put `react-native-worklets/plugin` last. Compile both `@one-touch/react-native-reanimated` and `@one-touch/physics`. If the adapter reports a missing worklet, check Babel exclusions and restart Metro with a clean cache.

```sh
pnpm add @one-touch/react-native-reanimated
npx expo install react-native-gesture-handler react-native-reanimated react-native-worklets
```

```tsx
import { createReanimatedAdapter } from '@one-touch/react-native-reanimated'
import { useMemo } from 'react'
import { View } from 'react-native'
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler'
import Animated, {
  cancelAnimation,
  makeMutable,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withSpring,
} from 'react-native-reanimated'
import { isWorkletFunction } from 'react-native-worklets'

const native = createReanimatedAdapter({
  Gesture,
  makeMutable,
  cancelAnimation,
  withDecay,
  withSpring,
  isWorkletFunction,
})

export function Slider() {
  const x = useSharedValue(0)
  const drag = useMemo(
    () =>
      native.pan({
        x: {
          position: x,
          min: -96,
          max: 96,
          overscroll: 24,
          snapPoints: [-96, 0, 96],
        },
      }),
    [x],
  )
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }))

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <GestureDetector gesture={drag}>
        <View
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <Animated.View
            style={[
              { width: 64, height: 64, backgroundColor: '#17685c' },
              style,
            ]}
          />
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  )
}
```

## Motion and lifecycle

- `pan({ x, y })` needs at least one axis. Use distinct shared values in layout points. `pinch(options)` multiplies the starting scale by the gesture scale and scales the release velocity by the same starting value. `rotation(options)` adds radians. Combine builders with `Gesture.Simultaneous`.
- Give each property finite `min <= max` and an initial shared value in range. `overscroll` defaults to zero for hard bounds. For pinch, keep `0 <= overscroll < min`. Supply finite `snapPoints` within bounds. Rebuild the gesture when limits or targets change.
- Activation interrupts the current animation. Cancellation restores the bounded starting value. Failure before activation leaves the animation running. On release, the nearest snap point takes priority, then overscroll springs back. With no targets, `decay: true` enables bounded inertia for in-range releases. Velocities use units per second.
- Keep `onStart`, `onUpdate`, `onFinalize` and `runOnJS(false)` intact. Attach a worklet to `onEnd` and use [scheduleOnRN](https://docs.swmansion.com/react-native-worklets/docs/threading/scheduleOnRN/) for a successful release notification. Read position in `useAnimatedStyle`. Keep the shared values and detector in the same mounted component.

## UI thread performance tests

Run `pnpm run example:native` at the repository root to open the [Expo example](https://github.com/ntnyq/one-touch/tree/main/examples/react-native). Check interactions in a development client, then measure a Release build on the same physical device with the debugger detached. Keep the refresh policy, power mode and thermal conditions similar. Selecting 60, 90 or 120 Hz sets the slow-frame budget only.

### Repeated measurements and references

1. Fill in Device label and Build label. Use a stable identifier for one physical device, such as `lab-ios-01`, and a commit ID for the build. Both labels are exported. Avoid personal information.
2. Select 1, 3, 5 or 10 four-second rounds. The default is 5. Warm-up adds one unrecorded round of the same scenario. Five measured rounds plus warm-up take about 24 seconds.
3. Choose a scenario. Rounds start automatically with fresh gesture and animation state. Repeat the same Race action each round and drag during every Interrupt round. Watch the round label and progress bar. Stop and discard or backgrounding the app drops the unfinished batch and preserves the last result.
4. Scroll down for the individual rounds, summary and rejection reasons. Choose Set reference to keep the current batch in memory. Repeat with matching settings. Replace reference updates it and Clear removes it. The Baseline button plays the standard animation. Every scenario can serve as its own reference.
5. Save both batches separately with Share JSON. Use the commands below across launches or builds. Use Release builds with similar thermal conditions, refresh policy and power mode.

### Summary and regression rules

`batch.samples` holds every measured round. `summary` includes the valid count, rejected rounds with reasons, per-metric medians and the worst gap across valid rounds (`worstGap`). Each round has equal weight. Check `worstGap` and individual samples for sporadic stalls.

A comparison needs a device label, at least three rounds and no rejected samples. Match platform, OS version, device label, development mode, scenario, target Hz, round count, warm-up and gesture outcome. Build labels may differ. Repeat incomplete windows, playback with fewer than two position changes, mixed race outcomes and missed interruptions. A fully covered stall with no UI callbacks counts as zero FPS.

| Metric                           | Default regression condition                                                |
| -------------------------------- | --------------------------------------------------------------------------- |
| `fps`                            | Decrease over 5%                                                            |
| `p95`                            | Increase over 15%                                                           |
| `max`                            | Median of per-round maximum gaps increases over 25%                         |
| `slowPercent`                    | Slow interval share increases over 2 percentage points                      |
| `blockedFps`, `changesPerSecond` | Callback rate or position changes per second during the stall fall over 10% |

Any strict breach signals regression. Equality passes. Tune the example limits using measured variability on the same device. Only Block JS uses the last two metrics. Slow interval share uses percentage points. Other metrics use relative changes. With a zero reference the reported percentage is `null` and the allowed absolute deterioration is zero.

### Command line

Run from the repository root with version 1 files from Share JSON. The command validates rounds and recomputes summaries. The optional third file overrides individual [limits](https://github.com/ntnyq/one-touch/blob/main/examples/react-native/limits.json) with finite nonnegative numbers.

```sh
pnpm --silent run bench:native reference.json
pnpm --silent run bench:native reference.json current.json > comparison.json
pnpm --silent run bench:native reference.json current.json examples/react-native/limits.json
```

Exit code 0 indicates a valid summary or a passing comparison, 1 indicates regression and 2 means inconclusive results or invalid input. CI can inspect the exit code and the baseline, current value, delta, limit and `bad` flag in `comparison.changes`.

### Device references and trends

Create a synthetic two-device example in a new directory. Open `.artifacts/trends.html` offline. The first check passes. The last command simulates an Android regression and exits with code 1.

```sh
pnpm --silent run bench:native:lab demo .artifacts/native-demo
pnpm --silent run bench:native:lab trend .artifacts/native-demo > .artifacts/trend.json
pnpm --silent run bench:native:lab chart .artifacts/native-demo > .artifacts/trends.html
pnpm --silent run bench:native:lab check .artifacts/native-demo .artifacts/native-demo/current
pnpm --silent run bench:native:lab check .artifacts/native-demo .artifacts/native-demo/slower
```

The app keeps separate in-memory references by device label, platform, OS version, development mode, scenario, target Hz, rounds, warm-up and gesture outcome. Each manual pin or replacement retains an observation for that profile. Supply a build label to see the most recent five FPS measurements and calibration details. Clear removes the current profile only. Export each trusted batch with Share JSON before restarting.

For cross-device runs, use a stable device label and a nonempty build label. This example assumes five reviewed reports per device from a single build, named 01.json through 05.json. Place one new report per profile in `bench/native/current/`. Keep candidates out of history until after review.

```sh
pnpm --silent run bench:native:lab record bench/native runs/ios/*.json
pnpm --silent run bench:native:lab record bench/native runs/android/*.json
pnpm --silent run bench:native:lab pin bench/native ios-pan runs/ios/05.json
pnpm --silent run bench:native:lab pin bench/native android-pan runs/android/05.json
pnpm --silent run bench:native:lab trend bench/native
pnpm --silent run bench:native:lab check bench/native bench/native/current > comparison.json
```

- `record` writes valid batches to `history/`. Reimporting identical data for one profile and timestamp counts once. Conflicting data fails validation.
- `pin` archives and selects a named reference in `baselines/`. Append `--replace` to change it while retaining its predecessor. Use lowercase letters, numbers, underscores and hyphens. Only one active name is allowed per profile. Remove the matching baseline JSON to retire it.
- `trend` reports chronological measurements, first-to-last changes, ranges, recent five-batch medians and thresholds per active profile. `chart` creates standalone HTML. Points are evenly spaced in time order. Orange marks the reference. Expand each table for timestamps and builds.

### Calibration and CI

Use up to 20 distinct batches from the same profile and reference build, measured at or before the reference, including the reference itself. Each batch contributes its per-metric round median. Fewer than five batches retain configured limits. Otherwise compute the median M and median absolute deviation MAD across batches. Estimate variation with `3 × 1.4826 × MAD`. Use percentage points directly for slow interval share. Divide by M and convert to percent for other metrics, keeping the original limit when M is zero. Clamp each result between the configured limit and twice that limit. Override defaults via `limits.json` at the archive root. Candidates never calibrate their own comparison.

The [Native performance workflow](https://github.com/ntnyq/one-touch/blob/main/.github/workflows/native-performance.yml) runs on relevant pushes and pull requests targeting main and by manual dispatch. Land reviewed history and references first, then submit candidates separately. Pull requests use references, history and limits from the base commit. Push and manual runs use the checked-out commit. Automatic runs without a candidate directory only validate history and synthetic examples. Manual runs require candidates. Collect reports on devices with the Expo example before CI.

Every pinned profile needs exactly one candidate. Missing, duplicate, extra, invalid or stale reports exit with code 2. Candidates must be newer than the latest historical point. Comparable runs with any regression exit with 1. All passing runs exit with 0. The workflow lists reference names and failing metrics in the job summary and uploads JSON and HTML. Archive candidates only after reviewing results and remove the processed candidate directory to avoid rechecking archived data.

### Scenarios

| Scenario  | Action                                                                                                          | Observation                                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Baseline  | Leave the screen untouched as the tile travels for three seconds                                                | The animation completes with no successful pan                                                                                        |
| Block JS  | Repeat the same playback. After one second the RN runtime spins for about 750 ms                                | Compare UI callbacks, position changes during the stall and the longest overall gap. JS buttons respond late during this test         |
| Race      | In separate runs, drag quickly by at least 12 points or hold for at least 450 ms within 10 points, then release | `Gesture.Race` should yield one successful end per run, Pan won or Hold won respectively. Repeat runs with zero or multiple successes |
| Interrupt | Drag the moving tile and release before three seconds. Repeat without touching it                               | The first run should cancel playback and finish one pan from the current position. The control should report no interruption          |

### Reading the report

- `total.fps` divides frame intervals by elapsed seconds. The first frame establishes the origin. UI `useFrameCallback` timestamps measure callback cadence. Use platform profiling tools to measure displayed frames separately.
- `p95` is the sorted interval at rank ⌈0.95 × count⌉. Both `p95` and `max` use milliseconds. `slow` counts intervals strictly longer than 1.5 target budgets, over 25 ms at 60 Hz.
- `blockedMs` uses the actual JS stall boundaries. UI callbacks share the device wall clock for this half-open window. `blockedFps` divides `blockedFrames` by the entire stall in seconds, including gaps at both edges. Zero means no callbacks in a fully covered window. A missing or partial window yields `null`.
- `blocked.moving` counts adjacent position changes inside the stall. `blocked.fps` spans the first through last callback inside it. Fewer than two callbacks yield `blocked: null`. Repeat if the stall never starts, reduced motion skips playback or the recording ends early.
- `events` includes successful pan and hold counts and the animation state. Samples stay on the UI runtime until a single transfer for aggregation at the end.

### Automated checks

```sh
pnpm exec vitest run examples/react-native packages/integrations/react-native-reanimated
pnpm run test:packages
```

Focused tests use synthetic timestamps and gesture events. The package test compiles the sampler and adapter with the Worklets plugin, then replays 241 samples on a Node worker while the host event loop is blocked. Use the device procedure above to evaluate native arbitration, frame cadence and animation scheduling.
