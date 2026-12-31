# 手势性能基准

[English](README.md) · 简体中文

在仓库根目录运行以下命令。

```sh
pnpm run bench
pnpm run bench -t 'core > drag8ms'
```

[测量方法与指标](https://one-touch.ntnyq.dev/zh/develop/benchmarks)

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
