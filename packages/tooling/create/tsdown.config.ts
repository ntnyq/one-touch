import { defineConfig } from 'tsdown'
import apiSnapshot from 'tsnapi/rolldown'

export default defineConfig({
  clean: true,
  deps: {
    onlyBundle: ['@types/node', 'typescript', 'vite', 'vitest'],
  },
  dts: true,
  entry: ['src/cli.ts'],
  fixedExtension: false,
  platform: 'node',
  plugins: [
    apiSnapshot({
      omitArgumentNames: false,
      transformSnapshot: ({ content }) => `// @ts-nocheck\n${content}`,
      typeWidening: false,
    }),
  ],
})
