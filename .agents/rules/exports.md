# Package exports

- Keep functions, types and constants local to their module by default. Export a symbol from its source file when another module needs it. Import package-local helpers directly from that file.
- Use named re-exports in each package's `src/index.ts`. Include consumer APIs and symbols required by other packages. Every scoped package is published, so each entry point is a public contract.
- Select the aggregate API separately in `packages/one-touch/src`. Omit helpers that only connect workspace packages. Use `export type` for type-only exports.
- Check documentation, examples, tests, module augmentation and cross-package imports before removing a symbol. Keep supported consumer APIs even when the implementation has no internal callers.
- Check runtime exports and generated declarations after changes. Report removed exports so consumers can identify breaking changes.

## API documentation

When adding, removing, renaming or changing an exported function, type or constant, update both languages in the same change. This includes changes to signatures, type members, constant values, defaults and import paths.

- Update `packages/<package>/README.md` and `packages/<package>/README.zh-CN.md`.
- Update `docs/packages/<package>.md` and `docs/zh/packages/<package>.md`.
- Keep `docs/guide/api.md` and `docs/zh/guide/api.md` in sync with the affected entry points. Update related API guides and examples where they reference the changed API.
- Check each affected re-export, including the `one-touch` root and subpaths. Document each name only at entry points that expose it.

Verify the documented names, signatures and example imports against the runtime exports and generated declarations. Run `pnpm run docs:build` to check the documentation.
