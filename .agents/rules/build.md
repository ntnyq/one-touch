# Builds and API snapshots

- Maintain a separate `tsdown.config.ts` for each package under `packages/`. Do not share tsdown configurations or configuration factories across packages. Define entries, build options and the `tsnapi/rolldown` plugin directly in that file. Keep `omitArgumentNames: false` and `typeWidening: false` to preserve parameter names and literal types. Retain `@ts-nocheck` in generated declaration snapshots and exclude snapshot directories from project type checks.
- When adding an entry point, check the source file, build entry, `package.json` exports, runtime snapshot and declaration snapshot. Give each entry a distinct output file. For example, use `reactNative` as the build entry name for `react-native` because tsnapi treats `-native` as a hash suffix and would otherwise overwrite the `react` snapshot. Keep the public import path `one-touch/react-native`.
- Use `packagePaths` and `getPublishedPackageName` from `scripts/packages.ts` to resolve workspace directories and published names. In release tests, derive the export list from paired `*.snapshot.js` and `*.snapshot.d.ts` files in `packages/one-touch/tests/release/shared/api.ts`. Exclude runtime names from declaration exports to identify type-only exports. Resolve build aliases when mapping entries to public paths. Avoid maintaining a separate export list.
- Publish all packages under `packages/` together at the same version.

## API snapshot updates and conflicts

The root `pnpm run build` checks snapshots in an isolated workspace and copies back only `dist/`. Every snapshot generated there must have a matching file in the repository.

When tsnapi reports a mismatch, review the runtime and declaration diffs in the build output. Fix unintended changes in the source. For an intentional change, regenerate the affected packages’ `__snapshots__/tsnapi/` files from the repository root.

- Run `pnpm run api:update` to update all packages. It runs `UPDATE_SNAPSHOT=1 pnpm --filter './packages/**' run build`.
- To update one package, run `UPDATE_SNAPSHOT=1 pnpm --filter @one-touch/core run build`, replacing the package name as needed. Include affected `one-touch` re-exports.
- If tsnapi rejects an intentional breaking change, review the removed or narrowed API before running `TSNAPI_ALLOW_BREAKING=1 pnpm run api:update`.

For Git conflicts in generated snapshots, resolve the source changes first and regenerate the snapshots from the merged API. Review the diffs for the owning package and affected `one-touch` entries, run `pnpm run build` without update variables and commit the snapshots with the source changes. Check documentation and consumer imports against the [package export guidelines](exports.md).
