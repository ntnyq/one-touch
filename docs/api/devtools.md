---
outline: 2
pageClass: api-detail
---

# Recording & replay {#overview}

## createRecorder() {#create-recorder}

Collect accepted input frames across sessions until stopped.

- **Import** `one-touch/devtools`, `@one-touch/devtools`

- **Type**

  ```ts
  function createRecorder(): {
    start(): void
    onInput: (frame: GestureFrame) => void
    stop(): Recording
  }
  ```

- **Returns**

  Independent capture controls and an onInput callback.

- **Example**

  ```ts
  import { createGesture } from 'one-touch'
  import { createRecorder } from 'one-touch/devtools'
  const recorder = createRecorder()
  const gesture = createGesture({ onInput: recorder.onInput })
  recorder.start()
  gesture.feed({
    type: 'start',
    timeStamp: 12,
    points: [{ id: 1, x: 0, y: 0 }],
    changedPoints: [],
  })
  recorder.stop().frames[0]?.timeStamp // 0
  ```

- **See also**

  [GestureFrame](./core.md#gesture-frame) · [Recording](./devtools.md#recording) · [Package guide](../packages/devtools.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/recorder.ts)

## replay() {#replay}

Feed a fresh manager using a shared logical clock and destroy it after playback.

- **Import** `one-touch/devtools`, `@one-touch/devtools`

- **Type**

  ```ts
  function replay(
    recording: Recording | string,
    create: (clock: GestureClock) => GestureInstance,
    { speed }?: ReplayOptions,
  ): Promise<void>
  ```

- **Parameters**

  - `recording` — Versioned capture or its JSON string, with monotonic millisecond offsets.
  - `create` — Factory forwarding the clock to the manager.
  - `options` — Optional wall-clock pacing.

- **Returns**

  Completion after pending confirmations for finished sessions.

- **Example**

  ```ts
  import { createGesture } from 'one-touch'
  import { replay } from 'one-touch/devtools'
  await replay({ version: 1, frames: [] }, clock =>
    createGesture({ clock, onTap: console.log }),
  )
  ```

- **See also**

  [Recording](./devtools.md#recording) · [GestureClock](./manager.md#gesture-clock) · [ReplayOptions](./devtools.md#replay-options) · [Package guide](../packages/devtools.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/replay.ts)

## inspectRecording() {#inspect-recording}

Index dispatches by input frame so seeking does not rerun recognizers. Timers due before input precede its trace. A completed recording includes deferred events on the final step, excluding teardown.

- **Import** `one-touch/devtools`, `@one-touch/devtools`

- **Type**

  ```ts
  function inspectRecording(
    recording: Recording | string,
    create: (options: {
      clock: GestureClock
      trace: (entry: GestureTrace) => void
    }) => GestureInstance,
  ): {
    frame: Omit<GestureInput<unknown>, 'rawEvent'>
    entries: GestureTrace[]
  }[]
  ```

- **Parameters**

  - `recording` — Recorded input or serialized JSON.
  - `create` — Fresh instance using the supplied clock and trace callback.

- **Returns**

  Validated frames paired with their ordered trace entries.

- **Example**

  ```ts
  import { createGesture } from 'one-touch'
  import { inspectRecording } from 'one-touch/devtools'
  const steps = inspectRecording({ version: 1, frames: [] }, options =>
    createGesture(options),
  )
  steps.length // 0
  ```

- **See also**

  [Recording](./devtools.md#recording) · [GestureClock](./manager.md#gesture-clock) · [GestureTrace](./manager.md#gesture-trace) · [GestureInput](./core.md#gesture-input) · [Package guide](../packages/devtools.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/inspect.ts)

## Recording {#recording}

Serializable input snapshots in dispatch order.

- **Import** `one-touch/devtools`, `@one-touch/devtools`

- **Type**

  ```ts
  interface Recording {
    readonly version: typeof RECORDING_VERSION
    readonly frames: readonly Omit<GestureInput, 'rawEvent'>[]
  }
  ```

- **Members**

  - `version` Format revision, independent of package versions.
  - `frames` Relative timestamps preserve gaps between sessions.

- **Example**

  ```ts
  import type { Recording } from 'one-touch/devtools'

  const frameCount = (recording: Recording) => recording.frames.length
  ```

- **See also**

  [GestureInput](./core.md#gesture-input) · [Package guide](../packages/devtools.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/types.ts)

## ReplayOptions {#replay-options}

Playback pacing controls.

- **Import** `one-touch/devtools`, `@one-touch/devtools`

- **Type**

  ```ts
  interface ReplayOptions {
    speed?: number
  }
  ```

- **Members**

  - `speed` Positive wall-clock multiplier. Omit to execute immediately.

- **Example**

  ```ts
  import type { ReplayOptions } from 'one-touch/devtools'

  const playback: ReplayOptions = { speed: 0.5 }
  ```

- **See also**

  [Package guide](../packages/devtools.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/types.ts)
