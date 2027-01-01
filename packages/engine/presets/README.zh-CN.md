<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/presets</h1>

<p align="center">图片预览、轮播、画布、抽屉、排序、分栏、看板与图片裁剪。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/presets"><img src="https://img.shields.io/npm/v/@one-touch/presets.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/presets"><img src="https://img.shields.io/npm/dy/@one-touch/presets.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/presets">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/presets @one-touch/plugin
```

## 用法

```ts
import { createCarouselPreset } from '@one-touch/presets'

const slides = createCarouselPreset({
  count: 3,
  width: 320,
  render: console.log,
})
slides.destroy()
```

从 `@one-touch/presets` 导入。每个工厂返回独立的管理器，第二个参数可传 `{ clock, mapPoint, trace, lifecycleNow, onInput, plugins, options }`。宿主负责初始渲染、滚动策略和坐标转换。中断时调用 `cancel()` 回滚预览，卸载时先解绑再调用 `destroy()`。

- `createImagePreviewPreset({ bounds, maxScale, render })` 支持单指平移、双指缩放和抬指接续。`bounds()` 返回与输入同坐标系的 `left, top, width, height`。按图像中心渲染 `{ x, y, scale }`，倍率范围从 1 到 `maxScale`。
- `createCanvasPreset(render)` 使用画布局部坐标，跨会话累积平移、缩放、旋转。将六个系数传给 `context.setTransform(...matrix)`。
- `createCarouselPreset({ count, width, index, render })` 横向切换相邻页，初始页默认 0。`createDrawerPreset({ height, open, render })` 上拉打开底部抽屉，默认关闭。`render(position, settled)` 接收小数页码或 0 至 1 的展开比例。位移达到行程的三分之一或同向松手速度达到 0.5 px/ms 时切换，取消时恢复原位置。
- `createDragSortPreset({ count, rowHeight, getScrollTop, hold, preview, commit })` 使用等高列表的局部坐标。`hold` 可选，沿用 `longPressPan` 参数。长按后 `preview({ from, to, offset })` 显示目标行和纵向位移，结束或取消时传入 `null`。仅在松手且索引变化时调用 `commit(from, to)`。 列表可滚动时，使用相对可视区域的触点坐标，并通过 `getScrollTop` 返回当前垂直滚动偏移。滚动后调用 `refresh()`，即使手指静止也能更新目标行。
- `createSplitPanePreset({ size, axis, ratio, min, max, snapPoints, snapDistance, render })` 按首栏比例分配空间。`size` 为扣除分隔条后的可用长度，也可传入函数，在每次拖动开始时测量。默认沿 `x` 轴移动，可指定 `'y'`。初始比例默认 0.5，范围默认 0 到 1。可选吸附点使用相同比例单位，默认吸附距离为 0.03。`render(ratio, settled)` 在拖动中报告预览，松手时保存比例，取消时恢复上次比例。
- `createBoardPreset({ columns, preview, commit })` 支持列内排序、跨列移动和空列插入。每个 `BoardColumn<T>` 提供唯一的 `id`、`getRect()` 和按视觉顺序返回 `{ item, rect }[]` 的 `getCards()`。用 `accept`、`priority`、`overlap` 控制目标命中。拖动时保留源卡片占位，按 `BoardMove<T>` 的 `rect` 绘制浮层，`to` 为 `null` 表示没有可用目标。滚动后调用 `refresh()`。结束时先调用 `preview(null)`，仅在位置变化且目标有效时调用 `commit(item, from, to)`。`BoardPosition` 包含列标识 `column` 和从零开始的 `index`，目标索引按移除源卡片后的顺序计算。
- `createImageCropPreset({ bounds, initial, handleSize, minSize, maxSize, aspectRatio, grid, render })` 使用同一坐标系下的图像边界和初始裁剪框。拖动内部移动选区，拖动四边或四角调整尺寸。默认手柄向内延伸 12 个单位，最多占对应边长的三分之一，设为 0 时仅允许移动。最小宽高默认各 1。初始选区必须满足范围和宽高比约束。`render(rect, settled)` 提供预览或最终矩形，取消时恢复原选区。

## 分栏、看板与图片裁剪示例

在仓库根目录运行 `pnpm run example:h5`，打开开发服务器的 `/examples/h5/presets.html`。拖动分隔条可吸附到三等分或二等分位置。将卡片拖过相邻卡片的垂直中点可调整插入位置。裁剪示例按 3:2 调整选区，支持实时预览和 PNG 下载。

三个预设均使用单指拖动。分栏绑定分隔条，看板绑定整个容器，图片裁剪绑定图像区域。看板的卡片和列使用相同的视口坐标。下面的裁剪示例用 `mapPoint` 将显示坐标映射到原图像素，松手后可将矩形传给 Canvas 的 `drawImage`。

```ts
import {
  createBoardPreset,
  createImageCropPreset,
  createSplitPanePreset,
} from '@one-touch/presets'

const split = createSplitPanePreset({
  size: 600,
  min: 0.2,
  max: 0.8,
  snapPoints: [1 / 3, 0.5, 2 / 3],
  render: console.log,
})

const board = createBoardPreset({
  columns: [
    {
      id: 'todo',
      getRect: () => ({ x: 0, y: 0, width: 160, height: 320 }),
      getCards: () => [
        { item: 'draft', rect: { x: 8, y: 8, width: 144, height: 48 } },
      ],
    },
    {
      id: 'done',
      getRect: () => ({ x: 180, y: 0, width: 160, height: 320 }),
      getCards: () => [],
    },
  ],
  preview: console.log,
  commit: console.log,
})

const crop = createImageCropPreset(
  {
    bounds: { x: 0, y: 0, width: 960, height: 500 },
    initial: { x: 240, y: 90, width: 480, height: 320 },
    aspectRatio: 1.5,
    render: console.log,
  },
  {
    mapPoint: ({ x, y }) => ({ x: (x - 20) * 2, y: (y - 40) * 2 }),
  },
)

split.destroy()
board.destroy()
crop.destroy()
```

## 插件注册顺序

在第二个参数中传入 `{ plugins: [observer] }`。通过第二个参数的 `options` 配置追加的插件。第一个参数用于配置预设本身。画布和图片预览先注册 `transform`，拖动排序先注册 `longPressPan`，轮播、抽屉、看板、分栏和图片裁剪先注册 `pan`。返回的管理器可订阅追加插件的事件并读取其扩展。必需依赖和已安装的可选依赖都须先于使用方注册。直接传入数组字面量，或用 `as const` 保留元组。TypeScript 会检查整个元组中的事件名与回调名冲突，包括预设内置插件。管理器在执行 `setup` 前校验动态数组和插件对象引用。

```ts
import { definePlugin } from '@one-touch/plugin'
import { createCarouselPreset } from '@one-touch/presets'

const observer = definePlugin({
  name: 'observer',
  requires: ['pan'],
  optional: ['tap'],
  events: [],
  setup({ getExtension, subscribe }) {
    const tap = getExtension('tap')
    subscribe('panEnd', frame => {
      console.log(frame.movement.x, tap?.hasPendingTap())
    })
    return {}
  },
})

const slides = createCarouselPreset(
  { count: 3, width: 320, render: console.log },
  { plugins: [observer] },
)
slides.destroy()
```

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
