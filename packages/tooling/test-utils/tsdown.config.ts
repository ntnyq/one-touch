import { defineConfig } from 'tsdown'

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
})
