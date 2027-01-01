# Repository workflow

## Project structure

Each workspace package keeps TypeScript in `src/` and tests in `tests/`.

- `packages/engine/math/` provides point and angle calculations.
- `packages/engine/core/` normalizes touch input and tracks sessions. Keep it independent of recognizers.
- `packages/engine/recognizers/` implements gestures such as taps, holds, and swipes.
- `packages/platforms/` contains DOM and mini program adapters.
- `packages/integrations/` contains shared bindings, React hooks and Vue composables.
- `packages/tooling/` contains devtools and test-utils.
- `packages/one-touch/` re-exports APIs from public @one-touch packages.

Keep English pages in `docs/`, Chinese translations in `docs/zh/`, and static assets in `docs/public/`.

## Development commands

Use Node.js LTS and the pnpm version pinned in `package.json`. Run commands from the repository root.

- `pnpm install` installs workspace dependencies.
- `pnpm run dev` starts tsdown in watch mode for all packages.
- `pnpm run build` builds JavaScript and type declarations and checks tsnapi snapshots.
- `pnpm run example` runs the vanilla example directly from workspace sources.
- `pnpm run docs:dev` starts VitePress locally.

## Formatting

Use two spaces, LF endings, single quotes, trailing commas and no semicolons in TypeScript. Run `pnpm run format` to apply Oxfmt and `pnpm run lint` to check code with Oxlint.

## Skill maintenance

When changing code under `packages/`, review the [one-touch skill](../../skills/one-touch/SKILL.md). Update it in the same change if public imports, options, gesture behavior, platform bindings, lifecycle requirements or examples change how users integrate or debug the library. Verify affected skill examples against the public exports. Internal changes that leave the guidance accurate require no skill edits.

## Testing and verification

Vitest discovers `packages/{*/*,one-touch}/tests/**/*.test.ts`. Add regression cases to the affected package. For example, verify that a recognized long press suppresses a tap. No numeric coverage threshold is configured.

Run `pnpm run test:unit` with `--changed`, `--watch` or `--last-failed` for focused checks. Install browsers with `pnpm exec playwright install chromium firefox webkit` before the first full test run.

Before submitting, run each check separately. Run type checks directly and preserve their original output and exit status.

```sh
pnpm run format:check
pnpm run lint
pnpm run typecheck
pnpm run docs:build
pnpm run build
pnpm run test
```

## Commits and pull requests

Follow the initial commit’s `chore: init commit` pattern. Use a short English subject such as `fix: prevent taps after a long press`.

Target `main`. Describe the behavior change, list affected packages and checks run, and link relevant issues. Include screenshots for visible documentation changes.
