# 手势性能基准

[English](README.md) · 简体中文

在仓库根目录运行以下命令。

```sh
pnpm run bench
pnpm run bench -t 'core > drag8ms'
pnpm run size
pnpm run test:packages --disableConsoleIntercept
```

[测量方法与指标](https://one-touch.ntnyq.dev/zh/develop/benchmarks)

对比同一次运行中的 `index` 和 `lifecycle`，测量[插件追踪开销](https://one-touch.ntnyq.dev/zh/develop/benchmarks#plugin-tracing)。两组均使用默认预设。开启计时后读取 `performance.now()` 并调用空的追踪回调，排除历史存储和统计计算的耗时。

[React Native 真机性能测试](../examples/react-native/README.zh-CN.md) 支持多设备基线、历史趋势、阈值校准和 CI 回归检测。

## 测试结果

默认命令只读并排除 `.artifacts`。`pnpm run size` 对比各入口的 gzip 和 Brotli 字节数，含默认预设加 DOM 绑定。传入基线检出目录可查看差值。发布包测试输出安装体积和各绑定的依赖数。运行 `pnpm run bench:update` 后，全部用例通过时会同步更新中英文 README 中的结果表。只运行部分用例或用例失败时，保留上一次完整结果。

<!-- bench:start -->

运行时间为 2027-01-02T06:08:49.365Z。每组预热 50 次会话，测量 200 次会话。

运行环境为 Apple M5 Pro, darwin 27.2.0 (arm64)，Node.js 26.15.1, Vitest 5.1.2, Rolldown 1.6.0。

| 入口             | 场景                  | gzip 字节 | 样本数 | P95（μs） | 吞吐量（次/秒） | 耗时 RME |
| ---------------- | --------------------- | --------: | -----: | --------: | --------------: | -------: |
| `one-touch/core` | 单指拖动              |      1511 |  24400 |     0.208 |    6,460,362.08 |   ±4.13% |
| `one-touch/core` | 双指缩放              |      1511 |  24400 |     0.500 |    3,428,490.31 |  ±53.67% |
| `one-touch`      | 单指拖动              |     14300 |  24400 |     1.334 |    1,138,993.54 |   ±3.76% |
| `one-touch`      | 双指缩放              |     14300 |  24400 |     2.250 |      633,437.25 |   ±2.00% |
| `one-touch`      | 单指拖动 (pan, pinch) |     14300 |  24400 |     0.416 |    3,117,788.37 |   ±9.53% |
| `one-touch`      | 双指缩放 (pan, pinch) |     14300 |  24400 |     1.333 |    1,162,229.83 |   ±1.89% |
| `one-touch`      | 单指拖动 + lifecycle  |     14300 |  24400 |     1.542 |      754,864.67 |   ±4.23% |
| `one-touch`      | 双指缩放 + lifecycle  |     14300 |  24400 |     2.250 |      500,654.41 |   ±2.37% |

<!-- bench:end -->
