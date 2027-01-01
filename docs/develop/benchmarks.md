# Benchmarks

Run `pnpm run bench` at the repository root. The script prints the CPU, kernel, architecture, Node.js and Rolldown versions, warmup count and measured rounds. The table compares the workspace before and after input validation changes on the same machine and inputs.

| Entry            | Stage   | gzip bytes | Drag P95 (μs) | Pinch P95 (μs) |
| ---------------- | ------- | ---------: | ------------: | -------------: |
| `one-touch/core` | Before  |        956 |         0.167 |          0.250 |
| `one-touch/core` | After   |       1142 |         0.208 |          0.291 |
| `one-touch`      | Before  |       8147 |         1.292 |          1.625 |
| `one-touch`      | After   |       8298 |         1.333 |          1.625 |
| `one-touch/core` | Recheck |       1167 |         0.208 |          0.833 |
| `one-touch`      | Recheck |       8314 |         1.292 |          1.667 |

The first four rows cover the initial validation change. The final two rows show a later validation run. See [plugin tracing overhead](#plugin-tracing) for the stage 13 measurements. CI warns above 16 KiB for the default entry or 3 KiB for core and reports pull request deltas against the base checkout. Scheduling affects these short runs. Device measurements are pending.

`pnpm run bench` excludes `.artifacts` and leaves results unchanged. Use `pnpm run bench:update` to refresh both benchmark READMEs. Run `pnpm run size` separately for size or pass a reference checkout as an argument. The following consumers export only a factory without DOM or framework bindings. Compare them with each other, separately from full exports above.

| Factory                       | Before (gzip B) | After (gzip B) |
| ----------------------------- | --------------: | -------------: |
| Default                       |            7984 |           8016 |
| Tap                           |            5840 |           5870 |
| Pan                           |            5975 |           6010 |
| Tap + Pan                     |            6298 |           6327 |
| Pinch + Rotate                |            6245 |           6281 |
| Tap + LongPress + Pan + Swipe |            6635 |           6664 |

## Method

- Apple M5 Pro, macOS 27.2.1, Darwin 27.2.0, arm64, Node.js 26.15.1, pnpm 12.31.0.
- Rolldown 1.6.0 builds each source entry as a standalone minified ESM bundle with dependencies and all runtime exports. Compression uses gzip level 9. The root includes the default preset. Platform adapters have separate entry points.
- Warm up for 50 sessions and measure 200 per workload. Each session has a start, 120 moves and an end. Timestamp intervals are 8 ms for one finger and 33 ms for two. The runner feeds precomputed traces without wall-clock delays.
- Sort 24,400 samples per workload and take the 23,180th value. Time synchronous `feed` with default coordinates. Exclude setup, teardown, host event forwarding, layout and rendering.

The runner checks each return value and fails if a frame is rejected.

The console output includes the runtime environment, `gzipBytes` for each entry point and a Vitest statistics table. The table reports throughput (`hz`) in calls per second and latency in milliseconds. For each workload, `drag8msP95us` or `pinch33msP95us` reports the 95th percentile in microseconds.

Use the same device, runtime environment, build settings and input traces when comparing versions.

## Plugin tracing overhead {#plugin-tracing}

Stage 13 compares the same preset and inputs within one `pnpm run bench` run on Apple M5 Pro, Darwin 27.2.0 arm64, Node.js 26.15.1, Vitest 5.1.2 and Rolldown 1.6.0. Each workload uses 50 warmup sessions and 200 measured sessions for 24,400 frames.

| Input | Off P95 (μs) | On P95 (μs) | Difference (μs) |
| ----- | -----------: | ----------: | --------------: |
| Drag  |        1.750 |       2.292 |          +0.542 |
| Pinch |        2.042 |       3.000 |          +0.958 |

The enabled run uses `lifecycleNow: () => performance.now()` with an empty `trace` callback. Differences include clock reads, record creation and callback dispatch. They exclude timeline storage, aggregation and rendering. Both modes use the same code. The full entry measured 12,506 gzip bytes, 3,878 B below the 16 KiB warning threshold.

## Coverage

Run `pnpm run test:coverage` to build the packages and collect V8 coverage with Vitest for `packages/{*/*,one-touch}/src/**/*.ts`. This run included 679 tests in 57 files.

The table follows Vitest's terminal `text` report. The `engine/core/src` row covers only files directly in that directory. Include subdirectories such as `src/input/` when checking the 95% line coverage target for the core package. Vitest writes overall and per-file results to `.artifacts/coverage/coverage-summary.json`, using absolute file paths as keys.

| Scope             | Statements | Branches | Functions |  Lines |
| ----------------- | ---------: | -------: | --------: | -----: |
| `engine/core/src` |     98.52% |   98.14% |      100% | 98.52% |
| All packages      |     96.62% |   93.52% |    96.70% | 96.77% |

Keep the output, versions, traces and build settings for subsequent runs. See [platform compatibility](compatibility.md) for host environments and device checks.

## Framework bundles

Run `pnpm run size` to compare the same Tap listener with each framework externalized. Both variants include browser and component adapters. Rolldown checks that the explicit bundle retains only Tap among the recognizer factories. Values are gzip bytes at level 9. The first column predates the mouse interruption changes. Savings compare the two current columns.

| Framework | Previous preset | Current preset | Tap only | Savings |
| --------- | --------------: | -------------: | -------: | ------: |
| React     |            9979 |          10244 |     8118 |   20.8% |
| Vue       |           10040 |          10316 |     8194 |   20.6% |

After stage 7 removed the duplicate Core exports, `pnpm run size` measured a decrease from 1,267 B to 1,260 B gzipped for `one-touch/core`. The root entry stayed at 13,397 B. The Core benchmark calls `createSession`.

## Installation size {#installation}

Each empty project declared a single dependency under Node.js 26.15.1 and pnpm 12.31.0. The offline install used local archives, a hoisted layout and no automatic peer installation. The totals sum regular files in installed one-touch packages, including declarations and documentation, excluding caches, lockfiles and archives.

| Direct dependency        | Usage                                               | Packages including entry | File bytes |
| ------------------------ | --------------------------------------------------- | -----------------------: | ---------: |
| `one-touch`              | `createGesture()` and platform subpaths             |                       13 |     468230 |
| `@one-touch/recognizers` | `createBasicGesture()` with the same default preset |                        5 |     236082 |
| `@one-touch/core`        | `createSession()` for raw frames                    |                        2 |      41796 |

Run `pnpm run test:packages --disableConsoleIntercept` for current totals. Importing `one-touch/core` still installs the aggregate package. Depend directly on the scoped package to reduce installed files. Use the gzip measurements above for browser transfer size.
