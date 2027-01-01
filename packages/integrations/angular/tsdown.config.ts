import { defineConfig } from 'tsdown'
import apiSnapshot from 'tsnapi/rolldown'

export default defineConfig({
  clean: true,
  dts: true,
  entry: ['./.artifacts/ng/index.js', './.artifacts/ng/index.d.ts'],
  platform: 'neutral',
  plugins: [
    apiSnapshot({
      omitArgumentNames: false,
      transformSnapshot: ({ content }) => `// @ts-nocheck\n${content}`,
      typeWidening: false,
    }),
  ],
})
