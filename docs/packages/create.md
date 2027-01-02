# @one-touch/create

Create a OneTouch plugin project with TypeScript and Vitest.

```sh
pnpm create @one-touch my-plugin --template plugin
cd my-plugin
pnpm install
pnpm run build
pnpm run typecheck
pnpm test
```

The CLI selects the only template, `plugin`, when you omit `-t` or `--template`. Run `pnpm create @one-touch` in a terminal to enter a directory (default `my-plugin`). Supply the directory in scripts. The target must be new or empty.

The CLI derives the package name from the directory and pins OneTouch development and peer dependencies to its own version. The CLI queries the npm registry for the latest tool versions. If a lookup fails, only that tool uses the version installed when the CLI was built, prefixed with `^`. Use `-h` or `--help` for usage and `-v` or `--version` for the version.

[Plugin template](../develop/plugin-template.md)
