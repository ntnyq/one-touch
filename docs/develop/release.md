# Release checks and compatibility

All published workspace packages share one version. The [API reference](../guide/api.md) lists the root and subpaths. Use ESM imports and a resolver that reads package `exports`, such as TypeScript `NodeNext` or `Bundler`. Keep all direct `@one-touch/*` dependencies at the same version as `one-touch` so that plugin declarations and registrations share one type definition.

## Compatibility in 1.x

Starting with v1.0.0, the contract covers every published package’s public `exports` paths, named exports, type signatures, plugin extension protocol, documented defaults, event order and behavior on cancellation, reset and destruction. Source paths, generated chunk names and example internals are outside this contract. See the [compatibility matrix](compatibility.md) for host and device coverage.

- Patch releases correct deviations from documented behavior. Release notes identify the affected inputs and event sequences before and after the fix.
- Minor releases may add entry points, opt-in recognizers and optional parameters. Omitting new parameters preserves existing behavior. Mark deprecated APIs with `@deprecated`, show the replacement and keep existing calls working throughout 1.x.
- Reserve removals, renames, narrower inputs, new required parameters, changes to documented defaults and higher minimum host versions for the next major release. Include migration examples.

Release tests check `createSession` and `CoreGestureOptions` from both `one-touch/core` and `@one-touch/core`. They also verify that the root `createGesture` uses the default recognizers.

## Check a candidate

Run these commands at the repository root with Node.js LTS and the pinned pnpm version.

```sh
pnpm install --frozen-lockfile
pnpm run release:check
```

`pnpm run release:local` checks formatting, lint, types, builds, unit tests, packed packages, examples and the docs build. `pnpm run release:check` then runs `pnpm run release:devices` to apply the checks required for this change. Both commands leave versions, tags and the registry unchanged.

Run `pnpm run release:pack` to check runtime exports, examples and declarations against the same archives. After the checks pass, the script saves all archives and a `SHA256SUMS` file in dependency order under `.artifacts/tarballs/`. Tag releases still build fresh archives.

| Check         | What it verifies                                                                                                                                                                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Archives      | pnpm packs the current build. Each archive contains both READMEs, the license and public entry points. Workspace dependencies resolve to the release version.                                                                                                                         |
| API           | tsnapi checks runtime exports and declarations for every entry against each package’s `__snapshots__/tsnapi/` files. Node loads the portable entries before linking the framework peers.                                                                                              |
| Declarations  | A consumer under `.artifacts/runs/run-*/.artifacts/release-types` uses the extracted packages with no path aliases and `skipLibCheck: false`. Both `NodeNext` and `Bundler` check the same entries. The portable project has only ES2023 types. The framework project adds DOM types. |
| Examples      | Rolldown builds the vanilla, H5, WeChat page, WeChat and Douyin mini games, shared platform page, Taro React, Taro Vue and uni-app examples. The vanilla assertions run against the bundle. Platform globals have separate TypeScript projects.                                       |
| Documentation | Tests check both languages against exported names. TypeScript checks the README examples, including TSX and Vue setup scripts. Vue's SFC compiler checks the templates.                                                                                                               |

For an intentional API change, run `pnpm run api:update` at the repository root. Review and commit the snapshot changes, update both languages and add a consumer regression test. For an approved breaking change, run `TSNAPI_ALLOW_BREAKING=1 pnpm run api:update`. Document any removed name, replacement import and change to observable behavior.

The `pnpm run test:packages` command also runs the Taro and uni-app compilers and checks their WeChat output. Run [local simulator checks](compatibility.md) separately with `pnpm run test:simulator` after signing in to WeChat DevTools.

## Checks by release risk

Run `pnpm run release:risk` to preview the baseline, risk level and paths that require extra checks. The preview writes `.artifacts/release-risk.md` and `.artifacts/release-risk.json`. Run `pnpm run release:check` to execute the checks.

| Risk   | Typical changes                                                                                                                                    | Additional checks                                         |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Low    | Documentation, tests, version bumps, dedicated type files, DOM and framework adapters                                                              | None                                                      |
| Medium | General engine logic, recognizers, benchmark code                                                                                                  | `pnpm run bench` covers drag, pinch and lifecycle tracing |
| High   | WeChat mini program and game adapters, WeChat examples and build inputs, touch normalization, session lifetime, dispatch and hot paths such as pan | Benchmarks and device sign-off on both iOS and Android    |

`scripts/releaseRisk.ts` classifies paths and applies the highest risk in the diff. Dedicated type files include `*.d.ts`, `src/types.ts` and `src/types/`. Type and comment edits inside runtime files inherit the risk of the file. Benchmark execution failures block publication. The release owner reviews timing changes.

The baseline is the highest stable `vX.Y.Z` tag reachable from the candidate, excluding the tag being published. Local checks include committed, staged, unstaged and non-ignored untracked files. Renames count both paths. Shallow clones or missing baselines require full checks. Fetch the complete history and tags to reassess. Low and medium risk releases can keep older device records. High risk releases validate both platforms against the current build ID.

## Device sign-off

