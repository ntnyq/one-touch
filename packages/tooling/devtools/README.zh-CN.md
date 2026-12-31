<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/devtools</h1>

<p align="center">录制、回放和检查手势会话。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/devtools"><img src="https://img.shields.io/npm/v/@one-touch/devtools.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/devtools"><img src="https://img.shields.io/npm/dy/@one-touch/devtools.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/devtools">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/devtools one-touch
```

## 用法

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

将回放时钟传给新建的手势管理器，使计时器按录制时间运行。使用 `inspectRecording` 查看输入帧，使用 `createDebugger` 跟踪识别过程。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
