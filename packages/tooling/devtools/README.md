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

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
