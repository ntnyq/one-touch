import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { createWorkspaceAliases } from '../../scripts/packages.ts'

const root = resolve(import.meta.dirname, '../..')

export default defineConfig({
  base: '/examples/h5/',
  resolve: {
    alias: createWorkspaceAliases(root),
  },
})
