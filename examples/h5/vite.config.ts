import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { packagePaths } from '../../scripts/packages.ts'

const root = resolve(import.meta.dirname, '../..')

export default defineConfig({
  base: '/examples/h5/',
  resolve: {
    alias: [
      {
        find: 'one-touch',
        replacement: resolve(root, 'packages/one-touch/src'),
      },
      ...Array.from(packagePaths, ([name, directory]) => ({
        find: `@one-touch/${name}`,
        replacement: resolve(root, directory, 'src/index.ts'),
      })),
    ],
  },
})
