# Package exports

- Keep functions, types and constants local to their module by default. Export a symbol from its source file when another module needs it. Import package-local helpers directly from that file.
- Import workspace packages by name, such as `@one-touch/core`. Use `import type` for type-only imports. In `examples/vanilla/`, import from the public `one-touch` entry points.
- Reserve each package's `src/index.ts` for named re-exports. Move any implementation in the entry point to a sibling `core.ts` and re-export its public API from `index.ts`. Include consumer APIs and symbols required by other packages. Every scoped package is published, so each entry point is a public contract.
- Select the aggregate API separately in `packages/one-touch/src`. Omit helpers that only connect workspace packages. Use `export type` for type-only exports.
- Check documentation, examples, tests, module augmentation and cross-package imports before removing a symbol. Keep supported consumer APIs even when the implementation has no internal callers.
- Check runtime exports and generated declarations after changes. Report removed exports so consumers can identify breaking changes.

## API design review

- Review representative call sites, including calls that set only the last optional argument. Flag designs that require an explicit `undefined` placeholder, accumulate independently optional positional arguments or mix library controls with user-defined configuration keys.
- When a review identifies such a problem, show the affected call, explain the impact and propose a concrete alternative, such as named options. Describe compatibility and migration costs. Ask the user whether to refactor and wait for their decision before changing the API, unless they have already authorized that refactor. Continue unrelated review work.

## API compatibility

- During early development (currently `0.0.1`), breaking API changes are allowed. Once a refactor is approved, remove superseded signatures, overloads, temporary aliases and runtime compatibility branches in the same change.
- Keep call forms that serve a distinct use case, such as the single-plugin shortcut for `createPluginTester`.
- Migrate all workspace callers, adapters, examples, tests and documentation together. Add consumer type tests that reject removed signatures and verify supported calls.
- Retain a compatibility layer only when a concrete consumer requirement makes a transition necessary. Document the requirement, the migration path and when to remove the layer.

## API documentation

Update the English and Chinese documentation in the same change as every public API addition, rename, removal or behavior change. This includes signatures, type members, constant values, defaults, events and import paths. Document a new option or instance method under the API that exposes it.

### Public entries and reference pages

1. Check the owning package, the `one-touch` root and all affected subpaths. Follow the [snapshot workflow](build.md) for intentional changes. Use the runtime and declaration snapshots read by `packages/one-touch/tests/release/shared/api.ts` as the export inventory.
2. Document each pair of import path and exported name exactly once per language. List all paths for identical re-exports in one section. Give distinct APIs with the same name separate sections, as with `useGesture` from `one-touch/react` and `one-touch/vue`.
3. Update matching files in `docs/api/<topic>.md` and `docs/zh/api/<topic>.md`. Reuse an existing topic when possible. For a new topic, create both pages with `outline: 2`, `pageClass: api-detail` and a localized title with `{#overview}`. Register the path and both titles in `docs/.vitepress/api.ts`. The index and search entries come from the Markdown sections.
4. Update the affected packages’ `README.md` and `README.zh-CN.md`, the export lists in `docs/packages/<package>.md` and `docs/zh/packages/<package>.md`, and the entry tables in `docs/guide/api.md` and `docs/zh/guide/api.md`. Link each listed export to the matching localized section. Check related guides, examples and the [one-touch skill](../../skills/one-touch/SKILL.md).
5. For renames and removals, update callers and inbound links. Keep published anchors stable when changing titles, including the legacy API overview anchors. Remove obsolete import paths from both languages. Remove a section only when its last public path disappears. If a topic becomes empty, remove both pages and its navigation entry.

### Reference section format

Follow the [English](../../docs/api/recognizers-pan.md#create-pan) and [Chinese](../../docs/zh/api/recognizers-pan.md#create-pan) examples. Keep the section order, exported names, anchors, import paths, signatures and source targets identical across languages.

- Start with a heading such as `## createPan() {#create-pan}`. Omit `()` for types and constants. Follow the heading with a short localized summary used by search.
- List public paths as inline code on the `- **Import**` / `- **导入**` line. Put the TypeScript signature under `- **Type**` / `- **类型**` in a `ts` fence. Explain parameters, fields, defaults, units, return values, events and lifecycle requirements where applicable.
- Under `- **Example**` / `- **示例**`, include a self-contained `ts` or `vue` example that imports and uses the documented symbol from a listed entry. Use `import type` for type-only exports. Leave a blank line before each code fence and indent the fence and its contents by two spaces.
- Link to related APIs and the package guide. Include a `Source` / `源码` link to the implementation under `https://github.com/ntnyq/one-touch/blob/main/packages/`.

### Verification

Compare signatures and behavior with the generated declarations and implementation. Run the [repository checks](repository.md#testing-and-verification) and `pnpm run test:contracts` from the repository root.

- `pnpm run build` checks the runtime and declaration snapshots.
- `pnpm run test:contracts` checks export coverage, bilingual consistency, example imports, source paths and legacy anchors.
- `pnpm run typecheck` checks the examples against packed declarations.
- `pnpm run docs:build` checks rendered index entries and links to API sections.
- For changes to navigation, search, links or layout, use `pnpm run test:e2e e2e/apiReference.spec.ts` for focused browser checks.
