# @one-touch/devtools

English · [简体中文](README.zh-CN.md) · [Recording, playback and debugging](https://one-touch.ntnyq.dev/packages/devtools)

```sh
pnpm add @one-touch/devtools one-touch
```

Import `createRecorder`, `inspectRecording`, `replay`, `createDebugger` and the types `Recording` and `ReplayOptions` from `one-touch/devtools` or `@one-touch/devtools`.

## Exports

- **Functions** `createDebugger`, `createRecorder`, `inspectRecording`, `replay`
- **Types** `Recording`, `ReplayOptions`

## Capture a device gesture

Bind `handlers` to the component’s four touch events. Hold one finger still for 600 ms, lift, then call `exportRecording()` and save the returned string as `hold.json`. In the browser, pass the same gesture to `bindGesture` and detach it on teardown.

```ts
import { createRecorder } from '@one-touch/devtools'
import { createGesture } from 'one-touch'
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

Place [the sample capture](https://one-touch.ntnyq.dev/hold.json) beside the test or replace it with your own capture. Keep the original thresholds, subscriptions, plugins and rules. The manager emits the long press at 500 ms even though the release occurs at 600 ms.

```ts
import { readFileSync } from 'node:fs'
import { createDebugger, replay } from '@one-touch/devtools'
import { createGesture } from 'one-touch'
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

[Release checks and compatibility](https://one-touch.ntnyq.dev/develop/release)

## Frame inspection

Pass a recording or JSON and a factory to `inspectRecording(recording, options => createGesture(options))`. Each step contains frame and entries in dispatch order. Timers due before an input appear on its step. The last step includes pending timers only for a finished session. Enable callbacks for deferred recognizers when comparing results. Load exported JSON from another version in Playground to compare the same recording.

## Pen data

Read `TouchPoint.pressure` and optional `TouchPoint.pen` in `onInput`. Pen `tiltX`, `tiltY` and `twist` use degrees. Barrel pressure (`tangentialPressure`) ranges from −1 to 1. The DOM adapter fills missing pen axes with zero. Mapping, recording and replay preserve these fields.

## Playground

In the Playground inspector, vary `pinch.threshold` (scale change), `rotate.threshold` (degrees), `swipe.velocity` (px/ms), pan threshold and hold delay. Jump to the first difference in timing, event names or parameters. Both columns highlight changed fields including the matrix, average, instantaneous and release velocities. JSON exports retain per-frame parameters. Legacy files compare names and times only. Generated Vitest tests assert the current payloads, order and times.

In Playground, expand **Recognizers, composition and custom plugin**. Enable `travel`, choose an axis and distance, then compare `race` against `exclusive`, `sequence` or `simultaneous` for two distinct plugins in priority order. Travel fires once at the first qualifying single-finger move. Enable or disable each plugin independently. JSON stores the policy and settings. The generated Vitest file embeds the plugin and asserts payloads, order and times. To adapt the plugin locally edit `examples/vanilla/inspectPreset.ts` and rebuild. Imported JSON selects registered code only. Replay preserves `isHandoff`.

The Playground accepts up to 50,000 frames and 50,000 total active and changed contact samples. Historical exports without payloads compare event names and timestamps. Run a saved test in a Vitest project with `pnpm exec vitest run gesture.test.ts`. Generated tests compare event order, timestamps and identifiers exactly and allow floating-point rounding in motion values.
