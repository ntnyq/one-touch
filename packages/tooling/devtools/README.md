<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/devtools</h1>

<p align="center">Record, replay and inspect gesture sessions.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/devtools"><img src="https://img.shields.io/npm/v/@one-touch/devtools.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/devtools"><img src="https://img.shields.io/npm/dy/@one-touch/devtools.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/devtools">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/devtools one-touch
```

## Usage

```ts
import { createRecorder, replay } from '@one-touch/devtools'
import { createGesture } from 'one-touch'

const recorder = createRecorder()
const gesture = createGesture({ onInput: recorder.onInput })
const point = { id: 1, x: 20, y: 40 }

recorder.start()
gesture.feed({
  type: 'start',
  timeStamp: 0,
  points: [point],
  changedPoints: [point],
})
gesture.feed({ type: 'end', timeStamp: 80, points: [], changedPoints: [point] })
const recording = recorder.stop()
gesture.destroy()

await replay(recording, clock =>
  createGesture({ clock, onTap: frame => console.log(frame.center) }),
)
```

Pass the replay clock to the new gesture manager so timers follow the recording. Use `inspectRecording` to examine frames and `createDebugger` to trace recognition decisions.

## Live diagnostics

Connect both callbacks from `createLiveDebugger(notify?)` to one manager. Read `getState()` after each frame and timer dispatch. `sample` reports contacts, center, direction and instantaneous center speed in input units per millisecond. Contact changes reset speed. `decisions` keeps each recognizer’s latest event or failure reason with a zero-based `frameIndex`. New sessions, reset and destruction clear results. Use `createDebugger` for full history. The debugger respects existing subscriptions. Subscribe to long press, single tap or double tap to observe their timers.

```ts
import { createGesture } from 'one-touch'
import { createLiveDebugger } from 'one-touch/devtools'

const live = createLiveDebugger(() => console.log(live.getState()))
export const gesture = createGesture({
  trace: live.trace,
  onInput: live.onInput,
})
```

## Capture and recognition timing

Import `createGestureProfiler({ now, sharedTimeOrigin, maxFrames })` from `one-touch/devtools` or `@one-touch/devtools`. Wire `trace` and `onInput` to the same manager. `start()` clears the capture and waits for the next session. `stop()` returns a recording accepted by `replay`, with relative timestamps and contacts stripped of native events. The default limit is 4096 frames. Overflow sets `metrics.truncated` and may omit the last release.

Supply milliseconds from `now()`. `metrics.recognitionMs` measures dispatch start through entry to `onInput`, including synchronous callbacks. `dispatches` and `events` count delivered events after arbitration in total and by name, including timer events. Set `sharedTimeOrigin: true` only when input timestamps share the clock origin to measure `inputLatencyMs` up to recognition start. Latency excludes cancel frames without native events. Both summaries report `count, mean, p95, max`, skipping negative and nonfinite intervals and returning null timings for empty samples.

## Plugin lifecycle tracing

Pass both `trace` and `lifecycleNow: () => performance.now()` to time plugins. The manager skips timing if either option is absent. Filter on `entry.kind === 'lifecycle'` to read the registration name `plugin`, operation `phase`, completion status `outcome`, logical `timeStamp` and elapsed `durationMs`.

Import `createDebugger` from `one-touch/devtools` or `@one-touch/devtools`. Pass `inspector.trace` to the manager and call `inspector.getPluginStats(manager.getPlugins())` to group calls by registration and phase in inventory order. Each row reports `count` and four durations in milliseconds, `totalMs`, `meanMs`, `p95Ms` and `maxMs`.

```ts
import { createGesture } from 'one-touch'
import { createDebugger } from 'one-touch/devtools'

const inspector = createDebugger()
const manager = createGesture({
  trace: inspector.trace,
  lifecycleNow: () => performance.now(),
})
const plugins = manager.getPlugins()
const point = { id: 0, x: 1, y: 2 }
manager.feed({
  type: 'start',
  timeStamp: 0,
  points: [point],
  changedPoints: [point],
})
manager.cancel()
manager.destroy()

const calls = inspector
  .getState()
  .timeline.filter(entry => entry.kind === 'lifecycle')
console.table(inspector.getPluginStats(plugins))
inspector.clear()
```

The logical `timeStamp` follows the input frame or timer deadline in milliseconds and starts at zero on installation. Supply a monotonic millisecond clock for `lifecycleNow`. Timer durations exclude the wait before the callback. Clock errors, non-finite durations and backward readings discard the sample.

| Phase                                               | Measured work                                                                                 |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `setup`                                             | Plugin setup and returned hook validation, excluding option resolution                        |
| `onStart`, `onMove`, `onEnd`, `onCancel`, `onFrame` | Each input hook that actually runs                                                            |
| `subscription`, `timer`                             | Dependency listener delivery and timer callback execution                                     |
| `reset`, `destroy`                                  | One cleanup per plugin, including registered callbacks and disposal after failed installation |

Records arrive in completion order. Durations include synchronous nested calls. If a provider spends 2 ms in its own `onStart` work and 3 ms delivering a dependency subscription, the 3 ms `subscription` record precedes the 5 ms `onStart` record. Adding them would count the listener twice.

Normal returns produce `success` and synchronous exceptions produce `error`. Records exclude native events, application payloads and thrown objects. Exceptions from the lifecycle record sink leave the original result or exception intact. The live debugger keeps `debug` values and recognition decisions separate.

An inventory selects and orders plugins. Omit it to include all observed registrations in first completion order, including failed installations. Statistics include zero durations and failed calls. P95 uses the sample at rank `ceil(count × 0.95)` in ascending order. The debugger retains the full history until you call `clear()`, which resets both history and statistics.

## Plugin diagnostics

`createDebugger().getState().timeline` includes all diagnostics. `createLiveDebugger().getState().debug` keeps the latest measurement per plugin with a zero-based `frameIndex`. A new session, reset or destruction clears the live measurements. `decisions` still contains only events and failures. Profiler dispatch counts include only gesture events.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
