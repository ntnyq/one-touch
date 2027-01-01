<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/animation</h1>

<p align="center">Schedule motion samples and control playback.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/animation"><img src="https://img.shields.io/npm/v/@one-touch/animation.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/animation"><img src="https://img.shields.io/npm/dy/@one-touch/animation.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/animation">API Reference</a>
</p>

## Installation

```sh
pnpm add @one-touch/animation
```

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

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
