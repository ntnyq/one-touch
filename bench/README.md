# Gesture benchmarks

English · [简体中文](README.zh-CN.md)

Run these commands from the repository root.

```sh
pnpm run bench
pnpm run bench -t 'core > drag8ms'
```

[Measurement method and metrics](https://one-touch.ntnyq.dev/develop/benchmarks)

Compare `index` and `lifecycle` in the same run to measure [plugin tracing overhead](https://one-touch.ntnyq.dev/develop/benchmarks#plugin-tracing). Both use the default preset. The timed run reads `performance.now()` and dispatches to an empty trace callback, excluding history storage and aggregation.

[React Native device tests](../examples/react-native/README.md) cover per-device references, historical trends, threshold calibration and CI checks.

## Results

The default run is read-only and excludes `.artifacts`. Use `pnpm run size` for the separate size report. A successful full run of `pnpm run bench:update` updates the results in both READMEs. Partial or failed runs preserve the previous results.

<!-- bench:start -->

Run at 2026-12-30T18:05:53.812Z with 50 warmup sessions and 200 measured sessions per workload.

Environment: Apple M5 Pro, darwin 27.2.0 (arm64), Node.js 26.15.1, Vitest 5.1.2, Rolldown 1.6.0.

| Entry point      | Workload           | gzip bytes | Samples | P95 (μs) |      Calls/s | Latency RME |
| ---------------- | ------------------ | ---------: | ------: | -------: | -----------: | ----------: |
| `one-touch/core` | Single-finger drag |       1167 |   24400 |    0.208 | 7,714,768.68 |      ±5.50% |
| `one-touch/core` | Two-finger pinch   |       1167 |   24400 |    0.833 | 5,732,773.70 |      ±3.85% |
| `one-touch`      | Single-finger drag |       8314 |   24400 |    1.292 | 1,089,485.20 |      ±3.50% |
| `one-touch`      | Two-finger pinch   |       8314 |   24400 |    1.667 |   719,764.21 |      ±2.22% |

<!-- bench:end -->
