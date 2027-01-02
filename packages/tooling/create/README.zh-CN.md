<p align="center"><img src="https://one-touch.ntnyq.dev/logo.svg" width="96" height="96" alt="OneTouch"></p>

<h1 align="center">@one-touch/create</h1>

<p align="center">创建带有 TypeScript 和 Vitest 测试的 OneTouch 插件项目。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@one-touch/create"><img src="https://img.shields.io/npm/v/@one-touch/create.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@one-touch/create"><img src="https://img.shields.io/npm/dy/@one-touch/create.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/one-touch/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/one-touch.svg" alt="LICENSE"></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  简体中文 ·
  <a href="https://one-touch.ntnyq.dev/zh/">文档</a> ·
  <a href="https://one-touch.ntnyq.dev/zh/packages/create">命令行参考</a>
</p>

## 安装

```sh
pnpm create @one-touch my-plugin --template plugin
cd my-plugin
pnpm install
pnpm run build
pnpm run typecheck
pnpm test
```

## 用法

目前仅提供 `plugin` 模板，省略 `-t` 或 `--template` 时自动选用。直接运行 `pnpm create @one-touch` 时，终端会提示输入目录，默认值为 `my-plugin`。在脚本中请指定目录。目标目录必须为空或尚未创建。

脚手架根据目录名生成包名，并将 OneTouch 开发依赖和对等依赖固定到脚手架版本。脚手架从 npm 软件源查询各开发工具的最新版本。查询失败的工具使用构建脚手架时仓库安装的版本，并加上 `^` 前缀。使用 `-h` 或 `--help` 查看帮助，使用 `-v` 或 `--version` 查看版本。

## 许可证

[MIT](https://github.com/ntnyq/one-touch/blob/main/LICENSE) © [ntnyq](https://github.com/ntnyq)