`pnpm run test:packages` builds the WeChat test page from packed libraries, checks both scroll bindings and uses a mock host to exercise hide, cancellation, removal, remount and isolation of late callbacks after reset. Before tagging a high-risk release, the release owner follows the [device procedure](compatibility.md#wechat-device-regression-on-ios-and-android) on both iOS and Android. Keep separate records for each device.

| Check                             | Acceptance                                                                                                                     | Evidence                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Scrolling and contact replacement | A scrolls, B intercepts movement, horizontal drags cause no accidental taps and the matrix stays continuous                    | Recording, scroll distances and input trace                                                         |
| OS backgrounding                  | Leave before hold recognition and resume without delayed callbacks                                                             | Hide and cancel counts, counters before and after resume                                            |
| Component removal                 | Remove while pressed and remount three times, then reopen twice without duplicate delivery                                     | Tap, hold and removal counts per round                                                              |
| Performance                       | Three valid runs per revision on the same device. Review processing time, update rate, callback P95, dropped frames and memory | Both JSONL files, `pnpm run bench:wechat baseline.jsonl candidate.jsonl` output and profiler report |

Record date, tester, baseline and candidate revisions, device and runtime, scenario, expected and actual behavior, outcome, evidence links and related issues. Use pass, fail or pending. Keep missing device or baseline results pending. Pause tagging for functional failures or sustained performance regressions, repeat the test and record the cause and resolution. The script reports deltas. The release owner reviews repeated runs at equivalent workloads.

## Device reports and release criteria

### Automated replay on a physical device

Choose manual input or automated replay independently for each platform. Keep the two formats separate on each platform. Simulator results do not qualify. Replay uses generated contacts in WeChat on a phone, real OS backgrounding and horizontal drags on both surfaces. Test vertical finger scrolling, physical refresh rate and memory separately. Identify any missing measurements.

Follow the structure of `verification/wechat/ios/replay.json` in the repository. Record the device environment, both build IDs, per-round assertions and observed outcomes. After warmup, run BCCBBC and CBBCCB with B for baseline and C for candidate. Each round on the locked surface lasts about ten seconds with 600 moves at 60 Hz, about 2,000 px of travel and 598 completed updates. Report the median of six runs per build.

Place the two result captures `forward.png` and `reverse.png` alongside `scroll.png`, `background.png`, `gestures.png`, `game.png` and `replay.json` in a staging directory. Check the build, platform, data and privacy of the captures before importing.

```sh
pnpm run device:collect ios replay /path/to/replay.json
```

Import validates the data, copies all six captures and creates a pending `review.json`. Keep `mode`, `sampleId`, `targetHz` and the evidence names. Record the automation tool or reviewer, date, renderer and all six outcomes. The input frequency is `targetHz`. Changing any sample or capture requires a fresh import and review. Both platforms must share a baseline build.

### Manual input

Follow the [collection and import procedure](compatibility.md#import-device-records). Importing the second series for a platform creates `review.json` under `verification/wechat/ios/` or `verification/wechat/android/`. Keep the generated `sampleId` and enter the reviewer alias `reviewer`, review date `date` (YYYY-MM-DD), rendering mode `renderer` and screen refresh rate `refreshHz`.

### Check both platforms

Each successful import prints the saved path and refreshes both reports. Open `.artifacts/wechat/report.md` to find missing files, the review path, six scenario statuses and performance deltas by platform. Record observations in the corresponding `review.json`, then refresh with `pnpm run device:report`. Replacing samples requires a new review. Imports leave the scenarios pending.

Review all six entries in `scenarios` using `scroll`, `background`, `remount`, `replacement`, `game` and `performance`. Set each `status` to `pending`, `fail` or `pass`. Passing entries require an observed result in `observation` and a verifiable reference in `evidence`. Include baseline and candidate revisions, workload, frame rate, dropped frames, memory and findings in the performance review. Check resume, re-entry, listener cleanup and frame rate separately for the mini game.

```sh
pnpm run device:report
pnpm run device:check
```

- `device:report` writes `report.md` and `report.json` under `.artifacts/wechat/`. Markdown summarizes environments, medians and deltas. JSON includes review details. Missing samples produce a pending report.
- `device:check` always regenerates the report from the inputs and exits with a nonzero status for missing platforms, invalid samples, mismatched source or sample IDs, or any scenario without a pass. Reviewers check the evidence and performance changes.
- Review each platform’s `review.json` and either the two manual JSONL files or the replay data and captures before committing. Include only device metadata and references approved for publication. Remove personal details, credentials and signed URLs. Keep recordings and profiler files separately.
- Local versioning and the tag workflow use the same risk assessment. GitHub Actions summarizes the decision and any required device results. A failed required check stops publication.

Both WeChat examples passed [simulator regression checks](compatibility.md). The WeChat replay results for iOS and Android are archived for build `ae8f71f`. After sign-off, run `pnpm run release` on the reviewed branch to check and bump all packages together. Pushing the matching `v<version>` tag starts the publication workflow. It verifies every manifest against the tag and reruns checks before publishing to npm. If a check fails, fix the candidate and rerun the checks before publishing.

Unit tests execute generated Vitest files and compare shared TypeScript, UTS and WXS traces. Archive checks compare both platform files byte for byte. Browser tests exercise fractional scrolling, inspector settings, two WebGL objects, pinch, rotation and cancellation. Context recovery requires `WEBGL_lose_context`. Without WebGL the fallback message is checked.
