import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { createWorkspaceAliases } from '../../scripts/packages.ts'

export default defineConfig({
  base: '/examples/angular/',
  resolve: {
    alias: createWorkspaceAliases(resolve(import.meta.dirname, '../..')),
    dedupe: ['@angular/core'],
  },
})
