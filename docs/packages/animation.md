# @one-touch/animation

Schedule motion samples and control playback.

## Exports

- **Functions** [`createTimeline`](../api/animation.md#create-timeline), [`delay`](../api/animation.md#delay), [`sequence`](../api/animation.md#sequence), [`repeat`](../api/animation.md#repeat), [`parallel`](../api/animation.md#parallel), [`createAnimationController`](../api/playback.md#create-animation-controller), [`animate`](../api/playback.md#animate)
- **Types** [`Timeline`](../api/animation.md#timeline), [`FrameScheduler`](../api/playback.md#frame-scheduler), [`AnimationOptions`](../api/playback.md#animation-options), [`PlaybackOptions`](../api/playback.md#playback-options), [`AnimationSample`](../api/playback.md#animation-sample)

## Usage

The same API is available from `one-touch/animation`.

Use `animate(sample, options)` to play a motion immediately. Install `@one-touch/physics` for the spring and tween. Call `dispose` when detaching the view.

```ts
import {
  animate,
  createAnimationController,
  createTimeline,
  delay,
  parallel,
  repeat,
  sequence,
} from '@one-touch/animation'
import { createSpring, createTween } from '@one-touch/physics'

const slide = animate(createSpring(0, 100), {
  onUpdate: ({ value }) => console.log(value),
})
slide.pause()
slide.resume()

const fade = createTimeline(createTween(0, 1, { duration: 200 }), ({ value }) =>
  console.log(value),
)
const group = sequence(delay(100), parallel(fade, delay(300)))
const player = createAnimationController(repeat(group, 2))
player.play()

function dispose() {
  slide.cancel()
  player.cancel()
}
```

## Playback and timing

A sampler takes elapsed milliseconds and returns an `AnimationSample` with `isDone`. `PlaybackOptions<T>.onUpdate` receives the full sample, including the final one. `createTimeline(sample, onUpdate)` binds the renderer without scheduling a frame.

| Operation               | Behavior                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------- |
| `delay(ms)`             | Wait for a finite nonnegative duration. Extra frame time passes to the next step.                 |
| `sequence(...children)` | Play in order. The next motion starts on the frame that finishes its predecessor.                 |
| `parallel(...children)` | Share one clock. Finished children stop updating. The group waits for the last child.             |
| `repeat(child, count)`  | Run a nonnegative safe integer number of passes. Zero passes and empty groups finish immediately. |

A `Timeline` is a factory. Calling it returns a step function that accepts elapsed milliseconds and an optional activity check. The step returns `undefined` while running or the completion time in milliseconds. A sampled motion finishes at the first frame reporting `isDone`. Each controller gets fresh timing state. Use a fresh sampler for motions that retain their own state.

`createAnimationController(timeline, options?)` starts in `idle`. Call `play()` once. `getStatus()` reports `running`, `paused`, `completed` or `cancelled` after playback starts. Use `pause()` and `resume()` to exclude paused time. The first frame after starting or resuming advances by zero. Completion and cancellation are terminal. Create another controller to replay.

Both entry points accept `AnimationOptions`. Natural completion calls `onComplete` once. Explicit `cancel()` releases the pending frame and calls `onCancel` once. Scheduling or sampling failures stop playback and propagate the error.

## Frame source

Browsers use `requestAnimationFrame` and `cancelAnimationFrame`. In mini programs or tests, pass a `scheduler` implementing `FrameScheduler`. Its `request(callback)` queues one asynchronous callback with a finite nondecreasing timestamp in milliseconds and returns a numeric handle. Its `cancel(handle)` removes that request. Bind host methods to their receiver.
