import { readFileSync, cpSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

type Compile = (
  options: object,
) => Promise<{ error?: Error; filename?: string }>
const compiler: unknown = createRequire(resolve('.artifacts/uts/package.json'))(
  '@dcloudio/uts',
)

function isUtsCompiler(
  value: unknown,
): value is { toKotlin: Compile; toSwift: Compile } {
  return (
    typeof value === 'object'
    && value !== null
    && 'toKotlin' in value
    && typeof value.toKotlin === 'function'
    && 'toSwift' in value
    && typeof value.toSwift === 'function'
  )
}

if (!isUtsCompiler(compiler)) {
  throw new Error('Missing UTS compiler')
}

const { toKotlin, toSwift } = compiler
const root = resolve('.artifacts/uts/source')

mkdirSync(resolve(root, 'pages'), {
  recursive: true,
})
cpSync(
  'examples/platforms/uni-app-x/pages/input.uts',
  resolve(root, 'pages/input.uts'),
)
cpSync(
  'packages/platforms/miniprogram/native.uts',
  resolve(root, 'pages/native.uts'),
)

const targets = [
  ['kt', toKotlin],
  ['swift', toSwift],
] as const

await Promise.all(
  targets.flatMap(([extname, compile]) =>
    ['input', 'native'].map(async name => {
      const outDir = resolve('.artifacts/uts', extname)
      const result = await compile({
        hbxVersion: '5.04',
        input: {
          root,
          filename: resolve(root, `pages/${name}.uts`),
          paths: {},
        },
        output: {
          outDir,
          package: 'one.touch',
          extname,
          isX: true,
          isApp: true,
        },
      })

      if (result.error) {
        throw result.error
      }

      const source = readFileSync(
        resolve(outDir, `pages/${name}.${extname}`),
        'utf8',
      )

      if (
        name === 'input'
          ? !source.includes('changedTouches') || !source.includes('snapshot')
          : !source.includes('NativeGesture')
            || !source.includes('transformEnd')
      ) {
        throw new Error('Incomplete UTS output')
      }

      console.log(extname, result.filename)
    }),
  ),
)
