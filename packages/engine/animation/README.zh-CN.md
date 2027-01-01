<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/animation</h1>

<p align="center">调度运动采样，控制动画播放。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/animation"><img src="https://img.shields.io/npm/v/@one-touch/animation.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/animation"><img src="https://img.shields.io/npm/dy/@one-touch/animation.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/animation">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/animation
```

## 用法

也可从 `one-touch/animation` 导入以下 API。

调用 `animate(sample, options)` 立即播放运动。示例还需安装 `@one-touch/physics`，用于创建弹簧和补间运动。卸载视图时调用 `dispose`。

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

## 播放与计时

采样函数接收已过毫秒数，返回含 `isDone` 的 `AnimationSample`。`PlaybackOptions<T>.onUpdate` 接收完整采样结果，包括最后一帧。`createTimeline(sample, onUpdate)` 将采样函数与渲染回调绑定，等待控制器启动。

| 操作                    | 行为                                                         |
| ----------------------- | ------------------------------------------------------------ |
| `delay(ms)`             | 等待指定毫秒数，时长须为有限非负数。超出的帧时间计入下一步。 |
| `sequence(...children)` | 按顺序播放。前一项结束的同一帧开始下一项。                   |
| `parallel(...children)` | 共用一个时钟。已结束的子项停止更新，最后一项结束时整组完成。 |
| `repeat(child, count)`  | 总播放次数须为非负安全整数。零次和空组合立即完成。           |

调用 `Timeline` 工厂可创建步进函数。步进函数接收已过毫秒数和可选的活动状态检查函数，运行中返回 `undefined`，完成时返回结束时间（毫秒）。采样运动在首次返回 `isDone` 的帧结束。每个控制器有独立的计时状态。若采样函数内部保存状态，重播时需重新创建采样函数。

`createAnimationController(timeline, options?)` 的初始状态为 `idle`，调用 `play()` 开始播放。播放后可用 `getStatus()` 读取 `running`、`paused`、`completed` 或 `cancelled`。调用 `pause()` 和 `resume()` 暂停和恢复，暂停时间不计入进度。启动或恢复后的第一帧时间增量为零。完成或取消后如需重播，请创建新控制器。

两个播放入口均接受 `AnimationOptions`。自然完成时调用一次 `onComplete`。显式调用 `cancel()` 会撤销待执行帧并调用一次 `onCancel`。调度或采样异常会停止播放并向调用方抛出原错误。

## 帧调度器

浏览器默认使用 `requestAnimationFrame` 和 `cancelAnimationFrame`。小程序和测试环境可通过 `scheduler` 传入实现 `FrameScheduler` 的对象。`request(callback)` 异步安排一次回调，传入有限且单调不减的毫秒时间戳，并返回数字句柄。`cancel(handle)` 撤销对应请求。传入宿主方法时需绑定其所属对象。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
