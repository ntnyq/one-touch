<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/spatial</h1>

<p align="center">按点、区域或距离查询矩形。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/spatial"><img src="https://img.shields.io/npm/v/@one-touch/spatial.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/spatial"><img src="https://img.shields.io/npm/dy/@one-touch/spatial.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/spatial">API 参考</a>
</p>

## 安装

```sh
pnpm add @one-touch/spatial
```

## 导出

- **函数** `createSpatialIndex`
- **类型** `SpatialIndex`

## 用法

也可从 `one-touch/spatial` 导入以下 API。

`createSpatialIndex<Id = string>(cellSize = 64)` 返回 `SpatialIndex<Id>`。网格间距须为有限正数，建议接近常见对象的尺寸。坐标、宽高使用同一坐标系，数值须有限，宽高非负。点查询和矩形查询通过网格筛选候选对象。查询区域过大或网格下标超出安全整数范围时，这两种查询会遍历全部对象。

`insert(id, rect)` 复制矩形，`update(id, rect)` 替换矩形并保留插入顺序。重复插入或更新未知标识会抛出异常。`remove(id)` 返回是否移除成功。读取 `size` 获取对象数量，调用 `clear()` 清空索引。

`queryPoint(point)` 包含边界，`queryRect(rect)` 要求相交面积大于零。两者均按插入顺序返回去重后的标识。

`nearest(point, radius = Infinity)` 按查询点到候选矩形最近点的欧氏距离比较。半径非负且包含上限。查询点位于矩形内时距离为零。距离相同时优先返回最早插入的对象，未命中时返回 `undefined`。

即使省略半径，`nearest` 也会从查询点附近的非空网格列和行向外搜索，跳过空白区域。找到更近的对象后，搜索范围随之缩小。跨多个网格单元的对象只计算一次距离。覆盖单元过多或网格下标超出安全整数范围的对象会在每次查询时单独检查。

```ts
import { createSpatialIndex } from '@one-touch/spatial'

const index = createSpatialIndex()
const card = { x: 0, y: 0, width: 40, height: 20 }
index.insert('card', card)
index.queryPoint({ x: 40, y: 10 }) // ['card']
index.update('card', { ...card, x: 80 })
index.queryRect(card) // []
index.nearest({ x: 0, y: 0 }) // 'card'
index.nearest({ x: 75, y: 0 }, 5) // 'card'
index.remove('card') // true
```

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
