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

## Preset selection {#preset-selection}

`pnpm run bench` compares the default nine recognizers with `only: ['pan', 'pinch']`. Each workload uses 50 warmup sessions and 200 measured sessions for 24,400 frames. In this local run, P95 per frame fell from 1.334 μs to 0.416 μs for a one-finger drag and from 2.250 μs to 1.333 μs for a pinch. The benchmark table reports gzip sizes for entire entries.

`pnpm run size` separately bundles consumer code. The default preset measured 14,457 B gzip, `only: ['tap']` measured 14,464 B and explicit imports of `createManager` and `createTap` measured 10,220 B. The preset factory references all built-ins. Use explicit imports to reduce bundle size.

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

## Consumer bundles {#bundles}

Run `pnpm run size` with Node.js 26.15.1 and Rolldown 1.6.0. Each row builds one minified ESM file from source and compresses the same code with gzip level 9 and Brotli quality 11. Run `pnpm run size <base-checkout>` to compare two trees with one toolchain. The terminal and CI summary show current bytes, base bytes and the difference (current minus base) for each codec. A missing baseline appears as `—`. The report skips the `OnlyTap` baseline and deltas if the recognizer declaration snapshot is missing or lacks `only`. Older presets silently ignore this option. Only full-entry gzip sizes trigger warnings.

| Entry                   | Scenario                                 | gzip B | Brotli B |
| ----------------------- | ---------------------------------------- | -----: | -------: |
| index                   | All root runtime exports                 |  14780 |    13462 |
| core                    | All core runtime exports                 |   1511 |     1389 |
| Default                 | Default preset                           |  14457 |    13154 |
| Default+DOM             | Default preset, bind, unbind and destroy |  18174 |    16523 |
| OnlyTap                 | Preset factory with `only: ['tap']`      |  14464 |    13163 |
| Tap                     | Explicit tap                             |  10220 |     9305 |
| Pan                     | Explicit pan                             |  10893 |     9912 |
| Tap,Pan                 | Tap and pan                              |  11550 |    10530 |
| Pinch,Rotate            | Pinch and rotate                         |  10374 |     9458 |
| Tap,LongPress,Pan,Swipe | Tap, long press, pan and swipe           |  12246 |    11156 |

Compared with `9fb9abb`, the full root entry grew by 693 B gzip and 635 B Brotli. The default preset with DOM grew by 1156 B gzip and 1034 B Brotli. Core stayed unchanged. The root remains 1604 B below its 16 KiB gzip warning limit.

`Default+DOM` imports `bindGesture` from `one-touch/dom` and accepts a caller-supplied target. Mounting and cleanup add 3717 B gzip and 3369 B Brotli over the default factory alone.

## Framework bundles

React and Vue use the same Tap callback. Each bundle includes browser and component adapters and externalizes its framework runtime. The script checks that only Tap survives among recognizer factories in all three explicit Tap consumers.

| Framework | Entry                    | gzip B | Brotli B |
| --------- | ------------------------ | -----: | -------: |
| React     | `useGesture`             |  20055 |    18136 |
| React     | `usePluginGesture` + Tap |  16016 |    14555 |
| Vue       | `useGesture`             |  20201 |    18244 |
| Vue       | `usePluginGesture` + Tap |  16135 |    14680 |

## Installation size {#installation}

Run `pnpm run test:packages --disableConsoleIntercept`. Each temporary project declares one dependency and installs local archives offline. Totals count regular package files including declarations and documentation, excluding caches, lockfiles, archives and host frameworks. Package counts include the entry. Scoped installs use the hoisted pnpm layout.

| Entry                    | Use                                                    | Packages | File bytes |
| ------------------------ | ------------------------------------------------------ | -------: | ---------: |
| `one-touch`              | Current 25 direct dependencies                         |       27 |    1330035 |
| Experimental `one-touch` | 17 direct dependencies and 8 additional optional peers |       18 |    1073956 |
| `@one-touch/recognizers` | Same preset via `createBasicGesture()`                 |        5 |     486138 |
| `@one-touch/core`        | Raw frames via `createSession()`                       |        2 |      71890 |

Importing only `one-touch/core` still installs the aggregate package. Install the corresponding scoped package directly to reduce installed files for core or preset-only use.

### Aggregate dependency evaluation {#dependencies}

**Keep the 25 direct dependencies and all existing subpaths.** The experiment changes only the temporary archive manifest, moving the eight packages below to optional peers pinned to the same version. Both npm 11.21.3 and pnpm 12.31.0 (isolated layout, automatic peer installation disabled) saved nine packages including the shared `@one-touch/bindings`, or 256079 B (19.3%). Both configurations produced identical tree-shaken code for the default preset with DOM bindings.

The table follows runtime dependencies from each scoped package. Transitive counts exclude direct dependencies and duplicates. File bytes include the entry and its dependencies. Shared packages overlap across rows.

| Package                              | Direct | Transitive | File bytes |
| ------------------------------------ | -----: | ---------: | ---------: |
| `@one-touch/angular`                 |      2 |         10 |     870598 |
| `@one-touch/devtools`                |      3 |          1 |     352401 |
| `@one-touch/react`                   |      3 |          9 |     863795 |
| `@one-touch/react-native`            |      4 |          8 |     868570 |
| `@one-touch/react-native-reanimated` |      1 |          0 |      86909 |
| `@one-touch/solid`                   |      2 |         10 |     859814 |
| `@one-touch/svelte`                  |      3 |          9 |     861584 |
| `@one-touch/vue`                     |      3 |          9 |     870781 |

Both configurations pass browser-free Node.js ESM imports and strict TypeScript NodeNext checks for the root and DOM. With hosts linked, all eight subpaths pass the same checks in the current configuration. With the scoped packages absent, all eight experimental subpaths throw `ERR_MODULE_NOT_FOUND`. For example, applications using `one-touch/react` would need the matching `@one-touch/react` in addition to React. Keeping direct dependencies preserves existing installation commands.
