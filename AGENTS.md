# Repository Guidelines

## Project Structure

Each workspace package keeps TypeScript in `src/` and tests in `tests/`.

- `packages/engine/math/` provides point and angle calculations.
- `packages/engine/core/` normalizes touch input and tracks sessions. Keep it independent of recognizers.
- `packages/engine/recognizers/` implements gestures such as taps, holds, and swipes.
- `packages/platforms/` contains DOM and mini program adapters.
- `packages/integrations/` contains shared bindings, React hooks and Vue composables.
- `packages/tooling/` contains devtools and test-utils.
- `packages/one-touch/` re-exports APIs from public @one-touch packages. Publish all packages under packages/ together at the same version. Use its public imports in `examples/vanilla/`.

Use each package’s `src/index.ts` only for re-exports. Move any implementation in the entry point to a sibling `core.ts` and re-export its public API from `index.ts`.

Import workspace packages by workspace name, such as `@one-touch/core`. Keep English pages in `docs/`, Chinese translations in `docs/zh/`, and static assets in `docs/public/`.

## Development Commands

Use Node.js LTS and the pnpm version pinned in `package.json`. Run commands from the repository root.

- `pnpm install` installs workspace dependencies.
- `pnpm run dev` starts tsdown in watch mode for all packages.
- `pnpm run build` builds JavaScript and type declarations.
- `pnpm run example` runs the vanilla example directly from workspace sources.
- `pnpm run docs:dev` starts VitePress locally.

## Coding Style

Use two spaces, LF endings, single quotes, trailing commas, and no semicolons in TypeScript. Use camelCase for files and functions (`longPress.ts`, `createPress`) and PascalCase for types (`GestureFrame`). Use `import type` for type-only imports. Run `pnpm run format` to apply Oxfmt and `pnpm run lint` to check code with Oxlint.

Follow the [package export guidelines](.agents/rules/exports.md) for functions, types and constants. Whenever a public API changes, update the affected packages' English and Chinese READMEs and API documentation in the same change.

When changing code under `packages/`, review the [one-touch skill](skills/one-touch/SKILL.md). Update it in the same change if public imports, options, gesture behavior, platform bindings, lifecycle requirements or examples change how users integrate or debug the library. Verify affected skill examples against the public exports. Internal changes that leave the guidance accurate require no skill edits.

Follow the [constant guidelines](.agents/rules/constants.md) for shared values and literal unions used at runtime.

For source or dotenv changes, follow the [comment guidelines](.agents/rules/comments.md) and use the global `$add-comments` skill.

## Testing and Verification

Vitest discovers `packages/{*/*,one-touch}/tests/**/*.test.ts`. Add regression cases to the affected package. For example, verify that a recognized long press suppresses a tap. No numeric coverage threshold is configured.

Run `pnpm run test:unit` with `--changed`, `--watch` or `--last-failed` for focused checks. Install browsers with `pnpm exec playwright install chromium firefox webkit` before the first full test run.

For performance changes, record a baseline and repeat the same workload under equivalent conditions. Report both measurements.

Before submitting, run each check separately. Run type checks directly and preserve their original output and exit status.

```sh
pnpm run format:check
pnpm run lint
pnpm run typecheck
pnpm run docs:build
pnpm run build
pnpm run test
```

## Commits and Pull Requests

Follow the initial commit’s `chore: init commit` pattern. Use a short English subject such as `fix: prevent taps after a long press`.

Target `main`. Describe the behavior change, list affected packages and checks run, and link relevant issues. Include screenshots for visible documentation changes.
