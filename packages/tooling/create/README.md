<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/create</h1>

<p align="center">Create a OneTouch plugin project with TypeScript and Vitest.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/create"><img src="https://img.shields.io/npm/v/@one-touch/create.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/create"><img src="https://img.shields.io/npm/dy/@one-touch/create.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="https://one-touch.ntnyq.dev/">Documentation</a> ·
  <a href="https://one-touch.ntnyq.dev/packages/create">CLI reference</a>
</p>

## Installation

```sh
pnpm create @one-touch my-plugin --template plugin
cd my-plugin
pnpm install
pnpm run build
pnpm run typecheck
pnpm test
```

## Usage

The CLI selects the only template, `plugin`, when you omit `-t` or `--template`. Run `pnpm create @one-touch` in a terminal to enter a directory (default `my-plugin`). Supply the directory in scripts. The target must be new or empty.

The CLI derives the package name from the directory and pins OneTouch development and peer dependencies to its own version. The CLI queries the npm registry for the latest tool versions. If a lookup fails, only that tool uses the version installed when the CLI was built, prefixed with `^`. Use `-h` or `--help` for usage and `-v` or `--version` for the version.

## License

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
