# Benchmarks

Run `pnpm run bench` at the repository root. The script prints the CPU, kernel, architecture, Node.js and Rolldown versions, warmup count and measured rounds. The table compares stages 8 and 9 with the current workspace on the same machine and inputs.

| Entry            | Stage   | gzip bytes | Drag P95 (μs) | Pinch P95 (μs) |
| ---------------- | ------- | ---------: | ------------: | -------------: |
| `one-touch/core` | 8       |        857 |         0.291 |          0.209 |
| `one-touch/core` | 9       |        956 |         0.208 |          0.292 |
| `one-touch`      | 8       |       6540 |         1.333 |          2.000 |
| `one-touch`      | 9       |       6661 |         1.292 |          1.833 |
| `one-touch/core` | Current |        956 |         0.167 |          0.292 |
| `one-touch`      | Current |       8059 |         1.333 |          1.792 |

The current preset has 133 bytes left under 8 KiB. Run `pnpm run bench --exclude "**/.artifacts/**"` to exclude prior build workspaces. Scheduling affects microsecond measurements. Device results are pending.

## Method

- Apple M5 Pro, macOS 27.2.1, Darwin 27.2.0, arm64, Node.js 24.24.0, pnpm 12.31.0.
- Rolldown 1.6.0 builds each source entry as a standalone minified ESM bundle with dependencies and all runtime exports. Compression uses gzip level 9. The root includes the default preset. Platform adapters have separate entry points.
- Warm up for 50 sessions and measure 200 per workload. Each session has a start, 120 moves and an end. Timestamp intervals are 8 ms for one finger and 33 ms for two. The runner feeds precomputed traces without wall-clock delays.
- Sort 24,400 samples per workload and take the 23,180th value. Time synchronous `feed` with default coordinates. Exclude setup, teardown, host event forwarding, layout and rendering.

## Coverage

Run `pnpm run test:coverage` for Vitest 5.1.2 V8 coverage of `packages/{*/*,one-touch}/src/**/*.ts`. The suite contains 388 tests in 46 files. The 95% target is evaluated against core line coverage, with branch coverage shown separately.

| Scope                      | Statements | Branches | Functions |  Lines |
| -------------------------- | ---------: | -------: | --------: | -----: |
| `packages/engine/core/src` |     98.33% |   97.82% |      100% | 98.27% |
| All packages               |     90.83% |   89.21% |    90.76% | 91.09% |

Keep the output, versions, traces and build settings for subsequent runs. See [platform compatibility](compatibility.md) for host environments and device checks.
