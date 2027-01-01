import { defineConfig } from 'tsdown'
import apiSnapshot from 'tsnapi/rolldown'

export default defineConfig({
  clean: true,
  dts: true,
  entry: [
    'src/index.ts',
    'src/dom.ts',
    'src/miniprogram.ts',
    'src/playwright.ts',
  ],
  platform: 'neutral',
  plugins: [
    apiSnapshot({
      omitArgumentNames: false,
      transformSnapshot: ({ content }) => `// @ts-nocheck\n${content}`,
      typeWidening: false,
    }),
  ],
})
