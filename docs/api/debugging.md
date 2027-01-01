---
outline: 2
pageClass: api-detail
---

# Debugging & profiling {#overview}

## createDebugger() {#create-debugger}

Inspect manager dispatch without retaining native events or gesture payloads.

- **Import** `one-touch/devtools`, `@one-touch/devtools`

- **Type**

  ```ts
  function createDebugger(): {
    trace: (entry: GestureTrace) => void
    getState(): {
      contacts: number
      isDestroyed: boolean
      timeline: GestureTrace[]
      failures: ({
        readonly timeStamp: number
      } & {
        readonly kind: typeof TRACE.failure
        readonly plugin: string
        readonly reason: string
      })[]
    }
    getPluginStats(inventory?: readonly { readonly name: string }[]): {
      plugin: string
      phase: Extract<GestureTrace, { kind: 'lifecycle' }>['phase']
      count: number
      totalMs: number
      meanMs: number
      p95Ms: number
      maxMs: number
    }[]
    clear(): void
  }
  ```

- **Returns**

  A trace callback, snapshot reader and history reset.

- **Plugin statistics**

  With [lifecycle timing](./manager.md#manager-options) enabled, `getPluginStats()` groups calls since the last clear by plugin and phase, including calls that threw. Each row reports a count and the total, mean, 95th percentile and maximum duration in milliseconds. Pass `manager.getPlugins()` to follow registration order.

- **Example**

  ```ts
  import { createGesture } from 'one-touch'
  import { createDebugger } from 'one-touch/devtools'
  const inspector = createDebugger()
  createGesture({ trace: inspector.trace }).destroy()
  inspector.getState().isDestroyed // true
  ```

- **See also**

  [GestureTrace](./manager.md#gesture-trace) · [TRACE](./manager.md#trace) · [Package guide](../packages/devtools.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/debugger.ts)

## createLiveDebugger() {#create-live-debugger}

Keep one session of live motion and the latest decision per recognizer. Wire both callbacks to the same manager. Timer dispatches also trigger updates.

- **Import** `one-touch/devtools`, `@one-touch/devtools`

- **Type**

  ```ts
  function createLiveDebugger(notify?: () => void): {
    trace(entry: GestureTrace): void
    onInput(frame: GestureFrame): void
    getState(): {
      frameIndex: number
      sample:
        | {
            speed: number
            direction: 'down' | 'left' | 'none' | 'right' | 'up'
            type: InputType
            points: readonly TouchPoint[]
            center: Point
            timeStamp: number
            duration: number
          }
        | undefined
      debug: {
        timeStamp: number
        kind: typeof TRACE.debug
        plugin: string
        label: string
        value: PluginDebugValue
        frameIndex: number
      }[]
      decisions: (
        | {
            timeStamp: number
            kind: typeof TRACE.event
            plugin: string
            event: string
            frameIndex: number
          }
        | {
            timeStamp: number
            kind: typeof TRACE.failure
            plugin: string
            reason: string
            frameIndex: number
          }
      )[]
    }
  }
  ```

- **Parameters**

  - `notify` — Invalidate a view after each change.

- **Returns**

  Manager callbacks and a detached snapshot reader.

- **Example**

  ```ts
  import { createGesture } from 'one-touch'
  import { createLiveDebugger } from 'one-touch/devtools'
  const live = createLiveDebugger()
  const gesture = createGesture({ trace: live.trace, onInput: live.onInput })
  console.log(live.getState().decisions)
  gesture.destroy()
  ```

- **See also**

  [GestureTrace](./manager.md#gesture-trace) · [GestureFrame](./core.md#gesture-frame) · [InputType](./core.md#input-type-union) · [TouchPoint](./core.md#touch-point) · [Package guide](../packages/devtools.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/live.ts)

## createGestureProfiler() {#create-gesture-profiler}

Capture replayable inputs and measure synchronous recognition including subscribers.

- **Import** `one-touch/devtools`, `@one-touch/devtools`

- **Type**

  ```ts
  function createGestureProfiler(options: {
    now: () => number
    sharedTimeOrigin?: boolean
    maxFrames?: number
  }): {
    start(): void
    trace(entry: GestureTrace): void
    onInput(frame: GestureFrame): void
    stop(): {
      version: typeof RECORDING_VERSION
      frames: readonly Omit<GestureInput, 'rawEvent'>[]
      metrics: {
        truncated: boolean
        dispatches: number
        events: {
          [k: string]: number
        }
        recognitionMs: {
          count: number
          mean: number | null
          p95: number | null
          max: number | null
        }
        inputLatencyMs: {
          count: number
          mean: number | null
          p95: number | null
          max: number | null
        }
      }
    }
  }
  ```

- **Parameters**

  - `options` — Millisecond clock, explicit shared input time origin and frame limit.

- **Returns**

  Manager hooks and controls for one bounded capture at a time.

- **Example**

  ```ts
  import { createGesture } from 'one-touch'
  import { createGestureProfiler } from 'one-touch/devtools'
  const profile = createGestureProfiler({ now: Date.now })
  const gesture = createGesture({
    trace: profile.trace,
    onInput: profile.onInput,
  })
  profile.start()
  console.log(profile.stop().metrics)
  gesture.destroy()
  ```

- **See also**

  [GestureTrace](./manager.md#gesture-trace) · [GestureFrame](./core.md#gesture-frame) · [GestureInput](./core.md#gesture-input) · [Package guide](../packages/devtools.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/tooling/devtools/src/profile.ts)
