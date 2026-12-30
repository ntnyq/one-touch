# Gesture benchmarks

English · [简体中文](README.zh-CN.md)

Run these commands from the repository root.

```sh
pnpm run bench
pnpm run bench -t 'core > drag8ms'
```

The first command runs all benchmarks. The second measures only single-finger drags through the core entry point. Vitest discovers benchmarks in `*.bench.ts` files. Run `pnpm run test:unit` for unit tests.

## Test structure

[feed.bench.ts](./feed.bench.ts) groups tests by entry point. Both entry points use the same two precomputed traces. Each test registers and runs a `feed` benchmark using `bench` from the Vitest test context.

```text
feed.bench.ts
├── core                 one-touch/core
│   ├── drag8ms          Single-finger drag
│   └── pinch33ms        Two-finger pinch
└── index                one-touch (default gestures)
    ├── drag8ms          Single-finger drag
    └── pinch33ms        Two-finger pinch
```

- In each group's `beforeAll` hook, `loadBundle` uses Rolldown to bundle the entry point and its dependencies into a single minified ES module. It records the gzip size at compression level 9 and loads `createGesture`.
- `trace` generates 122 frames per session, including a start frame, 120 move frames and an end frame. The 8 ms and 33 ms intervals affect frame timestamps only. The benchmark runs without delays.
- Each iteration times one synchronous `gesture.feed(frame)` call. The benchmark's `beforeEach` hook creates an instance on the first frame and prepares each input. The `afterEach` hook checks the return value and destroys the instance after the last frame. A rejected frame fails the test.
- Each test runs 50 warmup sessions followed by 200 measured sessions, yielding 24,400 timed samples. Timing excludes bundling, loading, instance creation and teardown.

## Results

A successful full run of `pnpm run bench` updates the results in both READMEs. Partial or failed runs preserve the previous results.

<!-- bench:start -->

Run at 2026-12-30T10:58:02.686Z with 50 warmup sessions and 200 measured sessions per workload.

Environment: Apple M5 Pro, darwin 27.2.0 (arm64), Node.js 24.24.0, Vitest 5.1.2, Rolldown 1.6.0.

| Entry point      | Workload           | gzip bytes | Samples | P95 (μs) |      Calls/s | Latency RME |
| ---------------- | ------------------ | ---------: | ------: | -------: | -----------: | ----------: |
| `one-touch/core` | Single-finger drag |        956 |   24400 |    0.167 | 8,915,014.83 |     ±11.71% |
| `one-touch/core` | Two-finger pinch   |        956 |   24400 |    0.292 | 6,523,245.85 |      ±4.23% |
| `one-touch`      | Single-finger drag |       8059 |   24400 |    1.333 | 1,333,067.51 |      ±6.06% |
| `one-touch`      | Two-finger pinch   |       8059 |   24400 |    1.792 |   611,906.19 |      ±1.74% |

<!-- bench:end -->

## Metrics

The console output includes the runtime environment, `gzipBytes` for each entry point and a Vitest statistics table. The table reports throughput (`hz`) in calls per second and latency in milliseconds. For each workload, `drag8msP95us` or `pinch33msP95us` reports the 23,180th sample in ascending order, converted to microseconds.

Use the same device, runtime environment, build settings and input traces when comparing versions.
