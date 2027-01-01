# Recording, playback and debugging

Import `createRecorder`, `inspectRecording`, `replay`, `createDebugger`, `createGestureProfiler`, `createLiveDebugger` and the types `Recording` and `ReplayOptions` from `one-touch/devtools` or `@one-touch/devtools`.

## Exports

- **Functions** [`createDebugger`](../api/debugging.md#create-debugger), [`createGestureProfiler`](../api/debugging.md#create-gesture-profiler), [`createLiveDebugger`](../api/debugging.md#create-live-debugger), [`createRecorder`](../api/devtools.md#create-recorder), [`inspectRecording`](../api/devtools.md#inspect-recording), [`replay`](../api/devtools.md#replay)
- **Types** [`Recording`](../api/devtools.md#recording), [`ReplayOptions`](../api/devtools.md#replay-options)

## Capture a device gesture

Bind `handlers` to the component’s four touch events. Hold one finger still for 600 ms, lift, then call `exportRecording()` and save the returned string as `hold.json`. In the browser, pass the same gesture to `bindGesture` and detach it on teardown.

```ts
import { createGesture } from 'one-touch'
import { createRecorder } from 'one-touch/devtools'
import { createTouchHandlers } from 'one-touch/miniprogram'

const recorder = createRecorder()
const gesture = createGesture({ onInput: recorder.onInput })
const handlers = createTouchHandlers(gesture)
recorder.start()

function exportRecording() {
  const json = JSON.stringify(recorder.stop())
  gesture.destroy()
  return json
}
```

Each `start()` clears the previous capture and waits for the next session start. Version 1 stores `type`, `timeStamp`, `points` and `changedPoints`. Time starts at zero in milliseconds and includes gaps between sessions. Contact snapshots keep `id`, `x`, `y` and optional `pressure`, including zero. Native events, extra fields and derived geometry are omitted. Review coordinates before sharing.

## Reproduce a hold in Vitest

Place [the sample capture](/hold.json) beside the test or replace it with your own capture. Keep the original thresholds, subscriptions, plugins and rules. The manager emits at 500 ms even though the release occurs at 600 ms.

```ts
import { readFileSync } from 'node:fs'
import { createGesture } from 'one-touch'
import { createDebugger, replay } from 'one-touch/devtools'
import { expect, it } from 'vitest'

it('recognizes a 600 ms hold', async () => {
  const json = readFileSync(new URL('./hold.json', import.meta.url), 'utf8')
  const inspector = createDebugger()
  const events: string[] = []
  await replay(json, clock =>
    createGesture({
      clock,
      trace: inspector.trace,
      onLongPress: () => events.push('longPress'),
      onTap: () => events.push('tap'),
    }),
  )
  expect(events).toStrictEqual(['longPress'])
  expect(inspector.getState().timeline).toContainEqual({
    kind: 'event',
    plugin: 'longPress',
    event: 'longPress',
    timeStamp: 500,
  })
})
```

## Timing and cleanup

`replay(recording, create, options)` accepts a capture or JSON string. Return a fresh manager from `create` and pass it the supplied `clock`. Playback destroys that instance on completion or error. Use plugin `schedule` for delayed work.

| Options          | Wall time for 600 ms of input |
| ---------------- | ----------------------------- |
| Omitted          | No timer wait                 |
| `{ speed: 0.5 }` | 1200 ms                       |
| `{ speed: 2 }`   | 300 ms                        |

Speed must be finite and positive. Only waiting changes. Due timers run before an input at the same timestamp, in registration order. After a complete release, playback runs trailing confirmations such as `singleTap`. Stopping mid-contact ends playback at the last sample. A recording contains input only. End the capture before a silent reset or configuration change.

## Inspect a decision

Pass `trace: inspector.trace` to a manager or framework binding. `getState()` returns `contacts`, `isDestroyed`, a chronological `timeline` and `failures`. Input records precede recognition. Event records follow arbitration and include emitted events even without a listener. Tracing adds no subscriptions. For example, register `onLongPress` to enable its timer outside competition.

A failure identifies the plugin, logical timestamp and reason. Inspect these entries to distinguish a movement threshold from a lost race. Plugins can supply a reason with `fail('Outside edge')`. Call `clear()` to release history while retaining live state.

## Replaying mapped input

`createRecorder` captures coordinates after `mapPoint`. Replay with the default identity mapping to avoid applying the inverse matrix twice. Store device, runtime, viewport and pixel ratio alongside the JSON when comparing devices.

## Integration and upgrades

When upgrading, replay a saved version 1 recording with the same plugins and compare event names and logical timestamps. Record the package version separately from the recording format version.

[Release checks and compatibility](../develop/release.md)

## Frame inspection

Pass a recording or JSON and a factory to `inspectRecording(recording, options => createGesture(options))`. Each step contains frame and entries in dispatch order. Timers due before an input appear on its step. The last step includes pending timers only for a finished session. Enable callbacks for deferred recognizers when comparing results. Load exported JSON from another version in Playground to compare the same recording.

## Pen data

Read `TouchPoint.pressure` and optional `TouchPoint.pen` in `onInput`. Pen `tiltX`, `tiltY` and `twist` use degrees. Barrel pressure (`tangentialPressure`) ranges from −1 to 1. The DOM adapter fills missing pen axes with zero. Mapping, recording and replay preserve these fields.

## Playground

In the Playground inspector, vary `pinch.threshold` (scale change), `rotate.threshold` (degrees), `swipe.velocity` (px/ms), pan threshold and hold delay. Jump to the first difference in timing, event names or parameters. Both columns highlight changed fields including the matrix, average, instantaneous and release velocities. JSON exports retain per-frame parameters. Legacy files compare names and times only. Generated Vitest tests assert the current payloads, order and times.

In Playground, expand **Recognizers, composition and custom plugin**. Enable `travel`, choose an axis and distance, then compare `race` against `exclusive`, `sequence` or `simultaneous` for two distinct plugins in priority order. Travel fires once at the first qualifying single-finger move. Enable or disable each plugin independently. JSON stores the policy and settings. The generated Vitest file embeds the plugin and asserts payloads, order and times. To adapt the plugin locally edit `examples/vanilla/inspectPreset.ts` and rebuild. Imported JSON selects registered code only. Replay preserves `isHandoff`.

The Playground accepts up to 50,000 frames and 50,000 total active and changed contact samples. Historical exports without payloads compare event names and timestamps. Run a saved test in a Vitest project with `pnpm exec vitest run gesture.test.ts`. Generated tests compare event order, timestamps and identifiers exactly and allow floating-point rounding in motion values.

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

Import `createGestureProfiler({ now, sharedTimeOrigin, maxFrames })` from `one-touch/devtools` or `@one-touch/devtools`. Wire `trace` and `onInput` to the same manager. For [interaction presets](presets.md), pass both callbacks in the second argument to the factory. `start()` clears the capture and waits for the next session. `stop()` returns a recording accepted by `replay`, with relative timestamps and contacts stripped of native events. The default limit is 4096 frames. Overflow sets `metrics.truncated` and may omit the last release.

Supply milliseconds from `now()`. `metrics.recognitionMs` measures dispatch start through entry to `onInput`, including synchronous callbacks. `dispatches` and `events` count delivered events after arbitration in total and by name, including timer events. Set `sharedTimeOrigin: true` only when input timestamps share the clock origin to measure `inputLatencyMs` up to recognition start. Latency excludes cancel frames without native events. Both summaries report `count, mean, p95, max`, skipping negative and nonfinite intervals and returning null timings for empty samples.

Run `pnpm run example:h5 --host` and choose Start recording in the phone browser, then stop and download JSON. For WeChat run `pnpm run example:wechat`, open the device page, select 录制轨迹, stop and copy the trace JSON. WeChat uses millisecond wall time and leaves latency empty because the input time origin is unconfirmed. Three-round JSONL collection stays separate. Review contacts and device metadata before sharing.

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
