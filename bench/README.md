# Gesture benchmarks

English · [简体中文](README.zh-CN.md)

Run these commands from the repository root.

```sh
pnpm run bench
pnpm run bench -t 'core > drag8ms'
pnpm run size
pnpm run test:packages --disableConsoleIntercept
```

[Measurement method and metrics](https://one-touch.ntnyq.dev/develop/benchmarks)

Compare `index` and `lifecycle` in the same run to measure [plugin tracing overhead](https://one-touch.ntnyq.dev/develop/benchmarks#plugin-tracing). Both use the default preset. The timed run reads `performance.now()` and dispatches to an empty trace callback, excluding history storage and aggregation.

[React Native device tests](../examples/react-native/README.md) cover per-device references, historical trends, threshold calibration and CI checks.

## Results

The default run is read-only and excludes `.artifacts`. `pnpm run size` reports gzip and Brotli bytes per entry, including the default preset with DOM bindings. Pass a base checkout to see deltas. Packed tests report installation bytes and dependency counts per binding. A successful full run of `pnpm run bench:update` updates the results in both READMEs. Partial or failed runs preserve the previous results.

<!-- bench:start -->

Run at 2027-01-02T06:08:49.365Z with 50 warmup sessions and 200 measured sessions per workload.

Environment: Apple M5 Pro, darwin 27.2.0 (arm64), Node.js 26.15.1, Vitest 5.1.2, Rolldown 1.6.0.

| Entry point      | Workload                        | gzip bytes | Samples | P95 (μs) |      Calls/s | Latency RME |
| ---------------- | ------------------------------- | ---------: | ------: | -------: | -----------: | ----------: |
| `one-touch/core` | Single-finger drag              |       1511 |   24400 |    0.208 | 6,460,362.08 |      ±4.13% |
| `one-touch/core` | Two-finger pinch                |       1511 |   24400 |    0.500 | 3,428,490.31 |     ±53.67% |
| `one-touch`      | Single-finger drag              |      14300 |   24400 |    1.334 | 1,138,993.54 |      ±3.76% |
| `one-touch`      | Two-finger pinch                |      14300 |   24400 |    2.250 |   633,437.25 |      ±2.00% |
| `one-touch`      | Single-finger drag (pan, pinch) |      14300 |   24400 |    0.416 | 3,117,788.37 |      ±9.53% |
| `one-touch`      | Two-finger pinch (pan, pinch)   |      14300 |   24400 |    1.333 | 1,162,229.83 |      ±1.89% |
| `one-touch`      | Single-finger drag + lifecycle  |      14300 |   24400 |    1.542 |   754,864.67 |      ±4.23% |
| `one-touch`      | Two-finger pinch + lifecycle    |      14300 |   24400 |    2.250 |   500,654.41 |      ±2.37% |

<!-- bench:end -->
