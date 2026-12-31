# 手势性能基准

[English](README.md) · 简体中文

在仓库根目录运行以下命令。

```sh
pnpm run bench
pnpm run bench -t 'core > drag8ms'
```

第一条命令运行全部用例，第二条只测量核心入口的单指拖动。Vitest 通过 `*.bench.ts` 发现基准测试，常规单元测试使用 `pnpm run test:unit`。

## 测试结构

[feed.bench.ts](./feed.bench.ts) 按入口分组，每个入口使用相同的两条预生成轨迹。每个用例通过 Vitest 测试上下文的 `bench` 注册并运行 `feed`。

```text
feed.bench.ts
├── core                 one-touch/core
│   ├── drag8ms          单指拖动
│   └── pinch33ms        双指缩放
└── index                one-touch（默认手势组合）
    ├── drag8ms          单指拖动
    └── pinch33ms        双指缩放
```

- `loadBundle` 在每组的 `beforeAll` 中用 Rolldown 将入口及依赖打包为单个压缩 ESM，记录 gzip 级别 9 的体积并加载 `createGesture`。
- `trace` 生成一次会话的 122 帧输入，包含起始帧、120 个移动帧和结束帧。8 ms 和 33 ms 是相邻帧的时间戳间隔，执行时无需等待。
- 每次迭代计时一次同步 `gesture.feed(frame)`。基准任务的 `beforeEach` 在首帧创建实例并逐帧准备输入，`afterEach` 检查返回值并在末帧销毁实例。输入被拒绝时用例失败。
- 每个用例预热 50 次会话，随后测量 200 次会话，共 24,400 个计时样本。打包、加载、创建和销毁均在计时范围外。

## 测试结果

默认命令只读并排除 `.artifacts`。用 `pnpm run size` 单独查看体积。运行 `pnpm run bench:update` 后，全部用例通过时会同步更新中英文 README 中的结果表。只运行部分用例或用例失败时，保留上一次完整结果。

<!-- bench:start -->

运行时间为 2026-12-30T18:05:53.812Z。每组预热 50 次会话，测量 200 次会话。

运行环境为 Apple M5 Pro, darwin 27.2.0 (arm64)，Node.js 26.15.1, Vitest 5.1.2, Rolldown 1.6.0。

| 入口             | 场景     | gzip 字节 | 样本数 | P95（μs） | 吞吐量（次/秒） | 耗时 RME |
| ---------------- | -------- | --------: | -----: | --------: | --------------: | -------: |
| `one-touch/core` | 单指拖动 |      1167 |  24400 |     0.208 |    7,714,768.68 |   ±5.50% |
| `one-touch/core` | 双指缩放 |      1167 |  24400 |     0.833 |    5,732,773.70 |   ±3.85% |
| `one-touch`      | 单指拖动 |      8314 |  24400 |     1.292 |    1,089,485.20 |   ±3.50% |
| `one-touch`      | 双指缩放 |      8314 |  24400 |     1.667 |      719,764.21 |   ±2.22% |

<!-- bench:end -->

## 指标说明

输出包含运行环境、各入口的 `gzipBytes` 和 Vitest 统计表。表中 `hz` 表示每秒调用次数，耗时单位为毫秒。`drag8msP95us` 和 `pinch33msP95us` 取各自升序样本中的第 23,180 个值，转换为微秒。

比较不同版本时，请保持设备、运行环境、构建参数和轨迹一致。
